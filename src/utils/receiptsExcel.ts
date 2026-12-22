import type { Journal, MonthPeriod, ReceiptRow, SessionKey } from '../types';
import { RECEIPTS_TEMPLATE_B64 } from '../assets/receiptsTemplate';
import { journalAmount, receiptRowTotal } from './calculations';
import { sanitizeFilename } from './format';
import { saveBuffer } from './nativeFile';

const norm = (x: unknown) =>
  String(x ?? '')
    .replace(/\s+/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase();

const b64ToBuf = (b64: string): ArrayBuffer => {
  const bin = atob(b64);
  const u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
};

const clone = <T,>(o: T): T => JSON.parse(JSON.stringify(o));
const toDate = (iso: string): Date | string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : iso;
};
const colLetter = (n: number) => {
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
};
const arDate = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
};

/**
 * يصدّر السجل والملخص بنفس ملف الإكسل المرسل (نفس الأعمدة والألوان والمعادلات).
 * - أى خدمة جديدة تُضاف للنظام تظهر كعمود جديد قبل «الإجمالى».
 * - «اجمالي الدفاتر»: إجمالى كل دفتر فى صف آخر رقم بالدفتر.
 * - «إجمالى اليوميات»: مبلغ اليومية فى آخر صف يحمل تاريخ اليومية مع كتابة التاريخ فى الملاحظات.
 */
export async function buildReceiptsWorkbook(
  m: MonthPeriod,
  session: SessionKey,
  services: string[],
  rows: ReceiptRow[]
): Promise<{ buf: ArrayBuffer; filename: string } | null> {
  if (!rows.length) return null;
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(b64ToBuf(RECEIPTS_TEMPLATE_B64));
  const ws = wb.worksheets[0];

  const TPL_FIRST = 4;
  const TPL_LAST = 46; // AT
  const tplNames: string[] = [];
  for (let c = TPL_FIRST; c <= TPL_LAST; c++) tplNames.push(String(ws.getCell(4, c).value ?? '').trim());
  const tplSet = new Set(tplNames.map(norm));
  const extras = services.filter((s) => !tplSet.has(norm(s)));
  const k = extras.length;

  const styleA = clone(ws.getCell('A5').style);
  const styleB = clone(ws.getCell('B5').style);
  const styleC = clone(ws.getCell('C5').style);
  ['A5', 'B5', 'C5'].forEach((a) => (ws.getCell(a).value = null));

  /* نزيح الأعمدة الأربعة الأخيرة (الإجمالى، اليوميات، الدفاتر، الملاحظات) لتفتح مكانًا للخدمات الجديدة */
  if (k > 0) {
    for (let c = 50; c >= 47; c--) {
      for (let r = 1; r <= 4; r++) {
        const from = ws.getCell(r, c);
        const to = ws.getCell(r, c + k);
        to.value = typeof from.value === 'object' && from.value && 'formula' in (from.value as object) ? null : from.value;
        to.style = clone(from.style);
      }
      ws.getColumn(c + k).width = ws.getColumn(c).width;
    }
    for (let i = 0; i < k; i++) {
      const c = 47 + i;
      for (let r = 1; r <= 4; r++) {
        const src = ws.getCell(r, TPL_LAST);
        const dst = ws.getCell(r, c);
        dst.style = clone(src.style);
        dst.value = r === 4 ? extras[i] : null;
      }
      ws.getColumn(c).width = Math.max(14, extras[i].length + 4);
    }
  }

  const svcEnd = TPL_LAST + k;
  const colTotal = 47 + k;
  const colJournal = 48 + k;
  const colBooklet = 49 + k;
  const colNotes = 50 + k;
  const headers = [...tplNames, ...extras];

  const idxOf = new Map<string, number>();
  services.forEach((s, i) => idxOf.set(norm(s), i));

  type Line = { r: ReceiptRow; vals: number[]; total: number };
  const lines: Line[] = rows.map((r) => {
    const vals = headers.map((h) => {
      const i = idxOf.get(norm(h));
      return r.void || i === undefined ? 0 : Number(r.svc[i]) || 0;
    });
    return { r, vals, total: r.void ? 0 : receiptRowTotal(r) };
  });

  const FIRST = 5;
  const rowOfLine = (i: number) => FIRST + i;
  const journalCells = new Map<number, { amount: number; notes: string[] }>();
  const bookletCells = new Map<number, number>();

  /* إجمالى كل دفتر فى صف آخر رقم بالدفتر */
  const groups = new Map<string, number[]>();
  lines.forEach((l, i) => {
    const key = l.r.booklet || '';
    if (!key) return;
    (groups.get(key) || groups.set(key, []).get(key)!).push(i);
  });
  groups.forEach((idxs, key) => {
    const end = key.split('-')[1]?.trim();
    const total = idxs.reduce((s, i) => s + lines[i].total, 0);
    const endIdx = idxs.find((i) => String(lines[i].r.receiptNo).trim() === end);
    if (endIdx !== undefined) bookletCells.set(rowOfLine(endIdx), total);
  });

  /* اليوميات: المبلغ فى آخر صف بتاريخ اليومية */
  const journals: Journal[] = (m.journals || []).filter((j) => j.session === session);
  let extraRows = 0;
  const extraLines: Array<{ date: string; amount: number; note: string }> = [];
  journals.forEach((j) => {
    const amount = journalAmount(rows, j);
    let last = -1;
    lines.forEach((l, i) => {
      if (l.r.date === j.date) last = i;
    });
    const note = `يومية ${arDate(j.date)}${j.notes ? ' — ' + j.notes : ''}`;
    if (last >= 0) {
      const rr = rowOfLine(last);
      const cur = journalCells.get(rr) || { amount: 0, notes: [] };
      cur.amount += amount;
      cur.notes.push(note);
      journalCells.set(rr, cur);
    } else {
      extraLines.push({ date: j.date, amount, note });
      extraRows++;
    }
  });

  /* كتابة الصفوف */
  const lastDataRow = FIRST + lines.length - 1 + extraRows;
  const setNumStyle = (cell: import('exceljs').Cell) => {
    cell.style = clone(styleC);
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
  };
  lines.forEach((l, i) => {
    const rr = rowOfLine(i);
    const row = ws.getRow(rr);
    row.height = 21;
    const a = row.getCell(1);
    a.value = toDate(l.r.date) as Date;
    a.style = clone(styleA);
    const b = row.getCell(2);
    b.value = String(l.r.receiptNo);
    b.style = clone(styleB);
    const c = row.getCell(3);
    const g = String(l.r.group ?? '').trim();
    c.value = g !== '' && !Number.isNaN(Number(g)) ? Number(g) : g;
    c.style = clone(styleC);
    l.vals.forEach((v, j) => {
      const cell = row.getCell(TPL_FIRST + j);
      cell.value = v ? v : null;
      setNumStyle(cell);
    });
    const tcell = row.getCell(colTotal);
    tcell.value = { formula: `SUM(D${rr}:${colLetter(svcEnd)}${rr})`, result: l.total };
    setNumStyle(tcell);
    const jc = journalCells.get(rr);
    const jcell = row.getCell(colJournal);
    jcell.value = jc ? jc.amount : null;
    setNumStyle(jcell);
    const bcell = row.getCell(colBooklet);
    bcell.value = bookletCells.get(rr) ?? null;
    setNumStyle(bcell);
    const ncell = row.getCell(colNotes);
    const notes = [l.r.void ? 'لاغى' : '', l.r.notes || '', ...(jc ? jc.notes : [])].filter(Boolean).join(' — ');
    ncell.value = notes || null;
    setNumStyle(ncell);
  });
  extraLines.forEach((e, i) => {
    const rr = FIRST + lines.length + i;
    const row = ws.getRow(rr);
    row.height = 21;
    const a = row.getCell(1);
    a.value = toDate(e.date) as Date;
    a.style = clone(styleA);
    row.getCell(2).style = clone(styleB);
    row.getCell(3).style = clone(styleC);
    for (let c = TPL_FIRST; c <= svcEnd; c++) setNumStyle(row.getCell(c));
    const t = row.getCell(colTotal);
    t.value = { formula: `SUM(D${rr}:${colLetter(svcEnd)}${rr})`, result: 0 };
    setNumStyle(t);
    const j = row.getCell(colJournal);
    j.value = e.amount;
    setNumStyle(j);
    setNumStyle(row.getCell(colBooklet));
    const n = row.getCell(colNotes);
    n.value = e.note;
    setNumStyle(n);
  });

  /* معادلات الصفين 2 و3 (عدد القيود والإجمالى) بنفس صيغة الملف الأصلى */
  const colSums = (idx: number) => lines.reduce((s, l) => s + (l.vals[idx] || 0), 0);
  const colCnt = (idx: number) => lines.filter((l) => l.vals[idx]).length;
  for (let c = TPL_FIRST; c <= svcEnd; c++) {
    const L = colLetter(c);
    ws.getCell(2, c).value = { formula: `COUNT(${L}4:${L}32879)`, result: colCnt(c - TPL_FIRST) };
    ws.getCell(3, c).value = { formula: `SUM(${L}5:${L}32880)`, result: colSums(c - TPL_FIRST) };
  }
  const sumJ = [...journalCells.values()].reduce((s, x) => s + x.amount, 0) + extraLines.reduce((s, e) => s + e.amount, 0);
  const sumB = [...bookletCells.values()].reduce((s, x) => s + x, 0);
  const tot = (c: number, v: number) => {
    const L = colLetter(c);
    ws.getCell(3, c).value = { formula: `SUM(${L}5:${L}32880)`, result: v };
  };
  tot(colTotal, lines.reduce((s, l) => s + l.total, 0));
  tot(colJournal, sumJ);
  tot(colBooklet, sumB);

  ws.autoFilter = { from: { row: 4, column: 1 }, to: { row: 4, column: colNotes } };
  ws.name = session === 'evening' ? 'المسائية' : 'الصباحية';
  void lastDataRow;

  const buf = (await wb.xlsx.writeBuffer()) as ArrayBuffer;
  return { buf, filename: `ايرادات ${session === 'evening' ? 'المسائية' : 'الصباحية'} - ${sanitizeFilename(m.label)}.xlsx` };
}

export async function exportReceiptsExcel(
  m: MonthPeriod,
  session: SessionKey,
  services: string[],
  rows: ReceiptRow[]
): Promise<boolean> {
  const out = await buildReceiptsWorkbook(m, session, services, rows);
  if (!out) return false;
  await saveBuffer(out.buf, out.filename);
  return true;
}
