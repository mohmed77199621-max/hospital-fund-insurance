import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  AppUser,
  MonthPeriod,
  PersonRow,
  PeopleDist,
  ReceiptRow,
  SessionKey,
  SheetKey,
  TreasuryRow,
} from './types';
import {
  DEFAULT_SERVICES,
  TREASURY_SEED,
  buildSeedMonths,
  createEmptyMonth,
} from './data/seed';
import { recomputeSupplyFromLogs } from './utils/calculations';
import { numOf, uid } from './utils/format';
import { useTheme } from './hooks/useTheme';
import {
  canAccessSheet,
  canSeeReceiptRow,
  firstAllowedSheet,
  getBookletForUser,
  hasPerm,
  visibleMonthsForUser,
} from './utils/permissions';
import {
  FS_DOCS,
  LOCAL_KEYS,
  clearCloudDataDocs,
  loadAllDataFromCloud,
  loadUsersFromCloud,
  saveMonthsTransaction,
  saveUsersToCloud,
  subscribeCloudSync,
  writeCloudJson,
} from './services/firebaseSync';
import { AuthScreen } from './components/AuthScreen';
import { AppShell } from './components/AppShell';
import { OfflineBanner } from './components/OfflineBanner';
import { BottomSheet } from './components/BottomSheet';
import { ReceiptEntryView } from './components/ReceiptEntryView';
import { RevenueView } from './components/RevenueView';
import { ExpenseView } from './components/ExpenseView';
import { BankSupplyView } from './components/BankSupplyView';
import { SupplyView } from './components/SupplyView';
import { PeopleDistributionView } from './components/PeopleDistributionView';
import { TreasuryView } from './components/TreasuryView';
import { ServicesManagerView } from './components/ServicesManagerView';
import { UsersManagerView } from './components/UsersManagerView';

const getUrlPreferredSheet = (): SheetKey | undefined => {
  try {
    const param = new URLSearchParams(window.location.search).get('sheet');
    const valid: SheetKey[] = [
      'receiptEntryMorning',
      'receiptEntryEvening',
      'xrevenue',
      'xexpense',
      'xbank',
      'supply',
      'people',
      'treasuryRevenues',
      'servicesManager',
      'usersManager',
    ];
    if (param && valid.includes(param as SheetKey)) return param as SheetKey;
  } catch {
    // ignore
  }
  return undefined;
};

export default function App() {
  const { theme, toggleTheme } = useTheme();

  // Auth & Cloud Boot
  const [authMode, setAuthMode] = useState<'loading' | 'setup' | 'login' | 'error' | 'ready'>('loading');
  const [users, setUsers] = useState<AppUser[]>([]);
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null);
  const [cloudConnected, setCloudConnected] = useState(false);

  // App Data
  const [months, setMonths] = useState<MonthPeriod[]>([]);
  const [services, setServices] = useState<string[]>([...DEFAULT_SERVICES]);
  const [servicePrices, setServicePrices] = useState<Record<string, number>>({});
  const [serviceMartyrPrices, setServiceMartyrPrices] = useState<Record<string, number>>({});
  const [hiddenServices, setHiddenServices] = useState<string[]>([]);
  const [treasuryRows, setTreasuryRows] = useState<TreasuryRow[]>([]);

  // Navigation & UI
  const [currentMonthId, setCurrentMonthId] = useState('');
  const [currentSheet, setCurrentSheet] = useState<SheetKey>('receiptEntryMorning');
  const [toast, setToast] = useState<{ msg: string; err: boolean } | null>(null);

  // Modals (no window.alert/prompt/confirm)
  const [addMonthOpen, setAddMonthOpen] = useState(false);
  const [newMonthLabel, setNewMonthLabel] = useState('');
  const [deleteMonthTarget, setDeleteMonthTarget] = useState<string | null>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Refs for debounced cloud save & race-free listeners
  const deletedRidsRef = useRef<Set<string>>(new Set());
  const saveTimerRef = useRef<number | null>(null);
  const monthsRef = useRef<MonthPeriod[]>(months);
  monthsRef.current = months;
  const servicesRef = useRef<string[]>(services);
  servicesRef.current = services;
  const currentUserRef = useRef<AppUser | null>(currentUser);
  currentUserRef.current = currentUser;
  const usersRef = useRef<AppUser[]>(users);
  usersRef.current = users;

  const notify = useCallback((msg: string, isError = false) => {
    setToast({ msg, err: isError });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const startSession = useCallback(async (user: AppUser) => {
    try {
      localStorage.setItem(
        LOCAL_KEYS.session,
        JSON.stringify({ id: user.id, h: user.hash || '' })
      );
    } catch {
      // ignore
    }

    setCurrentUser(user);
    setAuthMode('loading');

    const data = await loadAllDataFromCloud();
    setMonths(data.months);
    setServices(data.services);
    setServicePrices(data.servicePrices);
    setServiceMartyrPrices(data.serviceMartyrPrices);
    setHiddenServices(data.hiddenServices);
    setTreasuryRows(data.treasuryRows);
    setCloudConnected(data.cloudConnected);

    const visible = visibleMonthsForUser(data.months, user);
    const defaultMonth = visible[visible.length - 1] || data.months[data.months.length - 1];
    if (defaultMonth) setCurrentMonthId(defaultMonth.id);

    const landed = firstAllowedSheet(user, getUrlPreferredSheet());
    if (landed) setCurrentSheet(landed);

    setAuthMode('ready');
  }, []);

  const bootAuth = useCallback(async () => {
    setAuthMode('loading');
    const { users: loadedUsers, cloudConnected: ok } = await loadUsersFromCloud();
    setCloudConnected(ok);
    setUsers(loadedUsers);

    if (!loadedUsers.length) {
      setAuthMode(ok ? 'setup' : 'error');
      return;
    }

    let savedSession: { id?: string; h?: string } | null = null;
    try {
      savedSession = JSON.parse(localStorage.getItem(LOCAL_KEYS.session) || 'null');
    } catch {
      savedSession = null;
    }

    const matched =
      savedSession &&
      loadedUsers.find(
        (u) =>
          u.id === savedSession?.id &&
          u.active !== false &&
          (u.hash || '') === (savedSession?.h || '')
      );

    if (matched) {
      await startSession(matched);
    } else {
      setAuthMode('login');
    }
  }, [startSession]);

  useEffect(() => {
    void bootAuth();
  }, [bootAuth]);

  const handleLogout = useCallback(() => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    try {
      localStorage.removeItem(LOCAL_KEYS.session);
    } catch {
      // ignore
    }
    setCurrentUser(null);
    setAuthMode('login');
  }, []);

  // Subscribe to real-time Firestore updates once logged in
  useEffect(() => {
    if (authMode !== 'ready' || !currentUser) return;

    const unsub = subscribeCloudSync({
      getServices: () => servicesRef.current,
      onCloudStatus: (connected) => setCloudConnected(connected),
      onMonths: (remoteMonths) => {
        setMonths((prev) => {
          if (JSON.stringify(prev) === JSON.stringify(remoteMonths)) return prev;
          return remoteMonths;
        });
      },
      onUsers: (remoteUsers) => {
        if (JSON.stringify(remoteUsers) === JSON.stringify(usersRef.current)) return;
        setUsers(remoteUsers);
        const me = currentUserRef.current;
        if (!me) return;
        const updatedMe = remoteUsers.find((u) => u.id === me.id);
        if (!updatedMe || updatedMe.active === false || updatedMe.hash !== me.hash) {
          notify('تم تعديل حسابك أو إيقافه — سجّل الدخول مرة أخرى', true);
          handleLogout();
          return;
        }
        setCurrentUser(updatedMe);
        setCurrentSheet((prevSheet) => {
          if (canAccessSheet(updatedMe, prevSheet)) return prevSheet;
          return firstAllowedSheet(updatedMe) || prevSheet;
        });
      },
      onServices: (arr) => setServices(arr),
      onServicePrices: (prices) => setServicePrices(prices),
      onServiceMartyrPrices: (prices) => setServiceMartyrPrices(prices),
      onHiddenServices: (hidden) => setHiddenServices(hidden),
      onTreasuryRows: (rows) => setTreasuryRows(rows),
    });

    return () => unsub();
  }, [authMode, currentUser?.id, handleLogout, notify]);

  const flushSaveMonths = useCallback(
    async (explicitMonths?: MonthPeriod[]) => {
      const user = currentUserRef.current;
      if (!user) return false;
      const targetMonths = explicitMonths ?? monthsRef.current;
      const res = await saveMonthsTransaction(
        targetMonths,
        user,
        deletedRidsRef.current,
        servicesRef.current
      );
      setCloudConnected(res.ok);
      return res.ok;
    },
    []
  );

  const scheduleAutoSaveMonths = useCallback(
    (nextMonths: MonthPeriod[]) => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        void flushSaveMonths(nextMonths);
      }, 800);
    },
    [flushSaveMonths]
  );

  // Ensure currentSheet & currentMonth stay valid for user permissions
  const visibleMonths = useMemo(
    () => visibleMonthsForUser(months, currentUser),
    [months, currentUser]
  );

  const currentMonth = useMemo<MonthPeriod | null>(() => {
    return (
      visibleMonths.find((m) => m.id === currentMonthId) ||
      visibleMonths[visibleMonths.length - 1] ||
      null
    );
  }, [visibleMonths, currentMonthId]);

  const updateCurrentMonth = useCallback(
    (updater: (m: MonthPeriod) => MonthPeriod) => {
      if (!currentMonth) return;
      setMonths((prev) => {
        const next = prev.map((m) => (m.id === currentMonth.id ? updater(m) : m));
        scheduleAutoSaveMonths(next);
        return next;
      });
    },
    [currentMonth, scheduleAutoSaveMonths]
  );

  // Month CRUD
  const handleConfirmAddMonth = () => {
    if (!hasPerm(currentUser, 'manage_months')) return;
    const label = newMonthLabel.trim();
    if (!label) {
      notify('أدخل اسم الشهر الجديد', true);
      return;
    }
    const created = createEmptyMonth(uid('m'), label);
    setMonths((prev) => {
      const next = [...prev, created];
      scheduleAutoSaveMonths(next);
      return next;
    });
    setCurrentMonthId(created.id);
    const landed = firstAllowedSheet(currentUser, 'xrevenue');
    if (landed) setCurrentSheet(landed);
    setNewMonthLabel('');
    setAddMonthOpen(false);
    notify(`تم إضافة شهر «${label}»`);
  };

  const handleConfirmDeleteMonth = () => {
    if (!deleteMonthTarget || !hasPerm(currentUser, 'manage_months')) return;
    setMonths((prev) => {
      const next = prev.filter((m) => m.id !== deleteMonthTarget);
      scheduleAutoSaveMonths(next);
      if (currentMonthId === deleteMonthTarget) {
        const nextVisible = visibleMonthsForUser(next, currentUser);
        setCurrentMonthId(nextVisible[nextVisible.length - 1]?.id || '');
      }
      return next;
    });
    setDeleteMonthTarget(null);
    notify('تم حذف الشهر');
  };

  // Receipt entry handlers (with per-user booklets)
  const handleAddReceipt = (
    session: SessionKey,
    row: ReceiptRow,
    nextReceiptNo: string,
    group: string
  ) => {
    if (!currentUser) return;
    updateCurrentMonth((m) => {
      const nextMorning = session === 'morning' ? [...m.receiptLogMorning, row] : m.receiptLogMorning;
      const nextEvening = session === 'evening' ? [...m.receiptLogEvening, row] : m.receiptLogEvening;

      const userBk = getBookletForUser(m, session, currentUser);
      const updatedBk = { ...userBk, current: nextReceiptNo };
      const nextBooklets = {
        ...(m.booklets || {}),
        [currentUser.id]: {
          ...(m.booklets?.[currentUser.id] || {}),
          [session]: updatedBk,
        },
      };

      const nextSharedBooklet =
        hasPerm(currentUser, 'see_all_entries') && hasPerm(currentUser, 'edit_data')
          ? { ...m.booklet, [session]: updatedBk }
          : m.booklet;

      const updated: MonthPeriod = {
        ...m,
        receiptLogMorning: nextMorning,
        receiptLogEvening: nextEvening,
        booklet: nextSharedBooklet,
        booklets: nextBooklets,
        lastGroup: group,
      };
      updated.supply = recomputeSupplyFromLogs(updated, services);
      return updated;
    });
  };

  const handleDeleteReceipt = (session: SessionKey, rid: string) => {
    deletedRidsRef.current.add(rid);
    updateCurrentMonth((m) => {
      const nextMorning =
        session === 'morning' ? m.receiptLogMorning.filter((r) => r.rid !== rid) : m.receiptLogMorning;
      const nextEvening =
        session === 'evening' ? m.receiptLogEvening.filter((r) => r.rid !== rid) : m.receiptLogEvening;
      const updated: MonthPeriod = {
        ...m,
        receiptLogMorning: nextMorning,
        receiptLogEvening: nextEvening,
      };
      updated.supply = recomputeSupplyFromLogs(updated, services);
      return updated;
    });
    notify('تم حذف الإيصال');
  };

  const handleUndoLastReceipt = (session: SessionKey) => {
    if (!currentMonth || !currentUser) return;
    const rawList =
      session === 'evening' ? currentMonth.receiptLogEvening : currentMonth.receiptLogMorning;
    const visibleList = rawList.filter((r) => canSeeReceiptRow(currentUser, r));
    if (!visibleList.length) return;
    const last = visibleList[visibleList.length - 1];
    deletedRidsRef.current.add(last.rid);

    updateCurrentMonth((m) => {
      const curList = session === 'evening' ? m.receiptLogEvening : m.receiptLogMorning;
      const nextList = curList.filter((r) => r.rid !== last.rid);
      const bk = getBookletForUser(m, session, currentUser);
      const nextCurrent =
        numOf(bk.current) === numOf(last.receiptNo) + 1 ? last.receiptNo : bk.current;
      const updatedBk = { ...bk, current: nextCurrent };

      const nextBooklets = {
        ...(m.booklets || {}),
        [currentUser.id]: {
          ...(m.booklets?.[currentUser.id] || {}),
          [session]: updatedBk,
        },
      };
      const nextSharedBooklet =
        hasPerm(currentUser, 'see_all_entries') && hasPerm(currentUser, 'edit_data')
          ? { ...m.booklet, [session]: updatedBk }
          : m.booklet;

      const updated: MonthPeriod = {
        ...m,
        receiptLogMorning: session === 'morning' ? nextList : m.receiptLogMorning,
        receiptLogEvening: session === 'evening' ? nextList : m.receiptLogEvening,
        booklet: nextSharedBooklet,
        booklets: nextBooklets,
      };
      updated.supply = recomputeSupplyFromLogs(updated, services);
      return updated;
    });
    notify(`تم التراجع عن الإيصال #${last.receiptNo}`);
  };

  const handleSaveBooklet = (session: SessionKey, start: string, end: string) => {
    if (!currentUser) return;
    const newBk = { start, end, current: start };
    updateCurrentMonth((m) => ({
      ...m,
      booklet:
        hasPerm(currentUser, 'see_all_entries') && hasPerm(currentUser, 'edit_data')
          ? { ...m.booklet, [session]: newBk }
          : m.booklet,
      booklets: {
        ...(m.booklets || {}),
        [currentUser.id]: {
          ...(m.booklets?.[currentUser.id] || {}),
          [session]: newBk,
        },
      },
    }));
  };

  // Revenue / Expense pair row updates
  const handleUpdatePair = (
    key:
      | 'xRevEco'
      | 'xRevIns'
      | 'xRevState'
      | 'xRevKidney'
      | 'xExpEcoExt'
      | 'xExpEcoInt'
      | 'xExpInsExt'
      | 'xExpInsInt'
      | 'xExpStateInt'
      | 'xExpKidney',
    idx: number,
    col: 0 | 1,
    val: string | number
  ) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => {
      const copy = m[key].map((r) => [...r] as [string, number]);
      if (copy[idx]) {
        if (col === 0) copy[idx][0] = String(val);
        else copy[idx][1] = Number(val) || 0;
      }
      return { ...m, [key]: copy };
    });
  };

  const handleAddPair = (
    key:
      | 'xRevEco'
      | 'xRevIns'
      | 'xRevState'
      | 'xRevKidney'
      | 'xExpEcoExt'
      | 'xExpEcoInt'
      | 'xExpInsExt'
      | 'xExpInsInt'
      | 'xExpStateInt'
      | 'xExpKidney'
  ) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => ({ ...m, [key]: [...m[key], ['', 0]] }));
  };

  const handleRemovePair = (
    key:
      | 'xRevEco'
      | 'xRevIns'
      | 'xRevState'
      | 'xRevKidney'
      | 'xExpEcoExt'
      | 'xExpEcoInt'
      | 'xExpInsExt'
      | 'xExpInsInt'
      | 'xExpStateInt'
      | 'xExpKidney',
    idx: number
  ) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => ({
      ...m,
      [key]: m[key].filter((_, i) => i !== idx),
    }));
  };

  // Supply handlers
  const handleUpdateSupply = (idx: number, col: 0 | 1 | 2 | 3 | 4, val: string | number) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => {
      const copy = m.supply.map((r) => [...r] as [string, number, number, number, number]);
      if (copy[idx]) {
        if (col === 0) copy[idx][0] = String(val);
        else copy[idx][col] = Number(val) || 0;
      }
      return { ...m, supply: copy };
    });
  };

  const handleAddSupply = () => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => ({ ...m, supply: [...m.supply, ['بند جديد', 0, 0, 0, 0]] }));
  };

  const handleRemoveSupply = (idx: number) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => ({ ...m, supply: m.supply.filter((_, i) => i !== idx) }));
  };

  // People distribution handlers
  const handleAddPerson = (person: PersonRow) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => ({
      ...m,
      peopleDist: { ...m.peopleDist, rows: [...m.peopleDist.rows, person] },
    }));
  };

  const handleUpdatePersonVal = (personIdx: number, colKey: string, val: number) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => {
      const rows = m.peopleDist.rows.map((r, i) =>
        i === personIdx ? { ...r, v: { ...r.v, [colKey]: val } } : r
      );
      return { ...m, peopleDist: { ...m.peopleDist, rows } };
    });
  };

  const handleDeletePerson = (personIdx: number) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => ({
      ...m,
      peopleDist: {
        ...m.peopleDist,
        rows: m.peopleDist.rows.filter((_, i) => i !== personIdx),
      },
    }));
    notify('تم حذف الموظف');
  };

  const handleUpdatePeopleDist = (fn: (pd: PeopleDist) => PeopleDist) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => ({ ...m, peopleDist: fn(m.peopleDist) }));
  };

  const handleUpdateOfficial = (idx: number, field: 'nid' | 'name' | 'amount', val: string | number) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    updateCurrentMonth((m) => {
      const officials = m.peopleDist.officials.map((o, i) =>
        i === idx ? { ...o, [field]: val } : o
      );
      return { ...m, peopleDist: { ...m.peopleDist, officials } };
    });
  };

  // Treasury handlers
  const handleSaveTreasuryRow = (row: TreasuryRow, editIdx: number | null) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    setTreasuryRows((prev) => {
      const next = [...prev];
      if (editIdx === null) next.unshift(row);
      else next[editIdx] = row;
      void writeCloudJson(FS_DOCS.treasuryRows, LOCAL_KEYS.treasuryRows, next);
      return next;
    });
  };

  const handleDeleteTreasuryRow = (idx: number) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    setTreasuryRows((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      void writeCloudJson(FS_DOCS.treasuryRows, LOCAL_KEYS.treasuryRows, next);
      return next;
    });
    notify('تم حذف إيصال الخزنة');
  };

  // Services handlers
  const handleAddService = (name: string, price: number, martyrPrice: number) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    setServices((prev) => {
      const next = [...prev, name];
      void writeCloudJson(FS_DOCS.services, LOCAL_KEYS.services, next);
      return next;
    });
    if (price > 0) {
      setServicePrices((prev) => {
        const next = { ...prev, [name]: price };
        void writeCloudJson(FS_DOCS.servicePrices, LOCAL_KEYS.servicePrices, next);
        return next;
      });
    }
    setServiceMartyrPrices((prev) => {
      const next = { ...prev, [name]: martyrPrice };
      void writeCloudJson(FS_DOCS.serviceMartyrPrices, LOCAL_KEYS.serviceMartyrPrices, next);
      return next;
    });
  };

  const handleSetServicePrice = (name: string, price: number) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    setServicePrices((prev) => {
      const next = { ...prev };
      if (price > 0) next[name] = price;
      else delete next[name];
      void writeCloudJson(FS_DOCS.servicePrices, LOCAL_KEYS.servicePrices, next);
      return next;
    });
  };

  const handleSetServiceMartyr = (name: string, price: number) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    setServiceMartyrPrices((prev) => {
      const next = { ...prev, [name]: price };
      void writeCloudJson(FS_DOCS.serviceMartyrPrices, LOCAL_KEYS.serviceMartyrPrices, next);
      return next;
    });
  };

  const handleToggleServiceHidden = (name: string) => {
    if (!hasPerm(currentUser, 'edit_data')) return;
    setHiddenServices((prev) => {
      const exists = prev.includes(name);
      const next = exists ? prev.filter((s) => s !== name) : [...prev, name];
      void writeCloudJson(FS_DOCS.hiddenServices, LOCAL_KEYS.hiddenServices, next);
      return next;
    });
  };

  // Users CRUD (persisted to Firestore users_v1)
  const handleSaveUsers = async (nextUsers: AppUser[]): Promise<boolean> => {
    if (!hasPerm(currentUser, 'manage_users')) return false;
    const ok = await saveUsersToCloud(nextUsers);
    if (ok) {
      setUsers(nextUsers);
      if (currentUser) {
        const me = nextUsers.find((u) => u.id === currentUser.id);
        if (me) setCurrentUser(me);
      }
    }
    return ok;
  };

  const handleSetupAdmin = async (admin: AppUser): Promise<boolean> => {
    const check = await loadUsersFromCloud();
    if (check.users.length > 0) {
      setUsers(check.users);
      setAuthMode('login');
      notify('يوجد حساب مدير بالفعل — سجّل الدخول', true);
      return false;
    }
    const nextUsers = [admin];
    const ok = await saveUsersToCloud(nextUsers);
    if (!ok) return false;
    setUsers(nextUsers);
    await startSession(admin);
    return true;
  };

  const handleResetAll = async () => {
    if (!hasPerm(currentUser, 'reset_all')) return;
    await clearCloudDataDocs();
    const seedMonths = buildSeedMonths();
    const defaultSvcs = [...DEFAULT_SERVICES];
    const defaultTreasury = TREASURY_SEED.map((r) => ({ ...r }));

    setMonths(seedMonths);
    setServices(defaultSvcs);
    setServicePrices({});
    setServiceMartyrPrices({});
    setHiddenServices([]);
    setTreasuryRows(defaultTreasury);

    await Promise.all([
      writeCloudJson(FS_DOCS.services, LOCAL_KEYS.services, defaultSvcs),
      writeCloudJson(FS_DOCS.treasuryRows, LOCAL_KEYS.treasuryRows, defaultTreasury),
      flushSaveMonths(seedMonths),
    ]);

    setCurrentMonthId(seedMonths[seedMonths.length - 1]?.id || '');
    const landed = firstAllowedSheet(currentUser);
    if (landed) setCurrentSheet(landed);
    setResetConfirmOpen(false);
    notify('تمت إعادة تحميل البيانات الأساسية');
  };

  const handleSaveNow = async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const ok = await flushSaveMonths();
    notify(
      ok ? 'تم الحفظ والمزامنة مع قاعدة البيانات بنجاح' : 'تم الحفظ محلياً — تعذر الوصول للسحابة',
      !ok
    );
  };

  // Auth Gate
  if (authMode !== 'ready' || !currentUser) {
    return (
      <>
        <OfflineBanner />
        <AuthScreen
          mode={authMode === 'ready' ? 'loading' : authMode}
          users={users}
          cloudConnected={cloudConnected}
          theme={theme}
          onToggleTheme={toggleTheme}
          onRetryBoot={() => void bootAuth()}
          onSetupAdmin={handleSetupAdmin}
          onLoginSuccess={(u) => void startSession(u)}
        />
      </>
    );
  }

  const activeSheet = canAccessSheet(currentUser, currentSheet)
    ? currentSheet
    : firstAllowedSheet(currentUser);
  const isReadOnly = !hasPerm(currentUser, 'edit_data');

  const renderContent = () => {
    if (!activeSheet) {
      return (
        <div className="rounded-3xl bg-[var(--c-panel)] border border-dashed border-[var(--c-border)] p-10 text-center space-y-2">
          <div className="text-sm font-bold text-[var(--c-title)]">
            لا توجد صفحات متاحة لحسابك حالياً
          </div>
          <div className="text-xs text-[var(--c-muted)]">
            تواصل مع المدير لمنحك صلاحيات الدخول للفترة الصباحية أو المسائية أو الصفحات الأخرى.
          </div>
        </div>
      );
    }

    if (activeSheet === 'treasuryRevenues') {
      return (
        <TreasuryView
          rows={treasuryRows}
          readOnly={isReadOnly}
          onSaveRow={handleSaveTreasuryRow}
          onDeleteRow={handleDeleteTreasuryRow}
          onNotify={notify}
        />
      );
    }

    if (activeSheet === 'servicesManager') {
      return (
        <ServicesManagerView
          services={services}
          servicePrices={servicePrices}
          serviceMartyrPrices={serviceMartyrPrices}
          hiddenServices={hiddenServices}
          readOnly={isReadOnly}
          onAddService={handleAddService}
          onSetPrice={handleSetServicePrice}
          onSetMartyrPrice={handleSetServiceMartyr}
          onToggleHidden={handleToggleServiceHidden}
          onNotify={notify}
        />
      );
    }

    if (activeSheet === 'usersManager') {
      return (
        <UsersManagerView
          users={users}
          currentUserId={currentUser.id}
          onSaveUsers={handleSaveUsers}
          onNotify={notify}
        />
      );
    }

    if (!currentMonth) {
      return (
        <div className="rounded-3xl bg-[var(--c-panel)] border border-dashed border-[var(--c-border)] p-10 text-center space-y-3">
          <div className="text-sm text-[var(--c-muted)]">لا توجد شهور متاحة حالياً</div>
          {hasPerm(currentUser, 'manage_months') && (
            <button
              type="button"
              onClick={() => setAddMonthOpen(true)}
              className="min-h-[44px] px-5 rounded-xl bg-[#1f7a6e] text-white text-sm font-bold"
            >
              إضافة شهر جديد
            </button>
          )}
        </div>
      );
    }

    switch (activeSheet) {
      case 'receiptEntryMorning':
        return (
          <ReceiptEntryView
            month={currentMonth}
            session="morning"
            services={services}
            servicePrices={servicePrices}
            serviceMartyrPrices={serviceMartyrPrices}
            hiddenServices={hiddenServices}
            currentUser={currentUser}
            onAddReceipt={handleAddReceipt}
            onDeleteReceipt={handleDeleteReceipt}
            onUndoLastReceipt={handleUndoLastReceipt}
            onSaveBooklet={handleSaveBooklet}
            onNotify={notify}
          />
        );
      case 'receiptEntryEvening':
        return (
          <ReceiptEntryView
            month={currentMonth}
            session="evening"
            services={services}
            servicePrices={servicePrices}
            serviceMartyrPrices={serviceMartyrPrices}
            hiddenServices={hiddenServices}
            currentUser={currentUser}
            onAddReceipt={handleAddReceipt}
            onDeleteReceipt={handleDeleteReceipt}
            onUndoLastReceipt={handleUndoLastReceipt}
            onSaveBooklet={handleSaveBooklet}
            onNotify={notify}
          />
        );
      case 'xrevenue':
        return (
          <RevenueView
            month={currentMonth}
            readOnly={isReadOnly}
            onUpdatePair={handleUpdatePair}
            onAddPair={handleAddPair}
            onRemovePair={handleRemovePair}
            onNotify={notify}
          />
        );
      case 'xexpense':
        return (
          <ExpenseView
            month={currentMonth}
            readOnly={isReadOnly}
            onUpdatePair={handleUpdatePair}
            onAddPair={handleAddPair}
            onRemovePair={handleRemovePair}
          />
        );
      case 'xbank':
        return <BankSupplyView month={currentMonth} treasuryRows={treasuryRows} />;
      case 'supply':
        return (
          <SupplyView
            month={currentMonth}
            readOnly={isReadOnly}
            onUpdateSupply={handleUpdateSupply}
            onAddSupply={handleAddSupply}
            onRemoveSupply={handleRemoveSupply}
          />
        );
      case 'people':
        return (
          <PeopleDistributionView
            month={currentMonth}
            allMonths={months}
            readOnly={isReadOnly}
            onAddPerson={handleAddPerson}
            onUpdatePersonVal={handleUpdatePersonVal}
            onDeletePerson={handleDeletePerson}
            onUpdateOfficial={handleUpdateOfficial}
            onUpdatePeopleDist={handleUpdatePeopleDist}
            onNotify={notify}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      <OfflineBanner />
      <AppShell
        months={months}
        currentMonth={currentMonth}
        currentSheet={activeSheet || currentSheet}
        currentUser={currentUser}
        theme={theme}
        cloudConnected={cloudConnected}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
        onSelectSheet={(monthId, sheet) => {
          if (!canAccessSheet(currentUser, sheet)) return;
          setCurrentMonthId(monthId);
          setCurrentSheet(sheet);
          window.scrollTo({ top: 0 });
        }}
        onSelectGlobal={(sheet) => {
          if (!canAccessSheet(currentUser, sheet)) return;
          setCurrentSheet(sheet);
          window.scrollTo({ top: 0 });
        }}
        onAddMonth={() => setAddMonthOpen(true)}
        onDeleteMonth={(id) => setDeleteMonthTarget(id)}
        onSaveNow={() => void handleSaveNow()}
        onResetAll={() => setResetConfirmOpen(true)}
      >
        {renderContent()}
      </AppShell>

      {/* Add Month BottomSheet */}
      <BottomSheet
        open={addMonthOpen}
        title="إضافة شهر جديد"
        onClose={() => setAddMonthOpen(false)}
      >
        <div className="space-y-4">
          <label className="block">
            <span className="block text-xs text-[var(--c-muted)] mb-1.5">
              اسم الشهر (مثال: يونيو 2026)
            </span>
            <input
              type="text"
              autoFocus
              value={newMonthLabel}
              onChange={(e) => setNewMonthLabel(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmAddMonth();
              }}
              placeholder="يونيو 2026"
              className="w-full min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-4 text-sm font-bold text-[var(--c-title)]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleConfirmAddMonth}
              className="min-h-[48px] rounded-xl bg-[#1f7a6e] text-white text-sm font-bold"
            >
              إنشاء الشهر
            </button>
            <button
              type="button"
              onClick={() => setAddMonthOpen(false)}
              className="min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-text)] text-sm font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Delete Month Confirmation */}
      <BottomSheet
        open={deleteMonthTarget !== null}
        title="حذف الشهر"
        onClose={() => setDeleteMonthTarget(null)}
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--c-text)]">
            هل أنت متأكد من حذف هذا الشهر وكل الإيصالات والبيانات المرتبطة به؟
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleConfirmDeleteMonth}
              className="min-h-[48px] rounded-xl bg-[#c63a2e] text-white text-sm font-bold"
            >
              حذف نهائى
            </button>
            <button
              type="button"
              onClick={() => setDeleteMonthTarget(null)}
              className="min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-text)] text-sm font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Reset All Data Confirmation */}
      <BottomSheet
        open={resetConfirmOpen}
        title="إعادة ضبط البيانات"
        onClose={() => setResetConfirmOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--c-text)] leading-relaxed">
            سيتم استرجاع البيانات الأساسية الافتراضية وحذف أى إيصالات أو تعديلات إضافية من السحابة والجهاز.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void handleResetAll()}
              className="min-h-[48px] rounded-xl bg-[#c63a2e] text-white text-sm font-bold"
            >
              إعادة الضبط
            </button>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(false)}
              className="min-h-[48px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-text)] text-sm font-bold"
            >
              إلغاء
            </button>
          </div>
        </div>
      </BottomSheet>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className={`no-print fixed left-1/2 -translate-x-1/2 bottom-20 lg:bottom-6 z-50 rounded-2xl px-5 py-3 text-xs font-bold shadow-2xl whitespace-nowrap transition ${
            toast.err ? 'bg-[#b3261e] text-white' : 'bg-[#1f7a6e] text-white'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </>
  );
}
