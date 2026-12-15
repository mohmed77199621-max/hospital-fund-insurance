import React, { useMemo, useState } from 'react';
import { ChevronDown, Download, Plus, Trash2, UserPlus } from 'lucide-react';
import type { MonthPeriod, PersonRow } from '../types';
import { PEOPLE_GROUPS } from '../data/seed';
import { computeXTotals, personRowTotal } from '../utils/calculations';
import { fmtCurrency, fmtNum, normNid } from '../utils/format';
import { downloadPeopleTemplate, exportPeopleToExcel } from '../utils/excel';

interface Props {
  month: MonthPeriod;
  allMonths: MonthPeriod[];
  readOnly?: boolean;
  onAddPerson: (person: PersonRow) => void;
  onUpdatePersonVal: (personIdx: number, colKey: string, val: number) => void;
  onDeletePerson: (personIdx: number) => void;
  onUpdateOfficial: (idx: number, field: 'nid' | 'name' | 'amount', val: string | number) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const PeopleDistributionView: React.FC<Props> = ({
  month,
  allMonths,
  readOnly = false,
  onAddPerson,
  onUpdatePersonVal,
  onDeletePerson,
  onUpdateOfficial,
  onNotify,
}) => {
  const locked = month.locked || readOnly;
  const [nid, setNid] = useState('');
  const [name, setName] = useState('');
  const [spec, setSpec] = useState('');
  const [dept, setDept] = useState('');
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null);
  const [tab, setTab] = useState<'employees' | 'officials'>('employees');

  const totals = useMemo(() => computeXTotals(month), [month]);
  const staffPool = (totals.net * 50) / 100;
  const distributedTotal = useMemo(
    () => month.peopleDist.rows.reduce((s, r) => s + personRowTotal(r.v), 0),
    [month.peopleDist.rows]
  );
  const officialsTotal = useMemo(
    () => month.peopleDist.officials.reduce((s, o) => s + (Number(o.amount) || 0), 0),
    [month.peopleDist.officials]
  );

  const handleNidBlur = () => {
    const key = normNid(nid);
    if (key.length < 10) return;
    for (let i = allMonths.length - 1; i >= 0; i--) {
      const hit = allMonths[i].peopleDist.rows.find((r) => normNid(r.nid) === key);
      if (hit) {
        if (!name) setName(hit.name);
        if (!spec) setSpec(hit.spec);
        if (!dept) setDept(hit.dept);
        onNotify('تم جلب بيانات الموظف من الشهور السابقة');
        break;
      }
    }
  };

  const handleAdd = () => {
    if (!name.trim()) {
      onNotify('أدخل اسم الموظف أولاً', true);
      return;
    }
    const cleanNid = normNid(nid);
    if (cleanNid && month.peopleDist.rows.some((r) => normNid(r.nid) === cleanNid)) {
      onNotify('الرقم القومى مسجل بالفعل فى هذا الشهر', true);
      return;
    }
    onAddPerson({
      nid: nid.trim(),
      name: name.trim(),
      spec: spec.trim(),
      dept: dept.trim(),
      v: {},
    });
    setNid('');
    setName('');
    setSpec('');
    setDept('');
    onNotify('تمت إضافة الموظف');
  };

  return (
    <div className="space-y-4">
      {/* Pool summary */}
      <div className="rounded-3xl bg-[var(--c-panel)] border border-[var(--c-border)] p-5 grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div>
          <div className="text-[11px] text-[var(--c-muted)]">حصة الأطباء والعاملين (50%)</div>
          <div className="text-lg font-extrabold text-[var(--c-gold)] tabular-nums mt-0.5">
            {fmtCurrency(staffPool)}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[var(--c-muted)]">الموزَّع فعلياً</div>
          <div className="text-lg font-extrabold text-[var(--c-ok)] tabular-nums mt-0.5">
            {fmtCurrency(distributedTotal)}
          </div>
        </div>
        <div className="col-span-2 sm:col-span-1">
          <div className="text-[11px] text-[var(--c-muted)]">المتبقى</div>
          <div
            className={`text-lg font-extrabold tabular-nums mt-0.5 ${
              staffPool - distributedTotal < 0 ? 'text-[var(--c-danger)]' : 'text-[var(--c-title)]'
            }`}
          >
            {fmtCurrency(staffPool - distributedTotal)}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-1">
        <button
          type="button"
          onClick={() => setTab('employees')}
          className={`min-h-[42px] rounded-xl text-xs font-bold transition ${
            tab === 'employees' ? 'bg-[#1f7a6e] text-white' : 'text-[var(--c-muted)]'
          }`}
        >
          الأطباء والعاملون ({month.peopleDist.rows.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('officials')}
          className={`min-h-[42px] rounded-xl text-xs font-bold transition ${
            tab === 'officials' ? 'bg-[#1f7a6e] text-white' : 'text-[var(--c-muted)]'
          }`}
        >
          كبار المسئولين ({fmtNum(officialsTotal)})
        </button>
      </div>

      {tab === 'employees' ? (
        <div className="space-y-4">
          {!locked && (
            <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h2 className="text-sm font-bold text-[var(--c-title)] flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[var(--c-gold)]" />
                  <span>إضافة موظف جديد</span>
                </h2>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={downloadPeopleTemplate}
                    className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-[var(--c-elevated)] border border-[var(--c-border)] text-[11px] font-bold text-[var(--c-text)]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>نموذج</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!month.peopleDist.rows.length) {
                        onNotify('لا توجد بيانات للتصدير', true);
                        return;
                      }
                      exportPeopleToExcel(month);
                      onNotify('تم تصدير توزيع الأشخاص');
                    }}
                    className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-lg bg-[var(--c-elevated)] border border-[var(--c-border)] text-[11px] font-bold text-[var(--c-gold)]"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Excel</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={14}
                  value={nid}
                  onChange={(e) => setNid(e.target.value)}
                  onBlur={handleNidBlur}
                  placeholder="الرقم القومى"
                  className="min-h-[42px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-xs text-[var(--c-title)] text-center tabular-nums"
                />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="الاسم *"
                  className="min-h-[42px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-xs text-[var(--c-title)]"
                />
                <input
                  type="text"
                  value={spec}
                  onChange={(e) => setSpec(e.target.value)}
                  placeholder="التخصص"
                  className="min-h-[42px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-xs text-[var(--c-title)]"
                />
                <input
                  type="text"
                  value={dept}
                  onChange={(e) => setDept(e.target.value)}
                  placeholder="القسم"
                  className="min-h-[42px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-xs text-[var(--c-title)]"
                />
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#1f7a6e] text-white text-xs font-bold"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة إلى كشف التوزيع</span>
              </button>
            </div>
          )}

          {month.peopleDist.rows.length === 0 ? (
            <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] py-10 text-center text-sm text-[var(--c-muted)]">
              لم يتم إضافة موظفين فى هذا الشهر بعد.
            </div>
          ) : (
            <div className="space-y-2.5">
              {month.peopleDist.rows.map((person, i) => {
                const total = personRowTotal(person.v);
                const open = expandedIdx === i;
                return (
                  <div
                    key={`${person.nid}-${i}`}
                    className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] overflow-hidden"
                  >
                    <div className="p-3.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setExpandedIdx(open ? null : i)}
                        className="flex-1 flex items-center gap-2.5 text-right min-w-0"
                      >
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--c-gold)] shrink-0 transition-transform ${
                            open ? 'rotate-0' : 'rotate-90'
                          }`}
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-[var(--c-title)] truncate">
                            {person.name}
                          </div>
                          <div className="text-[11px] text-[var(--c-muted)] truncate">
                            {[person.dept, person.spec, person.nid].filter(Boolean).join(' · ') || '—'}
                          </div>
                        </div>
                      </button>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-extrabold text-[var(--c-ok)] tabular-nums">
                          {fmtCurrency(total)}
                        </span>
                        {!locked && (
                          <button
                            type="button"
                            onClick={() => onDeletePerson(i)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg text-[var(--c-danger)] hover:bg-[var(--c-danger-soft)]"
                            aria-label="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {open && (
                      <div className="border-t border-[var(--c-border-subtle)] p-3.5 space-y-4 bg-[var(--c-elevated)]">
                        {PEOPLE_GROUPS.map((g) => (
                          <div key={g.key} className="space-y-2">
                            <div className="text-xs font-bold text-[var(--c-gold)]">{g.title}</div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                              {g.cols.map((c) => (
                                <label key={c.k} className="block">
                                  <span className="block text-[10px] text-[var(--c-muted)] mb-1 truncate">
                                    {c.label}
                                  </span>
                                  <input
                                    type="number"
                                    inputMode="decimal"
                                    disabled={locked}
                                    value={person.v[c.k] || ''}
                                    placeholder="0"
                                    onChange={(e) =>
                                      onUpdatePersonVal(i, c.k, parseFloat(e.target.value) || 0)
                                    }
                                    className="w-full min-h-[38px] rounded-lg bg-[var(--c-panel)] border border-[var(--c-border)] px-2 text-xs font-bold text-[var(--c-title)] text-center tabular-nums disabled:opacity-60"
                                  />
                                </label>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {month.peopleDist.officials.map((o, i) => (
            <div
              key={o.role}
              className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-2.5"
            >
              <div className="text-sm font-bold text-[var(--c-gold)]">{o.role}</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  disabled={locked}
                  value={o.name}
                  placeholder="الاسم"
                  onChange={(e) => onUpdateOfficial(i, 'name', e.target.value)}
                  className="min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-xs text-[var(--c-title)] disabled:opacity-60"
                />
                <input
                  type="text"
                  inputMode="numeric"
                  disabled={locked}
                  value={o.nid}
                  placeholder="الرقم القومى"
                  onChange={(e) => onUpdateOfficial(i, 'nid', e.target.value)}
                  className="min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-xs text-[var(--c-title)] text-center tabular-nums disabled:opacity-60"
                />
                <input
                  type="number"
                  inputMode="decimal"
                  disabled={locked}
                  value={o.amount || ''}
                  placeholder="المبلغ"
                  onChange={(e) =>
                    onUpdateOfficial(i, 'amount', parseFloat(e.target.value) || 0)
                  }
                  className="col-span-2 sm:col-span-1 min-h-[40px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-xs font-bold text-[var(--c-ok)] text-center tabular-nums disabled:opacity-60"
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
