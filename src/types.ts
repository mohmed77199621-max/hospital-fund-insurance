export type SheetKey =
  | 'receiptEntryMorning'
  | 'receiptEntryEvening'
  | 'xrevenue'
  | 'xexpense'
  | 'xbank'
  | 'supply'
  | 'people'
  | 'treasuryRevenues'
  | 'servicesManager'
  | 'usersManager';

export type SessionKey = 'morning' | 'evening';

export type PairRow = [string, number];
export type SupplyRow = [string, number, number, number, number]; // [name, mSupply, eSupply, mReceipts, eReceipts]
export type DaftarRow = [string, number, number];

export interface Booklet {
  start: string | null;
  end: string | null;
  current: string | null;
}

export interface JournalBooklet {
  start: string;
  end: string;
}

/** يومية: تاريخ + دفتر أو أكثر (من بداية الدفتر لنهايته) — مبلغها يُحسب من الإيصالات. */
export interface Journal {
  id: string;
  session: SessionKey;
  date: string;
  booklets: JournalBooklet[];
  notes?: string;
}

export interface ReceiptRow {
  rid: string;
  by: string;
  byName: string;
  date: string;
  receiptNo: string;
  group: string;
  booklet: string;
  svc: number[];
  daily: number | string;
  notes: string;
  void?: boolean;
}

export interface OfficialRow {
  role: string;
  nid: string;
  name: string;
  amount: number;
  custom?: boolean;
}

export interface ClinicDeptRow {
  dept: string;
  days: Record<string, string>;
}

export interface PersonRow {
  nid: string;
  name: string;
  spec: string;
  dept: string;
  v: Record<string, number>;
}

export interface PeopleDist {
  officials: OfficialRow[];
  clinicDepts: ClinicDeptRow[];
  rows: PersonRow[];
  pool: Record<string, number>;
  groupPool: Record<string, number>;
}

export interface DeptDist {
  lab: { income: number; supplies: number; maintenance: number };
  radiology: { income: number; supplies: number; maintenance: number };
  surgery: { income: number };
  icu: { income: number; drugs: number; supplies: number };
  clinicsMorning: { income: number };
  clinicsEvening: { income: number };
  ultrasound: { income: number; supplies: number };
  clinicsBooks: { expense: number };
}

export interface MonthPeriod {
  id: string;
  label: string;
  locked: boolean;
  income: PairRow[];
  expense: PairRow[];
  deduct15: boolean;
  distRows: PairRow[];
  supply: SupplyRow[];
  daftar: DaftarRow[];
  deptExpense: PairRow[];
  xExpEcoExt: PairRow[];
  xExpEcoInt: PairRow[];
  xExpInsExt: PairRow[];
  xExpInsInt: PairRow[];
  xExpStateInt: PairRow[];
  xExpKidney: PairRow[];
  xRevEco: PairRow[];
  xRevIns: PairRow[];
  xRevState: PairRow[];
  xRevKidney: PairRow[];
  receiptLogMorning: ReceiptRow[];
  receiptLogEvening: ReceiptRow[];
  booklet: {
    morning: Booklet;
    evening: Booklet;
  };
  booklets?: Record<string, { morning?: Booklet; evening?: Booklet }>;
  journals?: Journal[];
  /** ملاحظات الدفاتر — المفتاح: الفترة|بداية-نهاية */
  bookletNotes?: Record<string, string>;
  /** رقم سرى (مُجزّأ) للدخول لهذا الشهر — يضعه المدير */
  pin?: string;
  lastGroup: string;
  dailyTotalsMorning?: Record<string, number>;
  dailyTotalsEvening?: Record<string, number>;
  deptDist: DeptDist;
  peopleDist: PeopleDist;
}

export interface TreasuryRow {
  m: string;
  period: string;
  from: string;
  to: string;
  group: string;
  receiptNo: string;
  clinics: number;
  visit: number;
  econ: number;
  deficit: number;
  martyrs: number;
  companion: number;
  decisions: number;
  bankRef: string;
  bankDate: string;
  notes: string;
}

export type UserRole = 'admin' | 'finance' | 'entry';

export interface AppUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  active: boolean;
  salt?: string;
  hash?: string;
  session?: SessionKey | 'both';
  perms: Record<string, boolean>;
}

export interface AppState {
  months: MonthPeriod[];
  services: string[];
  servicePrices: Record<string, number>;
  serviceMartyrPrices: Record<string, number>;
  hiddenServices: string[];
  treasuryRows: TreasuryRow[];
  users: AppUser[];
  currentUserId: string;
}

export const SHEET_LABELS: Record<SheetKey, string> = {
  xrevenue: 'الإيرادات وصافى التوزيع',
  xexpense: 'المنصرف',
  xbank: 'توريد البنك — دفتر 37',
  supply: 'توريد وإيصالات',
  receiptEntryMorning: 'إدخال الصباحية',
  receiptEntryEvening: 'إدخال المسائية',
  people: 'توزيع الأشخاص',
  treasuryRevenues: 'إيرادات الخزنة',
  servicesManager: 'إدارة الخدمات والأسعار',
  usersManager: 'المستخدمون والصلاحيات',
};

export const MONTH_SHEETS: SheetKey[] = [
  'xrevenue',
  'xexpense',
  'xbank',
  'supply',
  'receiptEntryMorning',
  'receiptEntryEvening',
  'people',
];
