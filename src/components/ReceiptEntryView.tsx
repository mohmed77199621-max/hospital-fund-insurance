import React, { useMemo, useState } from 'react';
import {
  Ban,
  BookOpen,
  Download,
  Moon,
  NotebookPen,
  Plus,
  Search,
  Sun,
  Trash2,
  Pencil,
} from 'lucide-react';
import type { AppUser, Journal, MonthPeriod, ReceiptRow, SessionKey } from '../types';
import {
  getBookletStatus,
  journalAmount,
  receiptRowTotal,
} from '../utils/calculations';
import { canSeeReceiptRow, getBookletForUser, hasPerm } from '../utils/permissions';
import { fmtCurrency, fmtNum, incrementReceiptNo, numOf, todayIso, uid } from '../utils/format';
import { exportReceiptsExcel } from '../utils/receiptsExcel';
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
  onUndoLastReceipt?: (session: SessionKey) => void;
  onEditReceipt?: (session: SessionKey, rid: string, patch: Partial<ReceiptRow>) => void;
  onSaveBooklet: (session: SessionKey, start: string, end: string) => void;
  onUpdateJournals?: (updater: (j: Journal[]) => Journal[]) => void;
  onUpdateBookletNote?: (key: string, note: string) => void;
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
  onEditReceipt,
  onSaveBooklet,
  onUpdateJournals,
  onUpdateBookletNote,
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
  const [searchNo, setSearchNo] = useState('');
  const [editRid, setEditRid] = useState<string | null>(null);
  const [eNo, setENo] = useState('');
  const [eDate, setEDate] = useState('');
  const [eGroup, setEGroup] = useState('');
  const [eNotes, setENotes] = useState('');
  const [eAmts, setEAmts] = useState<Record<number, string>>({});
  const [eAdd, setEAdd] = useState('');
  const [journalOpen, setJournalOpen] = useState(false);
  const [jDate, setJDate] = useState(todayIso());
  const [jNotes, setJNotes] = useState('');
  const [editJid, setEditJid] = useState<string | null>(null);
  const [bkNoteKey, setBkNoteKey] = useState<string | null>(null);
  const [bkNoteText, setBkNoteText] = useState('');
  const [jBooks, setJBooks] = useState<Array<{ start: string; end: string }>>([{ start: '', end: '' }]);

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

  const searchResults = useMemo(() => {
    const q = searchNo.trim();
    if (!q) return [];
    return rows.filter((r) => String(r.receiptNo).includes(q)).slice(-15).reverse();
  }, [rows, searchNo]);
  const editRow = editRid ? rawRows.find((r) => r.rid === editRid) || null : null;
  const canEditRow = (r: ReceiptRow) =>
    !month.locked && !!onEditReceipt && (r.by === currentUser.id || hasPerm(currentUser, 'edit_data'));
  const openEditReceipt = (r: ReceiptRow) => {
    setEditRid(r.rid);
    setENo(String(r.receiptNo));
    setEDate(r.date);
    setEGroup(String(r.group ?? ''));
    setENotes(r.notes || '');
    const m: Record<number, string> = {};
    r.svc.forEach((v, i) => {
      if (Number(v)) m[i] = String(v);
    });
    setEAmts(m);
    setEAdd('');
  };
  const saveEditReceipt = () => {
    if (!editRow) return;
    const no = eNo.trim();
    if (!no) return onNotify('رقم الإيصال مطلوب', true);
    if (rawRows.some((r) => r.rid !== editRow.rid && String(r.receiptNo).trim() === no && !r.void)) {
      return onNotify('رقم الإيصال مستخدم فى إيصال آخر', true);
    }
    const svc = services.map((_, i) => {
      const v = parseFloat(eAmts[i] ?? '');
      return Number.isFinite(v) ? v : 0;
    });
    onEditReceipt?.(session, editRow.rid, { receiptNo: no, date: eDate, group: eGroup.trim(), notes: eNotes.trim(), svc });
    setEditRid(null);
    onNotify('تم تعديل الإيصال');
  };

  const handleExport = async () => {
    const ok = await exportReceiptsExcel(month, session, services, rows);
    if (!ok) onNotify('لا توجد بيانات فى السجل للتصدير', true);
    else onNotify('تم تصدير ملف Excel بنجاح');
  };

  const canJournal = !!onUpdateJournals && hasPerm(currentUser, 'edit_data') && !month.locked;
  const journals = (month.journals || []).filter((j) => j.session === session);
  const jValidBooks = jBooks.filter((b) => numOf(b.start) > 0 && numOf(b.end) >= numOf(b.start));
  const jPreview = journalAmount(rawRows, {
    id: 'preview',
    session,
    date: jDate,
    booklets: jValidBooks.map((b) => ({ start: b.start.trim(), end: b.end.trim() })),
  });
  const openJournal = () => {
    const b = getBookletForUser(month, session, currentUser);
    setEditJid(null);
    setJDate(todayIso());
    setJNotes('');
    setJBooks([{ start: b.start || '', end: b.end || '' }]);
    setJournalOpen(true);
  };
  const openEditJournal = (j: Journal) => {
    setEditJid(j.id);
    setJDate(j.date);
    setJNotes(j.notes || '');
    setJBooks(j.booklets.length ? j.booklets.map((b) => ({ start: b.start, end: b.end })) : [{ start: '', end: '' }]);
    setJournalOpen(true);
  };
  const saveJournal = () => {
    if (!jDate) return onNotify('اكتب تاريخ اليومية', true);
    if (!jValidBooks.length) return onNotify('أدخل بداية ونهاية دفتر واحد على الأقل', true);
    const booklets = jValidBooks.map((b) => ({ start: b.start.trim(), end: b.end.trim() }));
    const notes = jNotes.trim();
    if (editJid) {
      onUpdateJournals?.((list) => list.map((x) => (x.id === editJid ? { ...x, date: jDate, booklets, notes } : x)));
    } else {
      onUpdateJournals?.((list) => [...list, { id: uid('j'), session, date: jDate, booklets, notes }]);
    }
    setJournalOpen(false);
    setEditJid(null);
    onNotify(editJid ? 'تم تعديل اليومية' : 'تم حفظ اليومية');
  };

  const bookletList = useMemo(() => {
    const map = new Map<string, { key: string; label: string; start: number; count: number; amount: number }>();
    const touch = (label: string) => {
      const [a, b] = label.split('-').map((x) => x.trim());
      if (!a || !b) return null;
      const key = `${session}|${a}-${b}`;
      if (!map.has(key)) map.set(key, { key, label: `${a} – ${b}`, start: numOf(a), count: 0, amount: 0 });
      return map.get(key)!;
    };
    rows.forEach((r) => {
      if (!r.booklet) return;
      const e = touch(r.booklet);
      if (!e || r.void) return;
      e.count += 1;
      e.amount += receiptRowTotal(r);
    });
    const regs = seeAll
      ? [month.booklet?.[session], ...Object.values(month.booklets || {}).map((x) => x?.[session])]
      : [booklet];
    regs.forEach((b) => {
      if (b?.start && b?.end) touch(`${b.start}-${b.end}`);
    });
    return Array.from(map.values()).sort((x, y) => x.start - y.start);
  }, [rows, month, session, seeAll, booklet]);
  const bookletNotes = month.bookletNotes || {};
  const canBkNote = !!onUpdateBookletNote && hasPerm(currentUser, 'edit_data') && !month.locked;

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
            </div>
          )}

          {/* بحث برقم الإيصال + تعديل */}
          <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-2.5">
            <label className="relative block">
              <Search className="w-4 h-4 text-[var(--c-muted)] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                inputMode="numeric"
                value={searchNo}
                onChange={(e) => setSearchNo(e.target.value)}
                placeholder="ابحث برقم الإيصال لتعديله…"
                className="w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] pr-10 pl-3 text-sm text-[var(--c-title)]"
              />
            </label>
            {searchNo.trim() && searchResults.length === 0 && (
              <div className="text-center text-xs text-[var(--c-muted)] py-2">لا يوجد إيصال بهذا الرقم.</div>
            )}
            {searchResults.map((r) => (
              <div key={r.rid} className="rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] p-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className={`text-sm font-extrabold tabular-nums ${r.void ? 'text-[var(--c-danger)] line-through' : 'text-[var(--c-gold)]'}`}>
                    {r.receiptNo} {r.void && <span className="text-[10px] no-underline">(لاغى)</span>}
                  </div>
                  <div className="text-[11px] text-[var(--c-muted)] truncate">
                    {r.date.split('-').reverse().join('/')}
                    {r.group ? ` — مجموعة ${r.group}` : ''}
                    {' — '}
                    {r.svc.map((v, i) => (Number(v) ? services[i] : '')).filter(Boolean).slice(0, 3).join('، ')}
                  </div>
                </div>
                <div className="text-sm font-extrabold text-[var(--c-title)] tabular-nums">{fmtNum(receiptRowTotal(r))}</div>
                {canEditRow(r) && (
                  <button
                    type="button"
                    onClick={() => openEditReceipt(r)}
                    className="min-h-[40px] px-3 rounded-lg bg-[var(--c-gold-soft)] border border-[var(--c-gold-solid)]/50 text-[var(--c-gold)] text-xs font-bold flex items-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>تعديل</span>
                  </button>
                )}
              </div>
            ))}
          </div>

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

          {/* كل الدفاتر المسجلة بمبالغها */}
          <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[var(--c-title)]">الدفاتر — {sessionLabel} ({bookletList.length})</h2>
              <span className="text-[11px] text-[var(--c-muted)]">
                الإجمالى: <strong className="text-[var(--c-gold)] tabular-nums">{fmtCurrency(bookletList.reduce((s, b) => s + b.amount, 0))}</strong>
              </span>
            </div>
            {bookletList.length === 0 ? (
              <div className="py-4 text-center text-xs text-[var(--c-muted)]">لا توجد دفاتر مسجلة بعد.</div>
            ) : (
              <div className="space-y-2">
                {bookletList.map((b) => (
                  <div key={b.key} className="rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] p-3 flex items-center gap-3">
                    <BookOpen className="w-5 h-5 text-[var(--c-gold)] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-[var(--c-title)] tabular-nums">دفتر {b.label}</div>
                      <div className="text-[11px] text-[var(--c-muted)]">{fmtNum(b.count)} إيصال</div>
                      {bookletNotes[b.key] && <div className="text-[11px] text-[var(--c-gold)] mt-0.5 break-words">📝 {bookletNotes[b.key]}</div>}
                    </div>
                    <div className="text-sm font-extrabold text-[var(--c-title)] tabular-nums">{fmtCurrency(b.amount)}</div>
                    {canBkNote && (
                      <button
                        type="button"
                        aria-label="ملاحظة الدفتر"
                        onClick={() => { setBkNoteKey(b.key); setBkNoteText(bookletNotes[b.key] || ''); }}
                        className="w-9 h-9 rounded-lg text-[var(--c-gold)] bg-[var(--c-gold-soft)] flex items-center justify-center"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* تنزيل السجل والملخص + اليوميات */}
          <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-sm font-bold text-[var(--c-title)]">اليوميات — {sessionLabel}</h2>
              {canJournal && (
                <button
                  type="button"
                  onClick={openJournal}
                  title="يومية جديدة"
                  aria-label="يومية جديدة"
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-[var(--c-gold-soft)] border border-[var(--c-gold-solid)]/60 text-[var(--c-gold)] text-xs font-bold active:scale-95 transition"
                >
                  <NotebookPen className="w-4 h-4" />
                  <span>يومية</span>
                </button>
              )}
            </div>
            {journals.length === 0 ? (
              <div className="py-4 text-center text-xs text-[var(--c-muted)]">لا توجد يوميات بعد.</div>
            ) : (
              <div className="space-y-2">
                {journals.map((j) => (
                  <div key={j.id} className="rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] p-3 flex items-center gap-3">
                    <NotebookPen className="w-5 h-5 text-[var(--c-gold)] shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-[var(--c-title)]">يومية {j.date.split('-').reverse().join('/')}</div>
                      <div className="text-[11px] text-[var(--c-muted)] truncate">
                        {j.booklets.map((b) => `${b.start} – ${b.end}`).join('  |  ')}
                      </div>
                      {j.notes && <div className="text-[11px] text-[var(--c-gold)] mt-0.5 break-words">📝 {j.notes}</div>}
                    </div>
                    <div className="text-sm font-extrabold text-[var(--c-title)] tabular-nums">{fmtCurrency(journalAmount(rawRows, j))}</div>
                    {canJournal && (
                      <button
                        type="button"
                        aria-label="تعديل اليومية"
                        onClick={() => openEditJournal(j)}
                        className="w-9 h-9 rounded-lg text-[var(--c-gold)] bg-[var(--c-gold-soft)] flex items-center justify-center"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                    )}
                    {canJournal && (
                      <button
                        type="button"
                        aria-label="حذف اليومية"
                        onClick={() => onUpdateJournals?.((list) => list.filter((x) => x.id !== j.id))}
                        className="w-9 h-9 rounded-lg text-[var(--c-danger)] bg-[var(--c-danger-soft)] flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
            <button
              type="button"
              onClick={handleExport}
              className="w-full inline-flex items-center justify-center gap-2 min-h-[52px] rounded-2xl bg-[#1f7a6e] text-white text-sm font-bold active:scale-[0.98] transition"
            >
              <Download className="w-5 h-5" />
              <span>تنزيل السجل والملخص (Excel) — {rows.length} إيصال</span>
            </button>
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

      {/* تعديل إيصال */}
      <BottomSheet open={editRow !== null} title={`تعديل الإيصال ${editRow?.receiptNo ?? ''}`} onClose={() => setEditRid(null)}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block"><span className="text-xs text-[var(--c-muted)]">رقم الإيصال</span>
              <input value={eNo} onChange={(e) => setENo(e.target.value)} inputMode="numeric" className="mt-1 w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-center text-[var(--c-title)] text-base" /></label>
            <label className="block"><span className="text-xs text-[var(--c-muted)]">التاريخ</span>
              <input type="date" value={eDate} onChange={(e) => setEDate(e.target.value)} className="mt-1 w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-[var(--c-title)] text-base" /></label>
            <label className="block"><span className="text-xs text-[var(--c-muted)]">المجموعة</span>
              <input value={eGroup} onChange={(e) => setEGroup(e.target.value)} className="mt-1 w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-center text-[var(--c-title)] text-base" /></label>
            <label className="block"><span className="text-xs text-[var(--c-muted)]">ملاحظات</span>
              <input value={eNotes} onChange={(e) => setENotes(e.target.value)} className="mt-1 w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-[var(--c-title)] text-base" /></label>
          </div>
          <div className="space-y-2">
            <div className="text-xs text-[var(--c-muted)]">الخدمات والمبالغ</div>
            {Object.keys(eAmts).map((k) => (
              <div key={k} className="grid grid-cols-[1fr_120px_auto] gap-2 items-center">
                <span className="text-sm text-[var(--c-title)] truncate">{services[Number(k)]}</span>
                <input inputMode="decimal" value={eAmts[Number(k)]} onChange={(e) => setEAmts((m) => ({ ...m, [Number(k)]: e.target.value }))}
                  className="min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-center text-[var(--c-title)] text-base" />
                <button type="button" aria-label="حذف الخدمة" onClick={() => setEAmts((m) => { const n = { ...m }; delete n[Number(k)]; return n; })} className="w-9 h-11 text-[var(--c-danger)]">
                  <Trash2 className="w-4 h-4 mx-auto" />
                </button>
              </div>
            ))}
            <select
              value={eAdd}
              onChange={(e) => { const i = e.target.value; if (i !== '') setEAmts((m) => ({ ...m, [Number(i)]: m[Number(i)] ?? '0' })); setEAdd(''); }}
              className="w-full min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)]"
            >
              <option value="">+ إضافة خدمة للإيصال…</option>
              {services.map((n, i) => (i in eAmts ? null : <option key={i} value={i}>{n}</option>))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={saveEditReceipt} className="min-h-[50px] rounded-2xl bg-[#1f7a6e] text-white text-sm font-bold">حفظ التعديل</button>
            <button
              type="button"
              onClick={() => { if (editRow) { onDeleteReceipt(session, editRow.rid); setEditRid(null); } }}
              className="min-h-[50px] rounded-2xl bg-[var(--c-danger-soft)] border border-[var(--c-danger)]/40 text-[var(--c-danger)] text-sm font-bold"
            >حذف الإيصال</button>
          </div>
        </div>
      </BottomSheet>

      {/* ملاحظة الدفتر */}
      <BottomSheet open={bkNoteKey !== null} title="ملاحظة الدفتر" onClose={() => setBkNoteKey(null)}>
        <div className="space-y-4">
          <div className="text-xs text-[var(--c-muted)] tabular-nums">{bkNoteKey ? `دفتر ${bkNoteKey.split('|')[1].replace('-', ' – ')}` : ''}</div>
          <input
            autoFocus
            value={bkNoteText}
            onChange={(e) => setBkNoteText(e.target.value)}
            placeholder="اكتب الملاحظة"
            className="w-full min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-[var(--c-title)] text-base"
          />
          <button
            type="button"
            onClick={() => { if (bkNoteKey) onUpdateBookletNote?.(bkNoteKey, bkNoteText); setBkNoteKey(null); onNotify('تم حفظ الملاحظة'); }}
            className="w-full min-h-[52px] rounded-2xl bg-[#1f7a6e] text-white text-sm font-bold"
          >
            حفظ الملاحظة
          </button>
        </div>
      </BottomSheet>

      {/* Journal Bottom Sheet */}
      <BottomSheet open={journalOpen} title={`${editJid ? 'تعديل يومية' : 'يومية جديدة'} — ${sessionLabel}`} onClose={() => setJournalOpen(false)}>
        <div className="space-y-4">
          <label className="block">
            <span className="text-xs text-[var(--c-muted)]">تاريخ اليومية</span>
            <input
              type="date"
              value={jDate}
              onChange={(e) => setJDate(e.target.value)}
              className="mt-1 w-full min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-[var(--c-title)] text-base"
            />
          </label>
          <div className="space-y-2">
            <div className="text-xs text-[var(--c-muted)]">الدفاتر (من بداية الدفتر إلى نهايته)</div>
            {jBooks.map((b, i) => (
              <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                <input
                  inputMode="numeric"
                  placeholder="بداية الدفتر"
                  value={b.start}
                  onChange={(e) => setJBooks((l) => l.map((x, k) => (k === i ? { ...x, start: e.target.value } : x)))}
                  className="min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-[var(--c-title)] text-base text-center"
                />
                <input
                  inputMode="numeric"
                  placeholder="نهاية الدفتر"
                  value={b.end}
                  onChange={(e) => setJBooks((l) => l.map((x, k) => (k === i ? { ...x, end: e.target.value } : x)))}
                  className="min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-[var(--c-title)] text-base text-center"
                />
                <button
                  type="button"
                  aria-label="حذف الدفتر"
                  disabled={jBooks.length === 1}
                  onClick={() => setJBooks((l) => l.filter((_, k) => k !== i))}
                  className="w-10 h-12 rounded-xl text-[var(--c-danger)] disabled:opacity-30"
                >
                  <Trash2 className="w-4 h-4 mx-auto" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() => setJBooks((l) => [...l, { start: '', end: '' }])}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-xs font-bold text-[var(--c-title)]"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة دفتر آخر</span>
            </button>
          </div>
          <label className="block">
            <span className="text-xs text-[var(--c-muted)]">ملاحظات</span>
            <input
              value={jNotes}
              onChange={(e) => setJNotes(e.target.value)}
              placeholder="اختيارى"
              className="mt-1 w-full min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-[var(--c-title)] text-base"
            />
          </label>
          <div className="rounded-xl bg-[var(--c-gold-soft)] border border-[var(--c-gold-solid)]/40 p-3 flex items-center justify-between">
            <span className="text-xs text-[var(--c-muted)]">إجمالى مبلغ الدفاتر</span>
            <span className="text-base font-extrabold text-[var(--c-gold)] tabular-nums">{fmtCurrency(jPreview)}</span>
          </div>
          <button
            type="button"
            onClick={saveJournal}
            className="w-full min-h-[52px] rounded-2xl bg-[#1f7a6e] text-white text-sm font-bold active:scale-[0.98] transition"
          >
            {editJid ? 'حفظ التعديل' : 'حفظ اليومية'}
          </button>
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
