import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  runTransaction,
  serverTimestamp,
  setDoc,
  deleteDoc,
  type Firestore,
} from 'firebase/firestore';
import type {
  AppUser,
  MonthPeriod,
  PeopleDist,
  ReceiptRow,
  TreasuryRow,
} from '../types';
import {
  DEFAULT_SERVICES,
  PEOPLE_OFFICIALS_DEFAULT,
  TREASURY_SEED,
  X_EXP_ECO_EXT,
  X_EXP_INS_EXT,
  X_EXP_INT,
  X_REV_ECO,
  buildSeedMonths,
  createEmptyMonth,
} from '../data/seed';
import { recomputeSupplyFromLogs } from '../utils/calculations';
import { hasPerm } from '../utils/permissions';

const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAsdjDBoknH3CJOD6G1-1Fxo5_NfyRKRro',
  authDomain: 'hospital-fund-insurance.firebaseapp.com',
  projectId: 'hospital-fund-insurance',
  storageBucket: 'hospital-fund-insurance.firebasestorage.app',
  messagingSenderId: '113491478965',
  appId: '1:113491478965:web:7e7a4310f9e4fd12bcf1fc',
  measurementId: 'G-3TSFR7EVNX',
};

export const FS_COLLECTION = 'sohag_fund';

export const FS_DOCS = {
  months: 'months_v3',
  servicePrices: 'service_prices',
  services: 'services_list',
  serviceMartyrPrices: 'service_martyr_prices',
  hiddenServices: 'hidden_services',
  treasuryRows: 'treasury_rows',
  users: 'users_v1',
} as const;

export const LOCAL_KEYS = {
  months: 'sohag_fund_months_v3',
  users: 'sohag_fund_users_v1',
  session: 'sohag_session_v1',
  services: 'sohag_fund_services_v1',
  servicePrices: 'sohag_fund_service_prices_v1',
  serviceMartyrPrices: 'sohag_fund_service_martyr_v1',
  hiddenServices: 'sohag_fund_hidden_services_v1',
  treasuryRows: 'sohag_fund_treasury_v1',
} as const;

let dbInstance: Firestore | null = null;

export function getDb(): Firestore | null {
  if (dbInstance) return dbInstance;
  try {
    const app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);
    dbInstance = getFirestore(app);
    return dbInstance;
  } catch (err) {
    console.warn('Firebase init error:', err);
    return null;
  }
}

function defaultPeopleDist(): PeopleDist {
  return {
    officials: PEOPLE_OFFICIALS_DEFAULT.map((role) => ({
      role,
      nid: '',
      name: '',
      amount: 0,
    })),
    clinicDepts: [],
    rows: [],
    pool: {},
    groupPool: {},
  };
}

function defaultDeptDist() {
  return {
    lab: { income: 0, supplies: 0, maintenance: 0 },
    radiology: { income: 0, supplies: 0, maintenance: 0 },
    surgery: { income: 0 },
    icu: { income: 0, drugs: 0, supplies: 0 },
    clinicsMorning: { income: 0 },
    clinicsEvening: { income: 0 },
    ultrasound: { income: 0, supplies: 0 },
    clinicsBooks: { expense: 0 },
  };
}

const SEED_IDS = new Set(['dec2025', 'jan2026', 'feb2026', 'mar2026']);

function migrateLogRows(
  rows: unknown,
  monthId: string,
  sessionCode: 'm' | 'e',
  wasNotesAtIdx4: boolean,
  dailyDict: Record<string, number>
): ReceiptRow[] {
  if (!Array.isArray(rows)) return [];
  const converted: ReceiptRow[] = rows.map((raw, i) => {
    if (Array.isArray(raw)) {
      const svcStart = wasNotesAtIdx4 ? 5 : 4;
      const notes = wasNotesAtIdx4 ? String(raw[4] || '') : '';
      const svc = raw.slice(svcStart).map((v) => Number(v) || 0);
      return {
        rid: `L${monthId}${sessionCode}${i}`,
        by: '',
        byName: '',
        date: String(raw[0] || ''),
        receiptNo: String(raw[1] || ''),
        group: String(raw[2] || ''),
        booklet: String(raw[3] || ''),
        svc,
        daily: '',
        notes,
      };
    }
    const obj = (raw || {}) as Partial<ReceiptRow>;
    return {
      rid: obj.rid || `L${monthId}${sessionCode}${i}`,
      by: obj.by || '',
      byName: obj.byName || '',
      date: obj.date || '',
      receiptNo: obj.receiptNo || '',
      group: obj.group || '',
      booklet: obj.booklet || '',
      svc: Array.isArray(obj.svc) ? obj.svc.map((n) => Number(n) || 0) : [],
      daily: obj.daily ?? '',
      notes: obj.notes || '',
      ...(obj.void ? { void: true } : {}),
    };
  });

  for (let i = 0; i < converted.length; i++) {
    const cur = converted[i];
    const isLastOfDay = i === converted.length - 1 || converted[i + 1].date !== cur.date;
    if (isLastOfDay && dailyDict[cur.date] !== undefined) {
      cur.daily = dailyDict[cur.date];
    }
  }
  return converted;
}

/** يضيف بند «مخزن المستلزمات» قبل «المطبوعات» فى منصرف الاقتصادى للشهور المفتوحة. */
function withSuppliesStore(rows: Array<[string, number]>, isLocked: boolean): Array<[string, number]> {
  if (isLocked) return rows;
  const norm = (x: unknown) => String(x ?? '').replace(/\s+/g, ' ').trim();
  if (rows.some((r) => norm(r[0]) === 'مخزن المستلزمات' || norm(r[0]) === 'مخزن مستلزمات')) return rows;
  const i = rows.findIndex((r) => norm(r[0]) === 'المطبوعات');
  if (i < 0) return rows;
  const next = rows.slice();
  next.splice(i, 0, ['مخزن المستلزمات', 0]);
  return next;
}

export function normalizeMonths(raw: unknown, services: string[]): MonthPeriod[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, idx) => {
    const m = (item || {}) as Partial<MonthPeriod> & {
      rowsAreObjects?: boolean;
      notesMigrated?: boolean;
    };
    const id = m.id || `m_${idx}`;
    const base = createEmptyMonth(id, m.label || `شهر ${idx + 1}`);
    const dd = defaultDeptDist();
    const pd = defaultPeopleDist();

    const morningLog = migrateLogRows(
      m.receiptLogMorning,
      id,
      'm',
      Boolean(m.notesMigrated),
      m.dailyTotalsMorning || {}
    );
    const eveningLog = migrateLogRows(
      m.receiptLogEvening,
      id,
      'e',
      Boolean(m.notesMigrated),
      m.dailyTotalsEvening || {}
    );

    const supply =
      Array.isArray(m.supply) && m.supply.length
        ? m.supply
        : services.map((s) => [s, 0, 0, 0, 0] as [string, number, number, number, number]);

    return {
      ...base,
      ...m,
      id,
      label: m.label || base.label,
      locked: SEED_IDS.has(id) ? true : Boolean(m.locked),
      income: Array.isArray(m.income) ? m.income : base.income,
      expense: Array.isArray(m.expense) ? m.expense : base.expense,
      distRows: Array.isArray(m.distRows) ? m.distRows : base.distRows,
      supply,
      daftar: Array.isArray(m.daftar) ? m.daftar : base.daftar,
      deptExpense: Array.isArray(m.deptExpense) ? m.deptExpense : base.deptExpense,
      xExpEcoExt: withSuppliesStore(
        Array.isArray(m.xExpEcoExt) && m.xExpEcoExt.length
          ? m.xExpEcoExt
          : X_EXP_ECO_EXT.map((n) => [n, 0]),
        Boolean(m.locked) || SEED_IDS.has(id)
      ),
      xExpEcoInt:
        Array.isArray(m.xExpEcoInt) && m.xExpEcoInt.length
          ? m.xExpEcoInt
          : X_EXP_INT.map((n) => [n, 0]),
      xExpInsExt:
        Array.isArray(m.xExpInsExt) && m.xExpInsExt.length
          ? m.xExpInsExt
          : X_EXP_INS_EXT.map((n) => [n, 0]),
      xExpInsInt:
        Array.isArray(m.xExpInsInt) && m.xExpInsInt.length
          ? m.xExpInsInt
          : X_EXP_INT.map((n) => [n, 0]),
      xExpStateInt:
        Array.isArray(m.xExpStateInt) && m.xExpStateInt.length
          ? m.xExpStateInt
          : X_EXP_INT.map((n) => [n, 0]),
      xExpKidney:
        Array.isArray(m.xExpKidney) && m.xExpKidney.length
          ? m.xExpKidney
          : X_EXP_INT.map((n) => [n, 0]),
      xRevEco:
        Array.isArray(m.xRevEco) && m.xRevEco.length
          ? m.xRevEco
          : X_REV_ECO.map((n) => [n, 0]),
      xRevIns: Array.isArray(m.xRevIns) ? m.xRevIns : base.xRevIns,
      xRevState: Array.isArray(m.xRevState) ? m.xRevState : base.xRevState,
      xRevKidney: Array.isArray(m.xRevKidney) ? m.xRevKidney : base.xRevKidney,
      receiptLogMorning: morningLog,
      receiptLogEvening: eveningLog,
      booklet: {
        morning: m.booklet?.morning || { start: null, end: null, current: null },
        evening: m.booklet?.evening || { start: null, end: null, current: null },
      },
      booklets: m.booklets && typeof m.booklets === 'object' ? m.booklets : {},
      lastGroup: m.lastGroup || '',
      deptDist: { ...dd, ...(m.deptDist || {}) },
      peopleDist: {
        ...pd,
        ...(m.peopleDist || {}),
        officials:
          m.peopleDist && Array.isArray(m.peopleDist.officials) && m.peopleDist.officials.length
            ? m.peopleDist.officials
            : pd.officials,
        clinicDepts:
          m.peopleDist && Array.isArray(m.peopleDist.clinicDepts)
            ? m.peopleDist.clinicDepts
            : [],
        rows: m.peopleDist && Array.isArray(m.peopleDist.rows) ? m.peopleDist.rows : [],
        pool: m.peopleDist?.pool || {},
        groupPool: m.peopleDist?.groupPool || {},
      },
    };
  });
}

export function mergeMonths(
  local: MonthPeriod[],
  remote: MonthPeriod[],
  restricted: boolean,
  currentUserId: string,
  deletedRids: Set<string>,
  services: string[]
): MonthPeriod[] {
  if (restricted) {
    // Data entry / restricted user: preserve remote months, only update own entries and booklets
    return remote.map((rm) => {
      const lm = local.find((x) => x.id === rm.id);
      if (!lm || rm.locked) return rm;
      let changed = false;
      const copy: MonthPeriod = {
        ...rm,
        booklets: { ...(rm.booklets || {}) },
      };

      (['receiptLogMorning', 'receiptLogEvening'] as const).forEach((k) => {
        const L = (lm[k] || []).filter((r) => r.by === currentUserId);
        const R = (rm[k] || []).filter((r) => r.by === currentUserId);
        if (JSON.stringify(L) !== JSON.stringify(R)) {
          changed = true;
          copy[k] = (rm[k] || []).filter((r) => r.by !== currentUserId).concat(L);
        }
      });

      if (lm.booklets && lm.booklets[currentUserId]) {
        copy.booklets![currentUserId] = lm.booklets[currentUserId];
      }

      if (changed) {
        copy.supply = recomputeSupplyFromLogs(copy, services);
      }
      return copy;
    });
  }

  return local.map((m) => {
    const rm = remote.find((x) => x.id === m.id);
    if (!rm) return m;
    let added = false;
    const copy: MonthPeriod = { ...m };
    (['receiptLogMorning', 'receiptLogEvening'] as const).forEach((k) => {
      const ids = new Set((m[k] || []).map((r) => r.rid));
      const extra = (rm[k] || []).filter((r) => !ids.has(r.rid) && !deletedRids.has(r.rid));
      if (extra.length) {
        copy[k] = [...(m[k] || []), ...extra];
        added = true;
      }
    });
    const mergedBooklets = { ...(m.booklets || {}), ...(rm.booklets || {}) };
    if (m.booklets && m.booklets[currentUserId]) {
      mergedBooklets[currentUserId] = m.booklets[currentUserId];
    }
    copy.booklets = mergedBooklets;
    if (added && !copy.locked) {
      copy.supply = recomputeSupplyFromLogs(copy, services);
    }
    return copy;
  });
}

async function readCloudJson<T>(docId: string): Promise<{ exists: boolean; data: T | null; error: boolean }> {
  const db = getDb();
  if (!db) return { exists: false, data: null, error: true };
  try {
    const snap = await getDoc(doc(db, FS_COLLECTION, docId));
    if (!snap.exists()) return { exists: false, data: null, error: false };
    const raw = snap.data()?.json;
    if (!raw) return { exists: false, data: null, error: false };
    return { exists: true, data: JSON.parse(raw) as T, error: false };
  } catch (err) {
    console.warn(`Firestore getDoc(${docId}) failed:`, err);
    return { exists: false, data: null, error: true };
  }
}

export async function writeCloudJson(
  docId: string,
  localKey: string | null,
  value: unknown
): Promise<boolean> {
  const json = JSON.stringify(value);
  let localOk = false;
  if (localKey) {
    try {
      localStorage.setItem(localKey, json);
      localOk = true;
    } catch {
      // ignore storage quota errors
    }
  }
  const db = getDb();
  if (!db) return localOk;
  try {
    await setDoc(doc(db, FS_COLLECTION, docId), {
      json,
      updatedAt: serverTimestamp(),
    });
    return true;
  } catch (err) {
    console.warn(`Firestore setDoc(${docId}) failed:`, err);
    return false;
  }
}

export async function loadUsersFromCloud(): Promise<{
  users: AppUser[];
  cloudConnected: boolean;
}> {
  const res = await readCloudJson<AppUser[]>(FS_DOCS.users);
  if (!res.error) {
    if (res.exists && Array.isArray(res.data)) {
      try {
        localStorage.setItem(LOCAL_KEYS.users, JSON.stringify(res.data));
      } catch {
        // ignore
      }
      return { users: res.data, cloudConnected: true };
    }
    return { users: [], cloudConnected: true };
  }

  try {
    const cached = localStorage.getItem(LOCAL_KEYS.users);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (Array.isArray(parsed)) return { users: parsed, cloudConnected: false };
    }
  } catch {
    // ignore
  }
  return { users: [], cloudConnected: false };
}

export async function saveUsersToCloud(users: AppUser[]): Promise<boolean> {
  return writeCloudJson(FS_DOCS.users, LOCAL_KEYS.users, users);
}

export async function loadAllDataFromCloud(): Promise<{
  months: MonthPeriod[];
  services: string[];
  servicePrices: Record<string, number>;
  serviceMartyrPrices: Record<string, number>;
  hiddenServices: string[];
  treasuryRows: TreasuryRow[];
  cloudConnected: boolean;
}> {
  const [svcRes, priceRes, martyrRes, hiddenRes, treasuryRes, monthsRes] = await Promise.all([
    readCloudJson<string[]>(FS_DOCS.services),
    readCloudJson<Record<string, number>>(FS_DOCS.servicePrices),
    readCloudJson<Record<string, number>>(FS_DOCS.serviceMartyrPrices),
    readCloudJson<string[]>(FS_DOCS.hiddenServices),
    readCloudJson<TreasuryRow[]>(FS_DOCS.treasuryRows),
    readCloudJson<unknown[]>(FS_DOCS.months),
  ]);

  const cloudConnected = !monthsRes.error && !svcRes.error;

  const readLocal = <T,>(k: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(k);
      if (raw) return JSON.parse(raw) as T;
    } catch {
      // ignore
    }
    return fallback;
  };

  let services =
    svcRes.exists && Array.isArray(svcRes.data) && svcRes.data.length
      ? svcRes.data
      : readLocal<string[]>(LOCAL_KEYS.services, [...DEFAULT_SERVICES]);

  if (!svcRes.exists && cloudConnected) {
    await writeCloudJson(FS_DOCS.services, LOCAL_KEYS.services, services);
  }

  const servicePrices =
    priceRes.exists && priceRes.data
      ? priceRes.data
      : readLocal<Record<string, number>>(LOCAL_KEYS.servicePrices, {});

  const serviceMartyrPrices =
    martyrRes.exists && martyrRes.data
      ? martyrRes.data
      : readLocal<Record<string, number>>(LOCAL_KEYS.serviceMartyrPrices, {});

  const hiddenServices =
    hiddenRes.exists && Array.isArray(hiddenRes.data)
      ? hiddenRes.data
      : readLocal<string[]>(LOCAL_KEYS.hiddenServices, []);

  let treasuryRows =
    treasuryRes.exists && Array.isArray(treasuryRes.data)
      ? treasuryRes.data
      : readLocal<TreasuryRow[]>(LOCAL_KEYS.treasuryRows, TREASURY_SEED.map((r) => ({ ...r })));

  if (!treasuryRes.exists && cloudConnected) {
    await writeCloudJson(FS_DOCS.treasuryRows, LOCAL_KEYS.treasuryRows, treasuryRows);
  }

  let months: MonthPeriod[] = [];
  if (monthsRes.exists && Array.isArray(monthsRes.data)) {
    months = normalizeMonths(monthsRes.data, services);
  } else {
    const localMonths = readLocal<unknown[] | null>(LOCAL_KEYS.months, null);
    months =
      localMonths && Array.isArray(localMonths) && localMonths.length
        ? normalizeMonths(localMonths, services)
        : buildSeedMonths();
  }

  try {
    localStorage.setItem(LOCAL_KEYS.services, JSON.stringify(services));
    localStorage.setItem(LOCAL_KEYS.servicePrices, JSON.stringify(servicePrices));
    localStorage.setItem(LOCAL_KEYS.serviceMartyrPrices, JSON.stringify(serviceMartyrPrices));
    localStorage.setItem(LOCAL_KEYS.hiddenServices, JSON.stringify(hiddenServices));
    localStorage.setItem(LOCAL_KEYS.treasuryRows, JSON.stringify(treasuryRows));
    localStorage.setItem(LOCAL_KEYS.months, JSON.stringify(months));
  } catch {
    // ignore
  }

  return {
    months,
    services,
    servicePrices,
    serviceMartyrPrices,
    hiddenServices,
    treasuryRows,
    cloudConnected,
  };
}

export async function saveMonthsTransaction(
  localMonths: MonthPeriod[],
  currentUser: AppUser,
  deletedRids: Set<string>,
  services: string[]
): Promise<{ ok: boolean; mergedMonths?: MonthPeriod[] }> {
  const db = getDb();
  const restricted = !hasPerm(currentUser, 'edit_data');

  if (!restricted) {
    try {
      localStorage.setItem(LOCAL_KEYS.months, JSON.stringify(localMonths));
    } catch {
      // ignore
    }
  }

  if (!db) {
    return { ok: !restricted };
  }

  try {
    const ref = doc(db, FS_COLLECTION, FS_DOCS.months);
    let finalMerged: MonthPeriod[] = localMonths;
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      let remote: MonthPeriod[] = [];
      if (snap.exists()) {
        const raw = snap.data()?.json;
        if (raw) {
          try {
            remote = normalizeMonths(JSON.parse(raw), services);
          } catch {
            remote = [];
          }
        }
      }
      if (restricted && !snap.exists()) {
        throw new Error('no-base');
      }
      finalMerged = remote.length
        ? mergeMonths(localMonths, remote, restricted, currentUser.id, deletedRids, services)
        : localMonths;
      tx.set(ref, {
        json: JSON.stringify(finalMerged),
        updatedAt: serverTimestamp(),
      });
    });

    if (!restricted) {
      try {
        localStorage.setItem(LOCAL_KEYS.months, JSON.stringify(finalMerged));
      } catch {
        // ignore
      }
    }
    return { ok: true, mergedMonths: finalMerged };
  } catch (err) {
    console.warn('Firestore saveMonthsTransaction failed:', err);
    return { ok: false };
  }
}

export async function clearCloudDataDocs(): Promise<void> {
  const db = getDb();
  if (db) {
    const docsToClear = [
      FS_DOCS.months,
      FS_DOCS.services,
      FS_DOCS.servicePrices,
      FS_DOCS.serviceMartyrPrices,
      FS_DOCS.hiddenServices,
      FS_DOCS.treasuryRows,
    ];
    await Promise.allSettled(docsToClear.map((id) => deleteDoc(doc(db, FS_COLLECTION, id))));
  }
  Object.values(LOCAL_KEYS).forEach((k) => {
    if (k !== LOCAL_KEYS.users && k !== LOCAL_KEYS.session) {
      try {
        localStorage.removeItem(k);
      } catch {
        // ignore
      }
    }
  });
}

export interface CloudListeners {
  onMonths: (months: MonthPeriod[]) => void;
  onUsers: (users: AppUser[]) => void;
  onServices: (services: string[]) => void;
  onServicePrices: (prices: Record<string, number>) => void;
  onServiceMartyrPrices: (prices: Record<string, number>) => void;
  onHiddenServices: (hidden: string[]) => void;
  onTreasuryRows: (rows: TreasuryRow[]) => void;
  onCloudStatus: (connected: boolean) => void;
  getServices: () => string[];
}

export function subscribeCloudSync(listeners: CloudListeners): () => void {
  const db = getDb();
  if (!db) {
    listeners.onCloudStatus(false);
    return () => {};
  }

  const unsubs: Array<() => void> = [];

  unsubs.push(
    onSnapshot(
      doc(db, FS_COLLECTION, FS_DOCS.months),
      (snap) => {
        listeners.onCloudStatus(true);
        if (!snap.exists()) return;
        const raw = snap.data()?.json;
        if (!raw) return;
        const active = document.activeElement;
        if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) {
          return;
        }
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            listeners.onMonths(normalizeMonths(parsed, listeners.getServices()));
          }
        } catch {
          // ignore invalid JSON
        }
      },
      () => {
        listeners.onCloudStatus(false);
      }
    )
  );

  unsubs.push(
    onSnapshot(doc(db, FS_COLLECTION, FS_DOCS.users), (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data()?.json;
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) listeners.onUsers(parsed);
      } catch {
        // ignore
      }
    })
  );

  unsubs.push(
    onSnapshot(doc(db, FS_COLLECTION, FS_DOCS.services), (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data()?.json;
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) listeners.onServices(parsed);
      } catch {
        // ignore
      }
    })
  );

  unsubs.push(
    onSnapshot(doc(db, FS_COLLECTION, FS_DOCS.servicePrices), (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data()?.json;
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') listeners.onServicePrices(parsed);
      } catch {
        // ignore
      }
    })
  );

  unsubs.push(
    onSnapshot(doc(db, FS_COLLECTION, FS_DOCS.serviceMartyrPrices), (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data()?.json;
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') listeners.onServiceMartyrPrices(parsed);
      } catch {
        // ignore
      }
    })
  );

  unsubs.push(
    onSnapshot(doc(db, FS_COLLECTION, FS_DOCS.hiddenServices), (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data()?.json;
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) listeners.onHiddenServices(parsed);
      } catch {
        // ignore
      }
    })
  );

  unsubs.push(
    onSnapshot(doc(db, FS_COLLECTION, FS_DOCS.treasuryRows), (snap) => {
      if (!snap.exists()) return;
      const raw = snap.data()?.json;
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) listeners.onTreasuryRows(parsed);
      } catch {
        // ignore
      }
    })
  );

  return () => {
    unsubs.forEach((u) => u());
  };
}

/* ---------------- حفظ التعديلات غير المرفوعة على الجهاز (للعمل بدون إنترنت) ---------------- */
export const PENDING_KEY = 'sohag_fund_pending_months_v1';

export interface PendingMonths {
  uid: string;
  ts: number;
  months: MonthPeriod[];
}

export function readPending(uid?: string): PendingMonths | null {
  try {
    const raw = localStorage.getItem(PENDING_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as PendingMonths;
    if (!p || !Array.isArray(p.months)) return null;
    if (uid && p.uid !== uid) return null;
    return p;
  } catch {
    return null;
  }
}

/** يكتب فورًا (بدون تأخير) كل بيانات الشهور على الجهاز، ويرجع رقم النسخة. */
export function writePending(uid: string, months: MonthPeriod[]): number {
  const ts = Date.now();
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify({ uid, ts, months }));
  } catch {
    // مساحة التخزين ممتلئة
  }
  return ts;
}

export function clearPending(ifTs?: number) {
  try {
    if (ifTs !== undefined) {
      const p = readPending();
      if (p && p.ts !== ifTs) return; // حدث تعديل أحدث أثناء الرفع
    }
    localStorage.removeItem(PENDING_KEY);
  } catch {
    // ignore
  }
}

/** يدمج التعديلات المحفوظة على الجهاز مع آخر نسخة من السحابة دون فقد أى إدخال. */
export function applyPending(
  loaded: MonthPeriod[],
  p: PendingMonths,
  user: AppUser,
  services: string[]
): MonthPeriod[] {
  const restricted = !hasPerm(user, 'edit_data');
  const local = normalizeMonths(p.months, services);
  const merged = mergeMonths(local, loaded, restricted, user.id, new Set(), services);
  if (restricted) return merged;
  const ids = new Set(local.map((m) => m.id));
  return [...merged, ...loaded.filter((m) => !ids.has(m.id))];
}
