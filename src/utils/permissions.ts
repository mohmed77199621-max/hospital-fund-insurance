import type { AppUser, Booklet, MonthPeriod, ReceiptRow, SessionKey, SheetKey, UserRole } from '../types';

export const PERMS: Array<[string, string]> = [
  ['page_xrevenue', 'الإيرادات وصافى التوزيع'],
  ['page_xexpense', 'المنصرف'],
  ['page_xbank', 'توريد البنك'],
  ['page_supply', 'توريد وإيصالات'],
  ['page_people', 'توزيع الأشخاص'],
  ['page_treasury', 'إيرادات الخزنة'],
  ['page_services', 'إدارة الخدمات والأسعار'],
  ['entry_morning', 'إدخال التوريد — الفترة الصباحية'],
  ['entry_evening', 'إدخال التوريد — الفترة المسائية'],
  ['see_all_entries', 'رؤية إدخالات كل المستخدمين فى سجل الفترة'],
  ['edit_data', 'تعديل البيانات (بدونها: عرض فقط)'],
  ['manage_months', 'إضافة / تعديل / حذف الشهور'],
  ['reset_all', 'حذف كل البيانات'],
  ['manage_users', 'إدارة المستخدمين والصلاحيات'],
];

export const PAGE_PERM: Record<SheetKey, string> = {
  xrevenue: 'page_xrevenue',
  xexpense: 'page_xexpense',
  xbank: 'page_xbank',
  supply: 'page_supply',
  people: 'page_people',
  receiptEntryMorning: 'entry_morning',
  receiptEntryEvening: 'entry_evening',
  servicesManager: 'page_services',
  treasuryRevenues: 'page_treasury',
  usersManager: 'manage_users',
};

export const SHEET_ORDER: SheetKey[] = [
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

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'مدير',
  finance: 'مدير شئون مالية',
  entry: 'مدخل بيانات',
};

export function hasPerm(user: AppUser | null | undefined, perm: string): boolean {
  if (!user) return false;
  if (user.role === 'admin') return true;
  return Boolean(user.perms && user.perms[perm]);
}

export function hasAnyPage(user: AppUser | null | undefined): boolean {
  return PERMS.slice(0, 7).some(([k]) => hasPerm(user, k));
}

export function canAccessSheet(user: AppUser | null | undefined, sheet: SheetKey): boolean {
  return hasPerm(user, PAGE_PERM[sheet]);
}

export function canSeeReceiptRow(user: AppUser | null | undefined, row: ReceiptRow): boolean {
  if (!user) return false;
  return hasPerm(user, 'see_all_entries') || row.by === user.id;
}

export function defaultPermsForRole(
  role: UserRole,
  session: SessionKey | 'both' = 'morning'
): Record<string, boolean> {
  const perms: Record<string, boolean> = {};
  if (role === 'finance') {
    [
      'page_xrevenue',
      'page_xexpense',
      'page_xbank',
      'page_supply',
      'page_people',
      'page_treasury',
      'page_services',
      'edit_data',
    ].forEach((k) => {
      perms[k] = true;
    });
  } else if (role === 'entry') {
    if (session === 'both') {
      perms.entry_morning = true;
      perms.entry_evening = true;
    } else {
      perms[session === 'evening' ? 'entry_evening' : 'entry_morning'] = true;
    }
  }
  return perms;
}

export function firstAllowedSheet(
  user: AppUser | null | undefined,
  preferred?: SheetKey
): SheetKey | null {
  if (!user) return null;
  if (preferred && canAccessSheet(user, preferred)) return preferred;
  return SHEET_ORDER.find((s) => canAccessSheet(user, s)) || null;
}

export function visibleMonthsForUser(
  months: MonthPeriod[],
  user: AppUser | null | undefined
): MonthPeriod[] {
  if (!user) return [];
  if (hasAnyPage(user)) return months;
  const unlocked = months.filter((m) => !m.locked);
  return unlocked.length ? unlocked : months.slice(-1);
}

export function getBookletForUser(
  month: MonthPeriod,
  session: SessionKey,
  user: AppUser | null | undefined
): Booklet {
  const empty: Booklet = { start: null, end: null, current: null };
  if (!user) return empty;
  const userBk = month.booklets?.[user.id]?.[session];
  if (userBk) return userBk;
  if (hasPerm(user, 'see_all_entries') && hasPerm(user, 'edit_data')) {
    return month.booklet?.[session] || empty;
  }
  return empty;
}

export function permSummary(user: AppUser): string {
  if (user.role === 'admin') return 'كل الصلاحيات';
  const enabled = PERMS.filter(([k]) => user.perms?.[k]).map(([, label]) => label);
  return enabled.length ? enabled.join(' • ') : 'لا توجد صلاحيات';
}
