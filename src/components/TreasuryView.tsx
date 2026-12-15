import React, { useMemo, useState } from 'react';
import { Download, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { TreasuryRow } from '../types';
import { treasuryRowTotal } from '../utils/calculations';
import { fmtCurrency, fmtNum } from '../utils/format';
import { exportTreasuryToExcel } from '../utils/excel';
import { BottomSheet } from './BottomSheet';

interface Props {
  rows: TreasuryRow[];
  readOnly?: boolean;
  onSaveRow: (row: TreasuryRow, editIdx: number | null) => void;
  onDeleteRow: (idx: number) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

const emptyRow = (): TreasuryRow => ({
  m: '',
  period: 'الصباحية',
  from: '',
  to: '',
  group: '',
  receiptNo: '',
  clinics: 0,
  visit: 0,
  econ: 0,
  deficit: 0,
  martyrs: 0,
  companion: 0,
  decisions: 0,
  bankRef: '',
  bankDate: '',
  notes: '',
});

export const TreasuryView: React.FC<Props> = ({
  rows,
  readOnly = false,
  onSaveRow,
  onDeleteRow,
  onNotify,
}) => {
  const [periodFilter, setPeriodFilter] = useState<'all' | 'الصباحية' | 'المسائية'>('all');
  const [search, setSearch] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editIdx, setEditIdx] = useState<number | null>(null);
  const [draft, setDraft] = useState<TreasuryRow>(emptyRow());

  const filtered = useMemo(() => {
    const q = search.trim();
    return rows
      .map((row, idx) => ({ row, idx }))
      .filter(({ row }) => {
        if (periodFilter !== 'all' && !row.period.includes(periodFilter.slice(0, 4))) return false;
        if (!q) return true;
        return (
          row.receiptNo.includes(q) ||
          row.bankDate.includes(q) ||
          row.bankRef.includes(q) ||
          row.notes.includes(q)
        );
      });
  }, [rows, periodFilter, search]);

  const grandTotal = useMemo(
    () => filtered.reduce((s, { row }) => s + treasuryRowTotal(row), 0),
    [filtered]
  );

  const openNew = () => {
    setEditIdx(null);
    setDraft(emptyRow());
    setSheetOpen(true);
  };

  const openEdit = (idx: number) => {
    setEditIdx(idx);
    setDraft({ ...rows[idx] });
    setSheetOpen(true);
  };

  const handleSubmit = () => {
    onSaveRow(draft, editIdx);
    setSheetOpen(false);
    onNotify(editIdx === null ? 'تم إضافة إيصال الخزنة' : 'تم تحديث إيصال الخزنة');
  };

  const setNum = (field: keyof TreasuryRow, val: string) => {
    setDraft((prev) => ({ ...prev, [field]: parseFloat(val) || 0 }));
  };

  return (
    <div className="space-y-4">
      {/* Totals card */}
      <div className="rounded-3xl bg-[var(--c-panel)] border border-[var(--c-border)] p-5 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <div className="text-xs text-[var(--c-muted)]">
            إجمالى إيرادات الخزنة ({filtered.length} إيصال)
          </div>
          <div className="text-2xl font-extrabold text-[var(--c-gold)] tabular-nums mt-1">
            {fmtCurrency(grandTotal)}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!readOnly && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[#1f7a6e] text-white text-xs font-bold"
            >
              <Plus className="w-4 h-4" />
              <span>إيصال</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const ok = exportTreasuryToExcel(rows);
              if (!ok) onNotify('لا توجد بيانات للتصدير', true);
              else onNotify('تم تصدير إيرادات الخزنة');
            }}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-title)] text-xs font-bold"
          >
            <Download className="w-4 h-4" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--c-panel)] border border-[var(--c-border)] p-1 shrink-0">
          {(['all', 'الصباحية', 'المسائية'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriodFilter(p)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition ${
                periodFilter === p
                  ? 'bg-[#1f7a6e] text-white'
                  : 'text-[var(--c-muted)] hover:text-[var(--c-title)]'
              }`}
            >
              {p === 'all' ? 'الكل' : p}
            </button>
          ))}
        </div>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--c-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الإيصال أو تاريخ التوريد..."
            className="w-full min-h-[44px] rounded-xl bg-[var(--c-panel)] border border-[var(--c-border)] pr-9 pl-3 text-sm text-[var(--c-title)] placeholder:text-[var(--c-muted)]/70 focus:outline-none focus:border-[var(--c-gold)]"
          />
        </div>
      </div>

      {/* Rows */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {filtered.map(({ row, idx }) => (
          <div
            key={`${row.receiptNo}-${idx}`}
            className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm min-w-0">
                <span className="font-extrabold text-[var(--c-gold)] tabular-nums">
                  #{row.receiptNo || '—'}
                </span>
                <span aria-hidden="true" className="text-[var(--c-muted)]">
                  ·
                </span>
                <span className="text-xs text-[var(--c-text)] truncate">{row.period}</span>
              </div>
              {!readOnly && (
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => openEdit(idx)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--c-text)] hover:bg-[var(--c-elevated)]"
                    aria-label="تعديل"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRow(idx)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--c-danger)] hover:bg-[var(--c-danger-soft)]"
                    aria-label="حذف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--c-muted)] tabular-nums">
              <span>عيادات: {fmtNum(row.clinics)}</span>
              <span>اقتصادى: {fmtNum(row.econ)}</span>
              <span>زيارة: {fmtNum(row.visit)}</span>
              <span>شهداء: {fmtNum(row.martyrs)}</span>
              {row.decisions > 0 && <span>قرارات: {fmtNum(row.decisions)}</span>}
            </div>

            <div className="pt-2 border-t border-[var(--c-border-subtle)] flex items-center justify-between text-xs">
              <span className="text-[var(--c-muted)] tabular-nums">
                توريد: {row.bankDate || '—'}
                {row.bankRef ? ` · مرجع ${row.bankRef}` : ''}
              </span>
              <span className="font-extrabold text-[var(--c-ok)] tabular-nums">
                {fmtCurrency(treasuryRowTotal(row))}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Bottom Sheet */}
      <BottomSheet
        open={sheetOpen}
        title={editIdx === null ? 'إضافة إيصال خزنة' : `تعديل إيصال #${draft.receiptNo}`}
        onClose={() => setSheetOpen(false)}
      >
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">رقم الإيصال 37 ع.ح</span>
              <input
                type="text"
                value={draft.receiptNo}
                onChange={(e) => setDraft({ ...draft, receiptNo: e.target.value })}
                className="w-full min-h-[42px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)] text-center tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">الفترة</span>
              <select
                value={draft.period}
                onChange={(e) => setDraft({ ...draft, period: e.target.value })}
                className="w-full min-h-[42px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)]"
              >
                <option value="الصباحية">الصباحية</option>
                <option value="المسائية">المسائية</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">عيادات</span>
              <input
                type="number"
                inputMode="decimal"
                value={draft.clinics || ''}
                onChange={(e) => setNum('clinics', e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-sm text-[var(--c-title)] text-center tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">اقتصادى عادى</span>
              <input
                type="number"
                inputMode="decimal"
                value={draft.econ || ''}
                onChange={(e) => setNum('econ', e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-sm text-[var(--c-title)] text-center tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">زيارة عادية</span>
              <input
                type="number"
                inputMode="decimal"
                value={draft.visit || ''}
                onChange={(e) => setNum('visit', e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-sm text-[var(--c-title)] text-center tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">صندوق شهداء</span>
              <input
                type="number"
                inputMode="decimal"
                value={draft.martyrs || ''}
                onChange={(e) => setNum('martyrs', e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-sm text-[var(--c-title)] text-center tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">قرارات</span>
              <input
                type="number"
                inputMode="decimal"
                value={draft.decisions || ''}
                onChange={(e) => setNum('decisions', e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-sm text-[var(--c-title)] text-center tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">مرافق مريض</span>
              <input
                type="number"
                inputMode="decimal"
                value={draft.companion || ''}
                onChange={(e) => setNum('companion', e.target.value)}
                className="w-full min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-sm text-[var(--c-title)] text-center tabular-nums"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">تاريخ التوريد</span>
              <input
                type="date"
                value={draft.bankDate}
                onChange={(e) => setDraft({ ...draft, bankDate: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-xs text-[var(--c-title)] text-center"
              />
            </label>
            <label className="block">
              <span className="block text-[11px] text-[var(--c-muted)] mb-1">رقم توريد البنك</span>
              <input
                type="text"
                value={draft.bankRef}
                onChange={(e) => setDraft({ ...draft, bankRef: e.target.value })}
                className="w-full min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-sm text-[var(--c-title)] text-center"
              />
            </label>
          </div>

          <label className="block">
            <span className="block text-[11px] text-[var(--c-muted)] mb-1">ملاحظات</span>
            <input
              type="text"
              value={draft.notes}
              onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              className="w-full min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)]"
            />
          </label>

          <button
            type="button"
            onClick={handleSubmit}
            className="w-full min-h-[48px] rounded-xl bg-[#1f7a6e] text-white text-sm font-bold mt-2"
          >
            {editIdx === null ? 'إضافة الإيصال' : 'حفظ التعديلات'}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};
