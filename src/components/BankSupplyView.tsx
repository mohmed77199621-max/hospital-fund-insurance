import React, { useMemo } from 'react';
import type { MonthPeriod, TreasuryRow } from '../types';
import { computeBankSummary, treasuryRowTotal, xBankRowsFor } from '../utils/calculations';
import { AR_MONTH_NAMES, fmtNum } from '../utils/format';

interface Props {
  month: MonthPeriod;
  treasuryRows: TreasuryRow[];
}

const HEADS = ['عيادات', 'زيارة عادية', 'اقتصادي عادي', 'عجز توريد', 'صندوق شهداء', 'مرافق مريض', 'قرارات'];
const KEYS = ['clinics', 'visit', 'econ', 'deficit', 'martyrs', 'companion', 'decisions'] as const;

export const BankSupplyView: React.FC<Props> = ({ month, treasuryRows }) => {
  const info = useMemo(() => xBankRowsFor(month, treasuryRows), [month, treasuryRows]);
  const rows = info.rows;
  const s = useMemo(() => computeBankSummary(rows), [rows]);
  const sumRow = (label: string, o: typeof s.morning) => {
    const vals = KEYS.map((k) => o[k]);
    return (
      <tr className="xb-sum">
        <td colSpan={6} style={{ textAlign: 'center' }}>{label}</td>
        {vals.map((v, k) => <td className="num" key={k}>{fmtNum(v)}</td>)}
        <td className="num">{fmtNum(vals.reduce((a, b) => a + b, 0))}</td>
        <td colSpan={3} />
      </tr>
    );
  };
  const names = info.periods.map((p) => AR_MONTH_NAMES[p.n - 1] + (p.y ? ' ' + p.y : '')).join(' و ');
  const T = (v: string, al: 'center' | 'right' = 'center') => <td style={{ textAlign: al }}>{v}</td>;

  return (
    <div className="hx hx-onepage hx-bank" style={{ '--fit': Math.min(1, 24 / (rows.length || 1)) } as React.CSSProperties}>
      <div className="sheet-card">
        <div className="sheet-card-head"><h2>الخزنة وتوريد البنك — الخزنة الرئيسية إيصال 37</h2></div>
        <div className="x-note">
          {!info.periods.length ? (
            <>
              <b style={{ color: 'var(--er)' }}>⚠ تعذّر تحديد الشهر من اسم هذا الشهر («{month.label}»).</b> سمِّ الشهر بصيغة مثل «يناير 2026» أو «مارس وابريل 2026» حتى تُعرض إيصالاته هنا.
            </>
          ) : (
            <>
              هذه الصفحة <b>للقراءة فقط</b>: تعرض تلقائيًا إيصالات صفحة «إيرادات الخزنة» التى يقع <b>تاريخ توريدها</b> فى: <b>{names}</b> ({rows.length} إيصال). لتعديل أى رقم أو إضافة إيصال استخدم صفحة «إيرادات الخزنة». صفوف المسائى والصباحى والإجمالى بالأعلى تُحسب تلقائيًا حسب عمود «الفترة».
              {info.noDate ? <span style={{ color: 'var(--er)' }}> ({info.noDate} إيصال فى إيرادات الخزنة بدون تاريخ توريد لذلك لا يظهر هنا)</span> : null}
            </>
          )}
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl xb-tbl">
            <thead>
              {sumRow('مسائى', s.evening)}
              {sumRow('صباحى', s.morning)}
              {sumRow('الإجمالى', s.total)}
              <tr>
                <th rowSpan={2}>م</th><th rowSpan={2}>الفترة</th><th colSpan={2}>التاريخ</th><th colSpan={10}>إيصالات التحصيل</th><th colSpan={2}>توريد البنك</th><th rowSpan={2}>ملاحظات</th>
              </tr>
              <tr>
                <th>من</th><th>إلى</th><th>مجموعة</th><th>رقم الإيصال 37 ع.ح</th>
                {HEADS.map((h) => <th key={h}>{h}</th>)}
                <th>الإجمالى</th><th>رقم</th><th>تاريخ التوريد</th>
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((r, i) => (
                <tr key={i}>
                  {T(r.m)}{T(r.period)}{T(r.from)}{T(r.to)}{T(r.group)}{T(r.receiptNo)}
                  {KEYS.map((k) => <td className="num" key={k}>{fmtNum(Number(r[k]) || 0)}</td>)}
                  <td className="num" style={{ fontWeight: 900, color: 'var(--a)' }}>{fmtNum(treasuryRowTotal(r))}</td>
                  {T(r.bankRef)}{T(r.bankDate)}{T(r.notes, 'right')}
                </tr>
              )) : (
                <tr><td colSpan={17} style={{ color: 'var(--tm)', fontWeight: 600 }}>لا توجد إيصالات تاريخ توريدها فى هذا الشهر</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
