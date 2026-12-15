import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import type { MonthPeriod } from '../types';
import { supplyAfterMartyrs } from '../utils/calculations';
import { fmtCurrency, fmtNum } from '../utils/format';

interface Props {
  month: MonthPeriod;
  readOnly?: boolean;
  onUpdateSupply: (idx: number, col: 0 | 1 | 2 | 3 | 4, val: string | number) => void;
  onAddSupply: () => void;
  onRemoveSupply: (idx: number) => void;
}

export const SupplyView: React.FC<Props> = ({
  month,
  readOnly = false,
  onUpdateSupply,
  onAddSupply,
  onRemoveSupply,
}) => {
  const locked = month.locked || readOnly;
  const [search, setSearch] = useState('');

  const totals = useMemo(() => {
    const ms = month.supply.reduce((s, r) => s + (Number(r[1]) || 0), 0);
    const es = month.supply.reduce((s, r) => s + (Number(r[2]) || 0), 0);
    const mr = month.supply.reduce((s, r) => s + (Number(r[3]) || 0), 0);
    const er = month.supply.reduce((s, r) => s + (Number(r[4]) || 0), 0);
    return {
      ms,
      es,
      ts: ms + es,
      mr,
      er,
      tr: mr + er,
      afterMartyrs: supplyAfterMartyrs(month.supply),
    };
  }, [month.supply]);

  const filtered = useMemo(() => {
    const q = search.trim();
    return month.supply
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => !q || row[0].includes(q));
  }, [month.supply, search]);

  return (
    <div className="space-y-4">
      {/* Totals grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5">
          <div className="text-[11px] text-[var(--c-muted)]">إجمالى التوريد</div>
          <div className="text-base font-extrabold text-[var(--c-gold)] tabular-nums mt-1">
            {fmtCurrency(totals.ts)}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5">
          <div className="text-[11px] text-[var(--c-muted)]">صباحى / مسائى</div>
          <div className="text-xs font-bold text-[var(--c-title)] tabular-nums mt-1.5">
            {fmtNum(totals.ms)} / {fmtNum(totals.es)}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5">
          <div className="text-[11px] text-[var(--c-muted)]">إجمالى الإيصالات</div>
          <div className="text-base font-extrabold text-[var(--c-title)] tabular-nums mt-1">
            {fmtNum(totals.tr)}
          </div>
        </div>
        <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5">
          <div className="text-[11px] text-[var(--c-muted)]">بعد حذف طابع الشهداء</div>
          <div className="text-base font-extrabold text-[var(--c-ok)] tabular-nums mt-1">
            {fmtNum(totals.afterMartyrs)}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--c-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث فى بنود التوريد..."
            className="w-full min-h-[44px] rounded-xl bg-[var(--c-panel)] border border-[var(--c-border)] pr-9 pl-3 text-sm text-[var(--c-title)] placeholder:text-[var(--c-muted)]/70 focus:outline-none focus:border-[var(--c-gold)]"
          />
        </div>
        {!locked && (
          <button
            type="button"
            onClick={onAddSupply}
            className="no-print inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#1f7a6e] text-white text-xs font-bold shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>بند</span>
          </button>
        )}
      </div>

      {/* Mobile-friendly cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {filtered.map(({ row, idx }) => {
          const ts = (Number(row[1]) || 0) + (Number(row[2]) || 0);
          const tr = (Number(row[3]) || 0) + (Number(row[4]) || 0);
          return (
            <div
              key={idx}
              className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                {locked ? (
                  <div className="text-sm font-bold text-[var(--c-title)] truncate">{row[0]}</div>
                ) : (
                  <input
                    type="text"
                    value={row[0]}
                    onChange={(e) => onUpdateSupply(idx, 0, e.target.value)}
                    className="flex-1 min-w-0 min-h-[38px] rounded-lg bg-[var(--c-elevated)] border border-[var(--c-border)] px-2.5 text-sm font-bold text-[var(--c-title)]"
                  />
                )}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-extrabold text-[var(--c-gold)] tabular-nums">
                    {fmtCurrency(ts)}
                  </span>
                  {!locked && (
                    <button
                      type="button"
                      onClick={() => onRemoveSupply(idx)}
                      className="no-print flex h-8 w-8 items-center justify-center rounded-lg text-[var(--c-danger)] hover:bg-[var(--c-danger-soft)]"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="block">
                  <span className="block text-[10px] text-[var(--c-muted)] mb-0.5">توريد صباحى</span>
                  {locked ? (
                    <div className="font-bold text-[var(--c-title)] tabular-nums">{fmtNum(row[1])}</div>
                  ) : (
                    <input
                      type="number"
                      inputMode="decimal"
                      value={row[1] === 0 ? '' : row[1]}
                      placeholder="0"
                      onChange={(e) => onUpdateSupply(idx, 1, parseFloat(e.target.value) || 0)}
                      className="w-full min-h-[36px] rounded-lg bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-center font-bold text-[var(--c-title)] tabular-nums"
                    />
                  )}
                </label>
                <label className="block">
                  <span className="block text-[10px] text-[var(--c-muted)] mb-0.5">توريد مسائى</span>
                  {locked ? (
                    <div className="font-bold text-[var(--c-title)] tabular-nums">{fmtNum(row[2])}</div>
                  ) : (
                    <input
                      type="number"
                      inputMode="decimal"
                      value={row[2] === 0 ? '' : row[2]}
                      placeholder="0"
                      onChange={(e) => onUpdateSupply(idx, 2, parseFloat(e.target.value) || 0)}
                      className="w-full min-h-[36px] rounded-lg bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-center font-bold text-[var(--c-title)] tabular-nums"
                    />
                  )}
                </label>
                <label className="block">
                  <span className="block text-[10px] text-[var(--c-muted)] mb-0.5">إيصالات صباحى</span>
                  {locked ? (
                    <div className="font-semibold text-[var(--c-text)] tabular-nums">{fmtNum(row[3])}</div>
                  ) : (
                    <input
                      type="number"
                      inputMode="numeric"
                      value={row[3] === 0 ? '' : row[3]}
                      placeholder="0"
                      onChange={(e) => onUpdateSupply(idx, 3, parseFloat(e.target.value) || 0)}
                      className="w-full min-h-[36px] rounded-lg bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-center text-[var(--c-text)] tabular-nums"
                    />
                  )}
                </label>
                <label className="block">
                  <span className="block text-[10px] text-[var(--c-muted)] mb-0.5">إيصالات مسائى</span>
                  {locked ? (
                    <div className="font-semibold text-[var(--c-text)] tabular-nums">{fmtNum(row[4])}</div>
                  ) : (
                    <input
                      type="number"
                      inputMode="numeric"
                      value={row[4] === 0 ? '' : row[4]}
                      placeholder="0"
                      onChange={(e) => onUpdateSupply(idx, 4, parseFloat(e.target.value) || 0)}
                      className="w-full min-h-[36px] rounded-lg bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-center text-[var(--c-text)] tabular-nums"
                    />
                  )}
                </label>
              </div>

              <div className="pt-1.5 border-t border-[var(--c-border-subtle)] flex items-center justify-between text-[11px] text-[var(--c-muted)]">
                <span>إجمالى الإيصالات</span>
                <span className="font-bold text-[var(--c-title)] tabular-nums">{fmtNum(tr)}</span>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full py-10 text-center text-sm text-[var(--c-muted)]">
            لا توجد بنود توريد
          </div>
        )}
      </div>
    </div>
  );
};
