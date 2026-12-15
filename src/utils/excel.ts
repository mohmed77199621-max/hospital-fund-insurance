import * as XLSX from 'xlsx';
import type { MonthPeriod, ReceiptRow, SessionKey, TreasuryRow } from '../types';
import { PEOPLE_ALL_COLS } from '../data/seed';
import { computeXTotals, personRowTotal, receiptRowTotal, treasuryRowTotal } from './calculations';
import { sanitizeFilename } from './format';
import { saveWorkbook } from './nativeFile';

export const exportLogToExcel = (
  m: MonthPeriod,
  session: SessionKey,
  services: string[],
  filteredRows?: ReceiptRow[]
) => {
  const rows = filteredRows ?? (session === 'evening' ? m.receiptLogEvening : m.receiptLogMorning);
  if (!rows.length) return false;
  const header = ['التاريخ', 'رقم الإيصال', 'المجموعة', 'الدفتر', ...services, 'الإجمالى', 'ملاحظات'];
  const aoa = [
    header,
    ...rows.map((r) => [
      r.date,
      `${r.receiptNo}${r.void ? ' (لاغى)' : ''}`,
      r.group,
      r.booklet,
      ...services.map((_, i) => Number(r.svc[i]) || 0),
      receiptRowTotal(r),
      r.notes,
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, session === 'evening' ? 'المسائية' : 'الصباحية');
  saveWorkbook(
    wb,
    `سجل ${session === 'evening' ? 'المسائية' : 'الصباحية'} - ${sanitizeFilename(m.label)}.xlsx`
  );
  return true;
};

export const exportRevenueToExcel = (m: MonthPeriod) => {
  const t = computeXTotals(m);
  const aoa: Array<Array<string | number>> = [
    ['توزيعة الصندوق — مستشفى سوهاج العام', m.label],
    [],
    ['البند', 'المبلغ (ج.م)'],
    ['إيرادات الاقتصادى', t.revEco],
    ['إيرادات التأمين', t.revIns],
    ['إيرادات نفقة الدولة', t.revState],
    ['إيرادات تحاليل الكلى', t.revKidney],
    ['إجمالى الإيرادات', t.revAll],
    ['إجمالى المنصرف', t.expAll],
    ['صافى الإيراد القابل للتوزيع', t.net],
    [],
    ['النسبة', 'البند', 'المبلغ (ج.م)'],
    ...t.splits.map((s) => [`${s.pct}%`, s.label, s.amount]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'الإيرادات والصافى');
  saveWorkbook(wb, `الإيرادات والتوزيع - ${sanitizeFilename(m.label)}.xlsx`);
};

export const exportTreasuryToExcel = (rows: TreasuryRow[]) => {
  if (!rows.length) return false;
  const header = [
    'م',
    'الفترة',
    'من',
    'إلى',
    'مجموعة',
    'رقم الإيصال 37 ع.ح',
    'عيادات',
    'زيارة عادية',
    'اقتصادى عادى',
    'عجز توريد',
    'صندوق شهداء',
    'مرافق مريض',
    'قرارات',
    'الإجمالى',
    'رقم توريد البنك',
    'تاريخ التوريد',
    'ملاحظات',
  ];
  const aoa = [
    header,
    ...rows.map((r) => [
      r.m,
      r.period,
      r.from,
      r.to,
      r.group,
      r.receiptNo,
      r.clinics,
      r.visit,
      r.econ,
      r.deficit,
      r.martyrs,
      r.companion,
      r.decisions,
      treasuryRowTotal(r),
      r.bankRef,
      r.bankDate,
      r.notes,
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'إيرادات الخزنة');
  saveWorkbook(wb, 'إيرادات الخزنة.xlsx');
  return true;
};

export const exportPeopleToExcel = (m: MonthPeriod) => {
  const rows = m.peopleDist.rows;
  const header = ['م', 'الرقم القومى', 'الاسم', 'التخصص', 'القسم', ...PEOPLE_ALL_COLS.map((c) => c.label), 'إجمالى الشخص'];
  const aoa = [
    header,
    ...rows.map((r, i) => [
      i + 1,
      r.nid,
      r.name,
      r.spec,
      r.dept,
      ...PEOPLE_ALL_COLS.map((c) => Number(r.v[c.k]) || 0),
      personRowTotal(r.v),
    ]),
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'توزيع الأشخاص');
  saveWorkbook(wb, `توزيع الأشخاص - ${sanitizeFilename(m.label)}.xlsx`);
};

export const downloadPeopleTemplate = () => {
  const aoa = [
    ['الرقم القومى', 'الاسم', 'التخصص', 'القسم'],
    ['29001011234567', 'اسم الموظف', 'باطنة', 'الباطنة'],
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'الموظفين');
  saveWorkbook(wb, 'نموذج استيراد الموظفين.xlsx');
};
