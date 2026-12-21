import React, { useMemo, useState } from 'react';
import type { TreasuryRow } from '../types';
import { computeBankSummary, treasuryRowTotal } from '../utils/calculations';
import { fmtNum } from '../utils/format';
import { exportTreasuryToExcel } from '../utils/excel';
import { CommitInput } from './CommitInput';

interface Props {
  rows: TreasuryRow[];
  readOnly?: boolean;
  onSaveRow: (row: TreasuryRow, editIdx: number | null) => void;
  onDeleteRow: (idx: number) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

const emptyRow = (): TreasuryRow => ({
  m: '', period: 'الصباحية', from: '', to: '', group: '', receiptNo: '',
  clinics: 0, visit: 0, econ: 0, deficit: 0, martyrs: 0, companion: 0, decisions: 0,
  bankRef: '', bankDate: '', notes: '',
});

const HEADS = ['عيادات', 'زيارة عادية', 'اقتصادي عادي', 'عجز توريد', 'صندوق شهداء', 'مرافق مريض', 'قرارات'];
const KEYS = ['clinics', 'visit', 'econ', 'deficit', 'martyrs', 'companion', 'decisions'] as const;
const bd: React.CSSProperties = { border: '1px solid var(--b)' };
const isIso = (v: string) => v === '' || /^\d{4}-\d{2}-\d{2}$/.test(v);

export const TreasuryView: React.FC<Props> = ({ rows, readOnly = false, onSaveRow, onDeleteRow, onNotify }) => {
  const [periodFilter, setPeriodFilter] = useState<'all' | 'الصباحية' | 'المسائية'>('all');
  const [search, setSearch] = useState('');

  const shown = useMemo(() => {
    const q = search.trim();
    return rows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => {
        if (periodFilter !== 'all' && !row.period.includes(periodFilter.slice(0, 4))) return false;
        if (!q) return true;
        return [row.receiptNo, row.bankRef, row.bankDate, row.notes, row.group, row.m].some((v) => String(v ?? '').includes(q));
      });
  }, [rows, periodFilter, search]);

  const s = useMemo(() => computeBankSummary(shown.map((x) => x.row)), [shown]);
  const sumRow = (label: string, o: typeof s.morning) => {
    const vals = KEYS.map((k) => o[k]);
    return (
      <tr className="xb-sum">
        <td colSpan={6} style={{ textAlign: 'center' }}>{label}</td>
        {vals.map((v, k) => <td className="num" key={k}>{fmtNum(v)}</td>)}
        <td className="num">{fmtNum(vals.reduce((a, b) => a + b, 0))}</td>
        <td colSpan={4} className="no-print" />
      </tr>
    );
  };

  const set = (idx: number, patch: Partial<TreasuryRow>) => onSaveRow({ ...rows[idx], ...patch }, idx);
  const txt = (idx: number, key: 'm' | 'group' | 'receiptNo' | 'bankRef' | 'notes', w: number, align: 'center' | 'right' = 'center') => {
    const v = String(rows[idx][key] ?? '');
    return readOnly ? <td style={{ textAlign: align }}>{v}</td> : (
      <td><CommitInput className="cell-input name-input" style={{ ...bd, minWidth: w, textAlign: align }} value={v} onCommit={(x) => set(idx, { [key]: x.trim() } as Partial<TreasuryRow>)} /></td>
    );
  };
  const date = (idx: number, key: 'from' | 'to' | 'bankDate') => {
    const v = String(rows[idx][key] ?? '');
    return readOnly ? <td>{v}</td> : (
      <td>
        <CommitInput type={isIso(v) ? ('date' as 'text') : 'text'} className="cell-input" style={{ ...bd, minWidth: 128, textAlign: 'center' }} value={v} onCommit={(x) => set(idx, { [key]: x } as Partial<TreasuryRow>)} />
      </td>
    );
  };

  return (
    <div className="hx">
      <div className="sheet-card">
        <div className="sheet-card-head">
          <h2>الخزنة — كل إيصالات التوريد المسجلة ({shown.length})</h2>
          <div className="head-btns no-print">
            {!readOnly && <button className="btn btn-p btn-sm" onClick={() => onSaveRow(emptyRow(), null)}>➕ إضافة صف</button>}
            <button
              className="btn btn-ok btn-sm"
              onClick={() => (exportTreasuryToExcel(shown.map((x) => x.row)) ? onNotify('تم تصدير ملف Excel') : onNotify('لا توجد بيانات للتصدير', true))}
            >
              ⬇ تصدير إكسل
            </button>
          </div>
        </div>
        <div className="head-btns no-print" style={{ marginBottom: 10, flexWrap: 'wrap' }}>
          {(['all', 'الصباحية', 'المسائية'] as const).map((p) => (
            <button key={p} className={`btn btn-sm ${periodFilter === p ? 'btn-p' : 'btn-o'}`} onClick={() => setPeriodFilter(p)}>
              {p === 'all' ? 'الكل' : p}
            </button>
          ))}
          <input className="cell-input name-input" style={{ ...bd, maxWidth: 260 }} placeholder="ابحث برقم الإيصال أو التوريد…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="x-note">
          نفس تنسيق صفحة «توريد البنك — دفتر 37» لكن تشمل <b>كل الإيصالات المسجلة</b> (كل الشهور). اكتب مباشرة فى الخانات؛ يُحفظ الصف عند الخروج من الخانة، والإجماليات بالأعلى تُحسب تلقائيًا.
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl xb-tbl">
            <thead>
              {sumRow('مسائى', s.evening)}
              {sumRow('صباحى', s.morning)}
              {sumRow('الإجمالى', s.total)}
              <tr>
                <th rowSpan={2}>م</th><th rowSpan={2}>الفترة</th><th colSpan={2}>التاريخ</th><th colSpan={10}>إيصالات التحصيل</th><th colSpan={2}>توريد البنك</th><th rowSpan={2}>ملاحظات</th><th rowSpan={2} className="no-print" />
              </tr>
              <tr>
                <th>من</th><th>إلى</th><th>مجموعة</th><th>رقم الإيصال 37 ع.ح</th>
                {HEADS.map((h) => <th key={h}>{h}</th>)}
                <th>الإجمالى</th><th>رقم</th><th>تاريخ التوريد</th>
              </tr>
            </thead>
            <tbody>
              {shown.length ? shown.map(({ row, idx }) => (
                <tr key={idx}>
                  {txt(idx, 'm', 70)}
                  <td>
                    {readOnly ? row.period : (
                      <select className="cell-input" style={{ ...bd, minWidth: 96 }} value={row.period} onChange={(e) => set(idx, { period: e.target.value })}>
                        <option value="الصباحية">الصباحية</option>
                        <option value="المسائية">المسائية</option>
                      </select>
                    )}
                  </td>
                  {date(idx, 'from')}{date(idx, 'to')}
                  {txt(idx, 'group', 80)}{txt(idx, 'receiptNo', 120)}
                  {KEYS.map((k) => (
                    <td key={k}>
                      {readOnly ? <span className="num">{fmtNum(Number(row[k]) || 0)}</span> : (
                        <CommitInput type="number" className="cell-input" style={{ ...bd, minWidth: 92, textAlign: 'center' }} value={Number(row[k]) || ''} onCommit={(x) => set(idx, { [k]: parseFloat(x) || 0 } as Partial<TreasuryRow>)} />
                      )}
                    </td>
                  ))}
                  <td className="num" style={{ fontWeight: 900, color: 'var(--a)' }}>{fmtNum(treasuryRowTotal(row))}</td>
                  {txt(idx, 'bankRef', 90)}{date(idx, 'bankDate')}{txt(idx, 'notes', 150, 'right')}
                  <td className="no-print">
                    {!readOnly && <button className="btn-er" onClick={() => { if (window.confirm('حذف هذا الإيصال من الخزنة؟')) onDeleteRow(idx); }}>✕</button>}
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={18} style={{ color: 'var(--tm)', fontWeight: 600 }}>لا توجد إيصالات{readOnly ? '' : ' — اضغط "➕ إضافة صف"'}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
