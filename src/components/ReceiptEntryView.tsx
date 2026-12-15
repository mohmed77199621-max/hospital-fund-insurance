import React, { useMemo, useState } from 'react';
import {
  Ban,
  BookOpen,
  Download,
  Moon,
  Search,
  Sun,
  Trash2,
  Undo2,
} from 'lucide-react';
import type { AppUser, MonthPeriod, ReceiptRow, SessionKey } from '../types';
import {
  getBookletStatus,
  receiptRowTotal,
} from '../utils/calculations';
import { canSeeReceiptRow, getBookletForUser, hasPerm } from '../utils/permissions';
import { fmtCurrency, fmtNum, incrementReceiptNo, numOf, todayIso, uid } from '../utils/format';
import { exportLogToExcel } from '../utils/excel';
import { BottomSheet } from './BottomSheet';

interface Props {
  month: MonthPeriod;
  session: SessionKey;
  services: string[];
  servicePrices: Record<string, number>;
  serviceMartyrPrices: Record<string, number>;
  hiddenServices: string[];
  currentUser: AppUser;
  onAddReceipt: (session: SessionKey, row: ReceiptRow, nextReceiptNo: string, group: string) => void;
  onDeleteReceipt: (session: SessionKey, rid: string) => void;
  onUndoLastReceipt: (session: SessionKey) => void;
  onSaveBooklet: (session: SessionKey, start: string, end: string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const ReceiptEntryView: React.FC<Props> = ({
  month,
  session,
  services,
  servicePrices,
  serviceMartyrPrices,
  hiddenServices,
  currentUser,
  onAddReceipt,
  onDeleteReceipt,
  onUndoLastReceipt,
  onSaveBooklet,
  onNotify,
}) => {
  const [subTab, setSubTab] = useState<'entry' | 'log'>('entry');
  const [date, setDate] = useState(todayIso());
  const [group, setGroup] = useState(month.lastGroup || '');
  const [search, setSearch] = useState('');
  const [selectedServiceIdx, setSelectedServiceIdx] = useState<number | null>(null);
  const [amountStr, setAmountStr] = useState('');
  const [bookletOpen, setBookletOpen] = useState(false);
  const [bkStart, setBkStart] = useState('');
  const [bkEnd, setBkEnd] = useState('');
  const [voidConfirmOpen, setVoidConfirmOpen] = useState(false);

  const booklet = getBookletForUser(month, session, currentUser);
  const bkStatus = getBookletStatus(booklet);
  const rawRows = session === 'evening' ? month.receiptLogEvening : month.receiptLogMorning;
  const rows = useMemo(
    () => rawRows.filter((r) => canSeeReceiptRow(currentUser, r)),
    [rawRows, currentUser]
  );

  const seeAll = hasPerm(currentUser, 'see_all_entries');
  const sessionLabel = session === 'evening' ? 'المسائية' : 'الصباحية';
  const receiptNo = bkStatus.ok ? booklet.current || '' : '';

  const todayStats = useMemo(() => {
    const todayRows = rows.filter((r) => !r.void && r.date === date);
    const total = todayRows.reduce((s, r) => s + receiptRowTotal(r), 0);
    return { count: todayRows.length, total };
  }, [rows, date]);

  const monthSummary = useMemo(() => {
    const mRows = month.receiptLogMorning.filter((r) => canSeeReceiptRow(currentUser, r));
    const eRows = month.receiptLogEvening.filter((r) => canSeeReceiptRow(currentUser, r));
    const totalMorning = mRows
      .filter((r) => !r.void)
      .reduce((s, r) => s + receiptRowTotal(r), 0);
    const totalEvening = eRows
      .filter((r) => !r.void)
      .reduce((s, r) => s + receiptRowTotal(r), 0);
    const countMorning = mRows.filter((r) => !r.void).length;
    const countEvening = eRows.filter((r) => !r.void).length;
    const voidMorning = mRows.filter((r) => r.void).length;
    const voidEvening = eRows.filter((r) => r.void).length;
    return {
      totalMorning,
      totalEvening,
      totalBoth: totalMorning + totalEvening,
      countMorning,
      countEvening,
      voidMorning,
      voidEvening,
    };
  }, [month, currentUser]);

  const visibleServices = useMemo(() => {
    const q = search.trim();
    return services
      .map((name, idx) => ({ name, idx }))
      .filter(({ name }) => !hiddenServices.includes(name) && (!q || name.includes(q)));
  }, [services, hiddenServices, search]);

  const openAmountModal = (idx: number) => {
    if (month.locked) return;
    if (!bkStatus.ok) {
      setBookletOpen(true);
      onNotify(
        bkStatus.reason === 'finished'
          ? 'انتهى الدفتر — عرّف دفتراً جديداً للمتابعة'
          : 'عرّف دفتر إيصالات أولاً قبل الإدخال',
        true
      );
      return;
    }
    const name = services[idx];
    const defaultPrice = servicePrices[name];
    setSelectedServiceIdx(idx);
    setAmountStr(defaultPrice !== undefined && defaultPrice > 0 ? String(defaultPrice) : '');
  };

  const handleSaveReceipt = () => {
    if (selectedServiceIdx === null) return;
    const amount = parseFloat(amountStr);
    if (!amount || amount <= 0) {
      onNotify('أدخل مبلغاً أكبر من صفر', true);
      return;
    }
    if (!receiptNo.trim()) {
      onNotify('رقم الإيصال غير متوفر', true);
      return;
    }

    const svc = Array(services.length).fill(0);
    svc[selectedServiceIdx] = amount;

    const martyrIdx = services.findIndex((n) => n.trim() === 'شهداء');
    const selectedName = services[selectedServiceIdx];
    if (martyrIdx > -1 && martyrIdx !== selectedServiceIdx) {
      const mp = serviceMartyrPrices[selectedName];
      svc[martyrIdx] = mp !== undefined && !Number.isNaN(mp) ? Number(mp) : 5;
    }

    const row: ReceiptRow = {
      rid: uid('r'),
      by: currentUser.id,
      byName: currentUser.name,
      date,
      receiptNo: receiptNo.trim(),
      group: group.trim(),
      booklet: `${booklet.start}-${booklet.end}`,
      svc,
      daily: '',
      notes: '',
    };

    onAddReceipt(session, row, incrementReceiptNo(receiptNo), group.trim());
    setSelectedServiceIdx(null);
    setAmountStr('');
    onNotify(`تم حفظ الإيصال رقم ${row.receiptNo}`);
  };

  const handleSaveVoid = () => {
    if (!bkStatus.ok || !receiptNo.trim()) {
      setVoidConfirmOpen(false);
      setBookletOpen(true);
      return;
    }
    const row: ReceiptRow = {
      rid: uid('r'),
      by: currentUser.id,
      byName: currentUser.name,
      date,
      receiptNo: receiptNo.trim(),
      group: group.trim(),
      booklet: `${booklet.start}-${booklet.end}`,
      svc: Array(services.length).fill(0),
      daily: '',
      notes: 'إيصال لاغى',
      void: true,
    };
    onAddReceipt(session, row, incrementReceiptNo(receiptNo), group.trim());
    setVoidConfirmOpen(false);
    onNotify(`تم تسجيل الإيصال ${row.receiptNo} كلاغى`);
  };

  const handleSaveBooklet = () => {
    const s = bkStart.trim();
    const e = bkEnd.trim();
    if (!s || !e) {
      onNotify('أدخل رقمى بداية ونهاية الدفتر', true);
      return;
    }
    if (numOf(e) < numOf(s)) {
      onNotify('رقم النهاية يجب أن يكون أكبر من أو يساوى البداية', true);
      return;
    }
    onSaveBooklet(session, s, e);
    setBookletOpen(false);
    setBkStart('');
    setBkEnd('');
    onNotify(`تم بدء الدفتر ${s} – ${e}`);
  };

  const handleExport = () => {
    const ok = exportLogToExcel(month, session, services, rows);
    if (!ok) onNotify('لا توجد بيانات فى السجل للتصدير', true);
    else onNotify('تم تصدير ملف Excel بنجاح');
  };

  const selectedMartyrFee = useMemo(() => {
    if (selectedServiceIdx === null) return 0;
    const martyrIdx = services.findIndex((n) => n.trim() === 'شهداء');
    if (martyrIdx === -1 || martyrIdx === selectedServiceIdx) return 0;
    const mp = serviceMartyrPrices[services[selectedServiceIdx]];
    return mp !== undefined && !Number.isNaN(mp) ? Number(mp) : 5;
  }, [selectedServiceIdx, services, serviceMartyrPrices]);

  return (
    <div className="space-y-3">
      {/* Sub-navigation segmented control */}
      <div className="no-print grid grid-cols-2 gap-1.5 rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-1">
        <button
          type="button"
          onClick={() => setSubTab('entry')}
          className={`min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'entry'
              ? 'bg-[#1f7a6e] text-white'
              : 'text-[var(--c-muted)] hover:text-[var(--c-title)]'
          }`}
        >
          {session === 'morning' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          <span>إدخال الإيصالات</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('log')}
          className={`min-h-[44px] rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition ${
            subTab === 'log'
              ? 'bg-[#1f7a6e] text-white'
              : 'text-[var(--c-muted)] hover:text-[var(--c-title)]'
          }`}
        >
          <span>السجل والملخص ({rows.length})</span>
        </button>
      </div>

      {subTab === 'entry' ? (
        <div className="space-y-3">
          {/* Live day strip */}
          {!month.locked && (
            <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] px-3 py-2.5 flex items-center justify-between gap-2">
              <div className="grid grid-cols-3 gap-2 flex-1 text-center">
                <div>
                  <div className="text-[10px] text-[var(--c-muted)]">الإيصال التالى</div>
                  <div className="text-sm font-extrabold text-[var(--c-gold)] tabular-nums">
                    {bkStatus.ok ? receiptNo : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--c-muted)]">إيصالات اليوم</div>
                  <div className="text-sm font-extrabold text-[var(--c-title)] tabular-nums">
                    {todayStats.count}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--c-muted)]">إجمالى اليوم</div>
                  <div className="text-sm font-extrabold text-[var(--c-ok)] tabular-nums">
                    {fmtNum(todayStats.total)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUndoLastReceipt(session)}
                disabled={rows.length === 0}
                className="min-h-[42px] px-3 rounded-xl bg-[var(--c-danger-soft)] border border-[var(--c-danger)]/35 text-[var(--c-danger)] text-xs font-bold flex items-center gap-1 disabled:opacity-40 shrink-0 active:scale-95 transition"
                title="تراجع عن آخر إيصال"
              >
                <Undo2 className="w-4 h-4" />
                <span>تراجع</span>
              </button>
            </div>
          )}

          {/* Booklet & entry metadata */}
          {!month.locked && (
            <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="text-xs leading-relaxed">
                  {bkStatus.ok ? (
                    <span className="text-[var(--c-text)]">
                      دفتر <strong className="text-[var(--c-title)]">{sessionLabel}</strong>:{' '}
                      <span className="tabular-nums text-[var(--c-gold)] font-bold">
                        {booklet.start} – {booklet.end}
                      </span>
                    </span>
                  ) : bkStatus.reason === 'finished' ? (
                    <span className="text-[var(--c-danger)] font-bold">
                      انتهى الدفتر ({booklet.start}–{booklet.end})، عرّف دفتراً جديداً
                    </span>
                  ) : (
                    <span className="text-[var(--c-gold)] font-bold">
                      لم يتم تعريف دفتر للفترة {sessionLabel}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setBookletOpen(true)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[#1f7a6e] text-white text-xs font-bold active:scale-95 transition"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>تعريف دفتر</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <label className="block">
                  <span className="block text-[11px] text-[var(--c-muted)] mb-1">التاريخ</span>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)] text-center focus:outline-none focus:border-[var(--c-gold)]"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] text-[var(--c-muted)] mb-1">رقم الإيصال</span>
                  <input
                    type="text"
                    readOnly
                    value={receiptNo}
                    placeholder="—"
                    className="w-full min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm font-bold text-[var(--c-gold)] text-center tabular-nums"
                  />
                </label>
                <label className="block col-span-2 sm:col-span-1">
                  <span className="block text-[11px] text-[var(--c-muted)] mb-1">المجموعة</span>
                  <input
                    type="text"
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                    placeholder="اختيارى"
                    className="w-full min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)] text-center focus:outline-none focus:border-[var(--c-gold)]"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Search & Services touch grid */}
          {!month.locked ? (
            <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-3">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[var(--c-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="ابحث عن بند..."
                    className="w-full min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] pr-9 pl-3 text-sm text-[var(--c-title)] placeholder:text-[var(--c-muted)]/70 focus:outline-none focus:border-[var(--c-gold)]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!bkStatus.ok) {
                      setBookletOpen(true);
                      return;
                    }
                    setVoidConfirmOpen(true);
                  }}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[var(--c-danger-soft)] border border-[var(--c-danger)]/40 text-[var(--c-danger)] text-xs font-bold flex items-center gap-1.5 shrink-0 active:scale-95 transition"
                >
                  <Ban className="w-4 h-4" />
                  <span>لاغى</span>
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2">
                {visibleServices.map(({ name, idx }) => {
                  const defaultPrice = servicePrices[name];
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => openAmountModal(idx)}
                      className="min-h-[58px] px-2 py-2 rounded-2xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-title)] text-center flex flex-col items-center justify-center gap-0.5 hover:border-[var(--c-gold-solid)] active:scale-[0.96] active:bg-[#d4a24c] active:text-[#1e1505] transition"
                    >
                      <span className="text-xs font-bold leading-snug line-clamp-2">{name}</span>
                      {defaultPrice ? (
                        <span className="text-[10px] text-[var(--c-gold)] tabular-nums">
                          {fmtNum(defaultPrice)}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
                {visibleServices.length === 0 && (
                  <div className="col-span-full py-8 text-center text-sm text-[var(--c-muted)]">
                    لا توجد بنود مطابقة للبحث
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-6 text-center text-sm text-[var(--c-muted)]">
              الإدخال غير متاح للشهور المحفوظة. افتح تبويب «السجل والملخص» للاطلاع أو التصدير.
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {/* Month summary metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3">
              <div className="text-[11px] text-[var(--c-muted)]">إجمالى الشهر</div>
              <div className="text-sm font-extrabold text-[var(--c-gold)] mt-1 tabular-nums">
                {fmtCurrency(
                  seeAll
                    ? monthSummary.totalBoth
                    : session === 'morning'
                      ? monthSummary.totalMorning
                      : monthSummary.totalEvening
                )}
              </div>
            </div>
            {(seeAll || session === 'morning') && (
              <>
                <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3">
                  <div className="text-[11px] text-[var(--c-muted)]">توريد صباحى</div>
                  <div className="text-sm font-extrabold text-[var(--c-title)] mt-1 tabular-nums">
                    {fmtCurrency(monthSummary.totalMorning)}
                  </div>
                </div>
                <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3">
                  <div className="text-[11px] text-[var(--c-muted)]">إيصالات صباحى</div>
                  <div className="text-sm font-extrabold text-[var(--c-title)] mt-1 tabular-nums">
                    {fmtNum(monthSummary.countMorning)}
                  </div>
                </div>
              </>
            )}
            {(seeAll || session === 'evening') && (
              <>
                <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3">
                  <div className="text-[11px] text-[var(--c-muted)]">توريد مسائى</div>
                  <div className="text-sm font-extrabold text-[var(--c-title)] mt-1 tabular-nums">
                    {fmtCurrency(monthSummary.totalEvening)}
                  </div>
                </div>
                <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3">
                  <div className="text-[11px] text-[var(--c-muted)]">إيصالات مسائى</div>
                  <div className="text-sm font-extrabold text-[var(--c-title)] mt-1 tabular-nums">
                    {fmtNum(monthSummary.countEvening)}
                  </div>
                </div>
              </>
            )}
            <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3">
              <div className="text-[11px] text-[var(--c-muted)]">إيصالات لاغية</div>
              <div className="text-sm font-extrabold text-[var(--c-danger)] mt-1 tabular-nums">
                {seeAll
                  ? `${monthSummary.voidMorning} / ${monthSummary.voidEvening}`
                  : session === 'morning'
                    ? monthSummary.voidMorning
                    : monthSummary.voidEvening}
              </div>
            </div>
          </div>

          {/* Log header & export */}
          <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-[var(--c-title)]">
                سجل الفترة {sessionLabel} ({rows.length} إيصال)
              </h2>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[#1f7a6e] text-white text-xs font-bold active:scale-95 transition"
              >
                <Download className="w-4 h-4" />
                <span>تصدير Excel</span>
              </button>
            </div>

            {rows.length === 0 ? (
              <div className="py-10 text-center text-sm text-[var(--c-muted)]">
                لا توجد قيود مسجلة فى هذه الفترة بعد.
              </div>
            ) : (
              <div className="space-y-2">
                {rows
                  .slice()
                  .reverse()
                  .map((r) => {
                    const items = services
                      .map((name, i) => ({ name, val: Number(r.svc[i]) || 0 }))
                      .filter((x) => x.val > 0);
                    const total = receiptRowTotal(r);
                    return (
                      <div
                        key={r.rid}
                        className={`rounded-2xl border p-3.5 flex flex-col gap-2 ${
                          r.void
                            ? 'bg-[var(--c-danger-soft)] border-[var(--c-danger)]/35'
                            : 'bg-[var(--c-elevated)] border-[var(--c-border)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0 text-sm">
                            <span
                              className={`font-extrabold tabular-nums ${
                                r.void ? 'text-[var(--c-danger)] line-through' : 'text-[var(--c-gold)]'
                              }`}
                            >
                              #{r.receiptNo}
                            </span>
                            <span aria-hidden="true" className="text-[var(--c-muted)]">
                              ·
                            </span>
                            <span className="text-xs text-[var(--c-muted)] tabular-nums">{r.date}</span>
                            {r.void && (
                              <span className="text-xs font-bold text-[var(--c-danger)]">لاغى</span>
                            )}
                          </div>
                          {!month.locked && (
                            <button
                              type="button"
                              onClick={() => onDeleteReceipt(session, r.rid)}
                              className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--c-danger)] hover:bg-[var(--c-danger-soft)] transition"
                              aria-label="حذف الإيصال"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>

                        {!r.void && (
                          <>
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--c-text)]">
                              {items.map((it) => (
                                <span key={it.name} className="tabular-nums">
                                  {it.name}:{' '}
                                  <strong className="text-[var(--c-title)]">{fmtNum(it.val)}</strong>
                                </span>
                              ))}
                            </div>
                            <div className="flex items-center justify-between pt-1.5 border-t border-[var(--c-border-subtle)] text-xs">
                              <span className="text-[var(--c-muted)]">
                                {r.group ? `مجموعة ${r.group}` : r.byName}
                              </span>
                              <span className="font-extrabold text-[var(--c-ok)] tabular-nums">
                                {fmtCurrency(total)}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Amount Entry Bottom Sheet */}
      <BottomSheet
        open={selectedServiceIdx !== null}
        title={selectedServiceIdx !== null ? services[selectedServiceIdx] : ''}
        onClose={() => setSelectedServiceIdx(null)}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[var(--c-muted)]">
            <span>رقم الإيصال: {receiptNo}</span>
            <span aria-hidden="true">·</span>
            <span>الفترة {sessionLabel}</span>
          </div>

          <label className="block">
            <span className="block text-xs font-bold text-[var(--c-muted)] mb-2">المبلغ (ج.م)</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              autoFocus
              value={amountStr}
              onChange={(e) => setAmountStr(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveReceipt();
              }}
              placeholder="0.00"
              className="w-full min-h-[60px] rounded-2xl bg-[var(--c-elevated)] border-2 border-[var(--c-gold-solid)] text-center text-2xl font-extrabold text-[var(--c-title)] tabular-nums focus:outline-none"
            />
          </label>

          {selectedMartyrFee > 0 && (
            <div className="text-xs text-[var(--c-gold)] text-center">
              سيُضاف تلقائياً <strong className="tabular-nums">{fmtNum(selectedMartyrFee)} ج.م</strong> فى بند «شهداء»
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleSaveReceipt}
              className="min-h-[50px] rounded-2xl bg-[#1f7a6e] text-white text-sm font-bold active:scale-[0.98] transition"
            >
              حفظ الإيصال
            </button>
            <button
              type="button"
              onClick={() => setSelectedServiceIdx(null)}
              className="min-h-[50px] rounded-2xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-text)] text-sm font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Booklet Setup Bottom Sheet */}
      <BottomSheet
        open={bookletOpen}
        title={`تعريف دفتر جديد — ${sessionLabel}`}
        onClose={() => setBookletOpen(false)}
      >
        <div className="space-y-4">
          <label className="block">
            <span className="block text-xs font-bold text-[var(--c-muted)] mb-1.5">من رقم إيصال</span>
            <input
              type="text"
              inputMode="numeric"
              value={bkStart}
              onChange={(e) => setBkStart(e.target.value)}
              placeholder="مثال: 333001"
              className="w-full min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-4 text-center text-base font-bold text-[var(--c-title)] tabular-nums focus:outline-none focus:border-[var(--c-gold)]"
            />
          </label>
          <label className="block">
            <span className="block text-xs font-bold text-[var(--c-muted)] mb-1.5">إلى رقم إيصال</span>
            <input
              type="text"
              inputMode="numeric"
              value={bkEnd}
              onChange={(e) => setBkEnd(e.target.value)}
              placeholder="مثال: 333100"
              className="w-full min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-4 text-center text-base font-bold text-[var(--c-title)] tabular-nums focus:outline-none focus:border-[var(--c-gold)]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleSaveBooklet}
              className="min-h-[48px] rounded-xl bg-[#1f7a6e] text-white text-sm font-bold"
            >
              بدء الدفتر
            </button>
            <button
              type="button"
              onClick={() => setBookletOpen(false)}
              className="min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-text)] text-sm font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Void Receipt Confirm Sheet */}
      <BottomSheet
        open={voidConfirmOpen}
        title="تسجيل إيصال لاغى"
        onClose={() => setVoidConfirmOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--c-text)] leading-relaxed">
            سيتم تسجيل الإيصال رقم{' '}
            <strong className="text-[var(--c-danger)] tabular-nums">{receiptNo}</strong> كإيصال لاغى بدون
            مبلغ أو طابع شهداء، والانتقال تلقائياً إلى الرقم التالى.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleSaveVoid}
              className="min-h-[48px] rounded-xl bg-[#c63a2e] text-white text-sm font-bold"
            >
              تأكيد الإلغاء
            </button>
            <button
              type="button"
              onClick={() => setVoidConfirmOpen(false)}
              className="min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-text)] text-sm font-bold"
            >
              رجوع
            </button>
          </div>
        </div>
      </BottomSheet>
    </div>
  );
};
