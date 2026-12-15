import React, { useMemo } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import type { MonthPeriod, PairRow } from '../types';
import { computeXTotals } from '../utils/calculations';
import { fmtCurrency } from '../utils/format';
import { exportRevenueToExcel } from '../utils/excel';

type RevKey = 'xRevEco' | 'xRevIns' | 'xRevState' | 'xRevKidney';

interface Props {
  month: MonthPeriod;
  readOnly?: boolean;
  onUpdatePair: (key: RevKey, idx: number, col: 0 | 1, val: string | number) => void;
  onAddPair: (key: RevKey) => void;
  onRemovePair: (key: RevKey, idx: number) => void;
  onNotify: (msg: string) => void;
}

export const RevenueView: React.FC<Props> = ({
  month,
  readOnly = false,
  onUpdatePair,
  onAddPair,
  onRemovePair,
  onNotify,
}) => {
  const locked = month.locked || readOnly;
  const totals = useMemo(() => computeXTotals(month), [month]);

  const sections: Array<{
    key: RevKey;
    title: string;
    total: number;
    firstLabel: string;
    rows: PairRow[];
    allowAdd: boolean;
  }> = [
    {
      key: 'xRevEco',
      title: 'إيرادات الاقتصادى',
      total: totals.revEco,
      firstLabel: 'القسم',
      rows: month.xRevEco,
      allowAdd: false,
    },
    {
      key: 'xRevIns',
      title: 'إيرادات التأمين',
      total: totals.revIns,
      firstLabel: 'أمر الدفع',
      rows: month.xRevIns,
      allowAdd: true,
    },
    {
      key: 'xRevState',
      title: 'إيرادات نفقة الدولة',
      total: totals.revState,
      firstLabel: 'أمر الدفع',
      rows: month.xRevState,
      allowAdd: true,
    },
    {
      key: 'xRevKidney',
      title: 'إيرادات تحاليل الكلى',
      total: totals.revKidney,
      firstLabel: 'أمر الدفع',
      rows: month.xRevKidney,
      allowAdd: true,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Primary Net Distributable Summary (always signature emerald gradient) */}
      <div className="rounded-3xl bg-gradient-to-l from-[#123c38] via-[#10302d] to-[#0b2220] border border-[#d4a24c]/40 p-5 space-y-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-[#a4c7bf]">صافى الإيراد القابل للتوزيع</div>
            <div className="text-2xl sm:text-3xl font-extrabold text-[#e6bc70] mt-1 tabular-nums">
              {fmtCurrency(totals.net)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              exportRevenueToExcel(month);
              onNotify('تم تصدير ملخص الإيرادات والتوزيع');
            }}
            className="no-print inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[#d4a24c] text-[#1e1505] text-xs font-bold shrink-0 active:scale-95 transition"
          >
            <Download className="w-4 h-4" />
            <span>Excel</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-white/10">
          <div>
            <div className="text-[11px] text-[#8fb1aa]">إجمالى الإيرادات</div>
            <div className="text-base font-bold text-[#46b57c] tabular-nums mt-0.5">
              {fmtCurrency(totals.revAll)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-[#8fb1aa]">إجمالى المنصرف</div>
            <div className="text-base font-bold text-[#e06c60] tabular-nums mt-0.5">
              {fmtCurrency(totals.expAll)}
            </div>
          </div>
        </div>
      </div>

      {/* Distribution Percentages */}
      <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4 space-y-3">
        <h2 className="text-sm font-bold text-[var(--c-title)]">توزيع الصافى حسب النسب المعتمدة</h2>
        <div className="divide-y divide-[var(--c-border-subtle)]">
          {totals.splits.map((sp) => (
            <div
              key={sp.label}
              className="py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
            >
              <div className="min-w-0 flex-1">
                <span className="font-bold text-[var(--c-gold)] tabular-nums ml-2">{sp.pct}%</span>
                <span className="text-[var(--c-text)]">{sp.label}</span>
              </div>
              <div className="font-extrabold text-[var(--c-title)] tabular-nums shrink-0">
                {fmtCurrency(sp.amount)}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Revenue Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {sections.map((sec) => (
          <div
            key={sec.key}
            className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[var(--c-title)]">{sec.title}</h2>
                <div className="text-xs font-bold text-[var(--c-ok)] tabular-nums mt-0.5">
                  {fmtCurrency(sec.total)}
                </div>
              </div>
              {!locked && sec.allowAdd && (
                <button
                  type="button"
                  onClick={() => onAddPair(sec.key)}
                  className="no-print inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-xs font-bold text-[var(--c-gold)]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>صف</span>
                </button>
              )}
            </div>

            {sec.rows.length === 0 ? (
              <div className="py-4 text-center text-xs text-[var(--c-muted)]">لا توجد بنود مسجلة</div>
            ) : (
              <div className="space-y-2">
                {sec.rows.map((r, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] p-2"
                  >
                    {locked ? (
                      <>
                        <div className="flex-1 text-xs text-[var(--c-text)] px-1">{r[0] || '—'}</div>
                        <div className="text-xs font-bold text-[var(--c-title)] tabular-nums px-2">
                          {fmtCurrency(r[1])}
                        </div>
                      </>
                    ) : (
                      <>
                        <input
                          type="text"
                          value={r[0]}
                          placeholder={sec.firstLabel}
                          onChange={(e) => onUpdatePair(sec.key, i, 0, e.target.value)}
                          className="flex-1 min-w-0 min-h-[40px] rounded-lg bg-[var(--c-panel)] border border-[var(--c-border)] px-2.5 text-xs text-[var(--c-title)] focus:outline-none focus:border-[var(--c-gold)]"
                        />
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.01"
                          value={r[1] === 0 ? '' : r[1]}
                          placeholder="0"
                          onChange={(e) =>
                            onUpdatePair(sec.key, i, 1, parseFloat(e.target.value) || 0)
                          }
                          className="w-28 min-h-[40px] rounded-lg bg-[var(--c-panel)] border border-[var(--c-border)] px-2 text-xs font-bold text-[var(--c-title)] text-center tabular-nums focus:outline-none focus:border-[var(--c-gold)]"
                        />
                        {sec.allowAdd && (
                          <button
                            type="button"
                            onClick={() => onRemovePair(sec.key, i)}
                            className="no-print flex h-9 w-9 items-center justify-center rounded-lg text-[var(--c-danger)] hover:bg-[var(--c-danger-soft)] shrink-0"
                            aria-label="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
