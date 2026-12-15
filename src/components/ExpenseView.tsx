import React, { useMemo } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { MonthPeriod, PairRow } from '../types';
import { computeXTotals } from '../utils/calculations';
import { fmtCurrency } from '../utils/format';

type ExpKey =
  | 'xExpEcoExt'
  | 'xExpEcoInt'
  | 'xExpInsExt'
  | 'xExpInsInt'
  | 'xExpStateInt'
  | 'xExpKidney';

interface Props {
  month: MonthPeriod;
  readOnly?: boolean;
  onUpdatePair: (key: ExpKey, idx: number, col: 0 | 1, val: string | number) => void;
  onAddPair: (key: ExpKey) => void;
  onRemovePair: (key: ExpKey, idx: number) => void;
}

export const ExpenseView: React.FC<Props> = ({
  month,
  readOnly = false,
  onUpdatePair,
  onAddPair,
  onRemovePair,
}) => {
  const locked = month.locked || readOnly;
  const totals = useMemo(() => computeXTotals(month), [month]);

  const groups: Array<{
    key: ExpKey;
    title: string;
    rows: PairRow[];
  }> = [
    { key: 'xExpEcoExt', title: 'منصرف الاقتصادى — خارجى', rows: month.xExpEcoExt },
    { key: 'xExpEcoInt', title: 'منصرف الاقتصادى — داخلى', rows: month.xExpEcoInt },
    { key: 'xExpInsExt', title: 'منصرف التأمين — خارجى', rows: month.xExpInsExt },
    { key: 'xExpInsInt', title: 'منصرف التأمين — داخلى', rows: month.xExpInsInt },
    { key: 'xExpStateInt', title: 'منصرف نفقة الدولة — داخلى', rows: month.xExpStateInt },
    { key: 'xExpKidney', title: 'منصرف تحاليل الكلى', rows: month.xExpKidney },
  ];

  return (
    <div className="space-y-4">
      <div className="rounded-3xl bg-[var(--c-panel)] border border-[var(--c-border)] p-5 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs text-[var(--c-muted)]">إجمالى المنصرف الكلى</div>
          <div className="text-2xl font-extrabold text-[var(--c-danger)] tabular-nums mt-1">
            {fmtCurrency(totals.expAll)}
          </div>
        </div>
        <div className="text-left text-xs text-[var(--c-muted)] space-y-1 tabular-nums">
          <div>اقتصادى: {fmtCurrency(totals.expEco)}</div>
          <div>تأمين: {fmtCurrency(totals.expIns)}</div>
          <div>نفقة دولة: {fmtCurrency(totals.expState)}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {groups.map((g) => {
          const gTotal = g.rows.reduce((s, r) => s + (Number(r[1]) || 0), 0);
          return (
            <div
              key={g.key}
              className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[var(--c-title)]">{g.title}</h2>
                  <div className="text-xs font-bold text-[var(--c-gold)] tabular-nums mt-0.5">
                    {fmtCurrency(gTotal)}
                  </div>
                </div>
                {!locked && (
                  <button
                    type="button"
                    onClick={() => onAddPair(g.key)}
                    className="no-print inline-flex items-center gap-1 min-h-[38px] px-3 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-xs font-bold text-[var(--c-gold)]"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>بند</span>
                  </button>
                )}
              </div>

              {g.rows.length === 0 ? (
                <div className="py-4 text-center text-xs text-[var(--c-muted)]">لا توجد بنود</div>
              ) : (
                <div className="space-y-2">
                  {g.rows.map((r, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-2 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] p-2"
                    >
                      {locked ? (
                        <>
                          <div className="flex-1 text-xs text-[var(--c-text)] px-1">{r[0]}</div>
                          <div className="text-xs font-bold text-[var(--c-title)] tabular-nums px-2">
                            {fmtCurrency(r[1])}
                          </div>
                        </>
                      ) : (
                        <>
                          <input
                            type="text"
                            value={r[0]}
                            placeholder="اسم البند"
                            onChange={(e) => onUpdatePair(g.key, i, 0, e.target.value)}
                            className="flex-1 min-w-0 min-h-[40px] rounded-lg bg-[var(--c-panel)] border border-[var(--c-border)] px-2.5 text-xs text-[var(--c-title)] focus:outline-none focus:border-[var(--c-gold)]"
                          />
                          <input
                            type="number"
                            inputMode="decimal"
                            step="0.01"
                            value={r[1] === 0 ? '' : r[1]}
                            placeholder="0"
                            onChange={(e) =>
                              onUpdatePair(g.key, i, 1, parseFloat(e.target.value) || 0)
                            }
                            className="w-28 min-h-[40px] rounded-lg bg-[var(--c-panel)] border border-[var(--c-border)] px-2 text-xs font-bold text-[var(--c-title)] text-center tabular-nums focus:outline-none focus:border-[var(--c-gold)]"
                          />
                          <button
                            type="button"
                            onClick={() => onRemovePair(g.key, i)}
                            className="no-print flex h-9 w-9 items-center justify-center rounded-lg text-[var(--c-danger)] hover:bg-[var(--c-danger-soft)] shrink-0"
                            aria-label="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
