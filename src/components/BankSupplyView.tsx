import React, { useMemo } from 'react';
import type { MonthPeriod, TreasuryRow } from '../types';
import { computeBankSummary, treasuryRowTotal, xBankRowsFor } from '../utils/calculations';
import { AR_MONTH_NAMES, fmtCurrency, fmtNum } from '../utils/format';

interface Props {
  month: MonthPeriod;
  treasuryRows: TreasuryRow[];
}

export const BankSupplyView: React.FC<Props> = ({ month, treasuryRows }) => {
  const { rows, periods } = useMemo(
    () => xBankRowsFor(month, treasuryRows),
    [month, treasuryRows]
  );
  const summary = useMemo(() => computeBankSummary(rows), [rows]);

  const periodText = periods.length
    ? periods.map((p) => `${AR_MONTH_NAMES[p.n - 1]}${p.y ? ` ${p.y}` : ''}`).join(' و ')
    : 'غير محدد';

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4 text-xs text-[var(--c-text)] leading-relaxed">
        يتم سحب هذه البيانات تلقائياً للقراءة فقط من صفحة «إيرادات الخزنة» حسب تاريخ التوريد لشهر:{' '}
        <strong className="text-[var(--c-gold)]">{periodText}</strong> ({rows.length} إيصال).
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4">
          <div className="text-xs text-[var(--c-muted)]">إجمالى التوريد للبنك</div>
          <div className="text-xl font-extrabold text-[var(--c-gold)] mt-1 tabular-nums">
            {fmtCurrency(summary.total.total)}
          </div>
          <div className="text-[11px] text-[var(--c-muted)] mt-1">{summary.total.count} إيصال</div>
        </div>
        <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4">
          <div className="text-xs text-[var(--c-muted)]">الفترة الصباحية</div>
          <div className="text-xl font-extrabold text-[var(--c-title)] mt-1 tabular-nums">
            {fmtCurrency(summary.morning.total)}
          </div>
          <div className="text-[11px] text-[var(--c-muted)] mt-1">{summary.morning.count} إيصال</div>
        </div>
        <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4">
          <div className="text-xs text-[var(--c-muted)]">الفترة المسائية</div>
          <div className="text-xl font-extrabold text-[var(--c-title)] mt-1 tabular-nums">
            {fmtCurrency(summary.evening.total)}
          </div>
          <div className="text-[11px] text-[var(--c-muted)] mt-1">{summary.evening.count} إيصال</div>
        </div>
      </div>

      <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4 space-y-2.5">
        <h2 className="text-sm font-bold text-[var(--c-title)]">إيصالات توريد البنك — دفتر 37</h2>
        {rows.length === 0 ? (
          <div className="py-10 text-center text-sm text-[var(--c-muted)]">
            لا توجد إيصالات تاريخ توريدها فى هذا الشهر.
          </div>
        ) : (
          <div className="space-y-2">
            {rows.map((r, i) => (
              <div
                key={`${r.receiptNo}-${i}`}
                className="rounded-2xl bg-[var(--c-elevated)] border border-[var(--c-border)] p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-[var(--c-gold)] tabular-nums">
                      #{r.receiptNo}
                    </span>
                    <span aria-hidden="true" className="text-[var(--c-muted)]">
                      ·
                    </span>
                    <span className="text-[var(--c-text)]">{r.period}</span>
                  </div>
                  <span className="font-extrabold text-[var(--c-ok)] tabular-nums">
                    {fmtCurrency(treasuryRowTotal(r))}
                  </span>
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--c-muted)] tabular-nums">
                  <span>عيادات: {fmtNum(r.clinics)}</span>
                  <span>اقتصادى: {fmtNum(r.econ)}</span>
                  <span>زيارة: {fmtNum(r.visit)}</span>
                  <span>شهداء: {fmtNum(r.martyrs)}</span>
                  {r.decisions > 0 && <span>قرارات: {fmtNum(r.decisions)}</span>}
                </div>
                <div className="text-[11px] text-[var(--c-muted)] flex items-center justify-between pt-1.5 border-t border-[var(--c-border-subtle)]">
                  <span>تاريخ التوريد: {r.bankDate}</span>
                  {r.bankRef && <span>مرجع البنك: {r.bankRef}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
