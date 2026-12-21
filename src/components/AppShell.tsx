import React, { useState } from 'react';
import {
  BarChart3,
  Building2,
  ChevronDown,
  Cloud,
  CloudOff,
  KeyRound,
  Landmark,
  Lock,
  LogOut,
  Menu,
  Moon,
  Plus,
  Printer,
  Receipt,
  Save,
  Settings,
  Sun,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { AppUser, MonthPeriod, SheetKey } from '../types';
import { MONTH_SHEETS, SHEET_LABELS } from '../types';
import type { ThemeMode } from '../hooks/useTheme';
import {
  ROLE_LABELS,
  canAccessSheet,
  hasAnyPage,
  hasPerm,
  visibleMonthsForUser,
} from '../utils/permissions';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  months: MonthPeriod[];
  currentMonth: MonthPeriod | null;
  currentSheet: SheetKey;
  currentUser: AppUser;
  theme: ThemeMode;
  cloudConnected: boolean;
  onToggleTheme: () => void;
  onLogout: () => void;
  onSelectSheet: (monthId: string, sheet: SheetKey) => void;
  onSelectGlobal: (sheet: SheetKey) => void;
  onAddMonth: () => void;
  onDeleteMonth: (monthId: string) => void;
  onMonthSettings?: (monthId: string) => void;
  onSaveNow: () => void;
  onResetAll: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<Props> = ({
  months,
  currentMonth,
  currentSheet,
  currentUser,
  theme,
  cloudConnected,
  onToggleTheme,
  onLogout,
  onSelectSheet,
  onSelectGlobal,
  onAddMonth,
  onDeleteMonth,
  onMonthSettings,
  onSaveNow,
  onResetAll,
  children,
}) => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [openMonthIds, setOpenMonthIds] = useState<Set<string>>(
    () => new Set(currentMonth ? [currentMonth.id] : [])
  );

  const visibleMonths = visibleMonthsForUser(months, currentUser);
  const allowedMonthSheets = MONTH_SHEETS.filter((k) => canAccessSheet(currentUser, k));

  const canManageMonths = hasPerm(currentUser, 'manage_months');
  const canTreasury = canAccessSheet(currentUser, 'treasuryRevenues');
  const canServices = canAccessSheet(currentUser, 'servicesManager');
  const canUsers = canAccessSheet(currentUser, 'usersManager');
  const canResetAll = hasPerm(currentUser, 'reset_all');

  const toggleMonth = (id: string) => {
    setOpenMonthIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handlePickSheet = (monthId: string, sheet: SheetKey) => {
    onSelectSheet(monthId, sheet);
    setDrawerOpen(false);
  };

  const handlePickGlobal = (sheet: SheetKey) => {
    onSelectGlobal(sheet);
    setDrawerOpen(false);
  };

  const isGlobal =
    currentSheet === 'treasuryRevenues' ||
    currentSheet === 'servicesManager' ||
    currentSheet === 'usersManager';

  const activeTitle = SHEET_LABELS[currentSheet] || 'توزيعة الصندوق';

  type Tool = {
    key: string;
    label: string;
    icon: React.ReactNode;
    onClick: () => void;
    active?: boolean;
    danger?: boolean;
    primary?: boolean;
    noPrint?: boolean;
  };

  const adminTools: Tool[] = [];
  if (canManageMonths)
    adminTools.push({ key: 'addMonth', label: 'شهر جديد', icon: <Plus className="w-[18px] h-[18px]" />, onClick: onAddMonth });
  if (canTreasury)
    adminTools.push({
      key: 'treasury',
      label: 'الخزنة',
      icon: <Landmark className="w-[18px] h-[18px]" />,
      onClick: () => onSelectGlobal('treasuryRevenues'),
      active: currentSheet === 'treasuryRevenues',
    });
  if (canServices)
    adminTools.push({
      key: 'services',
      label: 'الخدمات والأسعار',
      icon: <Settings className="w-[18px] h-[18px]" />,
      onClick: () => onSelectGlobal('servicesManager'),
      active: currentSheet === 'servicesManager',
    });
  if (canUsers)
    adminTools.push({
      key: 'users',
      label: 'المستخدمون',
      icon: <Users className="w-[18px] h-[18px]" />,
      onClick: () => onSelectGlobal('usersManager'),
      active: currentSheet === 'usersManager',
    });

  const toolBtn = (t: Tool, showText: boolean) => (
    <button
      key={t.key}
      type="button"
      onClick={t.onClick}
      title={t.label}
      aria-label={t.label}
      {...(t.noPrint ? { 'data-print-btn': true } : {})}
      className={`shrink-0 inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] px-2.5 rounded-xl border text-xs font-bold transition active:scale-95 ${
        t.primary
          ? 'bg-[#1f7a6e] border-[#1f7a6e] text-white hover:bg-[#258f81]'
          : t.danger
            ? 'bg-[var(--c-danger-soft)] border-[var(--c-danger)]/35 text-[var(--c-danger)]'
            : t.active
              ? 'bg-[var(--c-gold-soft)] border-[var(--c-gold-solid)]/60 text-[var(--c-gold)]'
              : 'bg-[var(--c-elevated)] border-[var(--c-border)] text-[var(--c-title)] hover:bg-[var(--c-elevated-hover)]'
      }`}
    >
      {t.icon}
      {showText && <span className="hidden xl:inline whitespace-nowrap">{t.label}</span>}
    </button>
  );

  const themeTool: Tool = {
    key: 'theme',
    label: theme === 'dark' ? 'الوضع النهارى' : 'الوضع الليلى',
    icon: theme === 'dark' ? <Sun className="w-[18px] h-[18px] text-[var(--c-gold)]" /> : <Moon className="w-[18px] h-[18px] text-[var(--c-gold)]" />,
    onClick: onToggleTheme,
  };
  const saveTool: Tool = { key: 'save', label: 'حفظ الآن', icon: <Save className="w-[18px] h-[18px]" />, onClick: onSaveNow, primary: true };
  const printTool: Tool = { key: 'print', label: 'طباعة', icon: <Printer className="w-[18px] h-[18px]" />, onClick: () => window.print(), noPrint: true };
  const resetTool: Tool = { key: 'reset', label: 'حذف كل البيانات', icon: <Trash2 className="w-[18px] h-[18px]" />, onClick: onResetAll, danger: true };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0b2220] via-[#0e2624] to-[#12322f] text-[#edf4f1]">
      {/* Brand header */}
      <div className="flex items-center justify-between gap-3 px-4 py-4 pt-safe border-b border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-11 w-11 rounded-2xl overflow-hidden border border-[#e6bc70]/35 shrink-0 bg-[#193330]">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/icon-192_9f9ec22e.png`}
              alt="توزيعة الصندوق"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-white truncate">مستشفى سوهاج العام</div>
            <div className="text-[11px] text-[#8fb1aa] truncate">صندوق تحسين الخدمة</div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden flex h-10 w-10 items-center justify-center rounded-xl text-[#8fb1aa] hover:bg-white/10"
          aria-label="إغلاق القائمة"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5">
        {allowedMonthSheets.length > 0 && (
          <>
            <div className="px-2 pb-1 text-[11px] font-semibold text-[#8fb1aa]">
              {hasAnyPage(currentUser) ? 'الشهور والشيتات' : 'الفترة المتاحة'}
            </div>
            {visibleMonths.map((m) => {
              const isOpen =
                openMonthIds.has(m.id) || (currentMonth?.id === m.id && !isGlobal);
              const isActiveMonth = currentMonth?.id === m.id && !isGlobal;
              return (
                <div key={m.id} className="rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleMonth(m.id)}
                    className={`w-full flex items-center gap-2 px-3 py-2.5 min-h-[44px] text-right text-sm font-bold rounded-xl transition ${
                      isActiveMonth
                        ? 'bg-[#d4a24c]/18 text-white border border-[#d4a24c]/35'
                        : 'text-[#d8ebe6] hover:bg-white/8 border border-transparent'
                    }`}
                  >
                    <ChevronDown
                      className={`w-4 h-4 text-[#e6bc70] shrink-0 transition-transform ${
                        isOpen ? 'rotate-0' : 'rotate-90'
                      }`}
                    />
                    <span className="flex-1 truncate">{m.label}</span>
                    {m.pin && <KeyRound className="w-3.5 h-3.5 text-[#e6bc70] shrink-0" aria-label="محمى برقم سرى" />}
                    {m.locked && <Lock className="w-3.5 h-3.5 text-[#8fb1aa] shrink-0" />}
                  </button>

                  {isOpen && (
                    <div className="mr-4 mt-1 pr-2.5 border-r border-white/15 space-y-1 pb-2">
                      {allowedMonthSheets.map((sheetKey) => {
                        const active = currentMonth?.id === m.id && currentSheet === sheetKey;
                        return (
                          <button
                            key={sheetKey}
                            type="button"
                            onClick={() => handlePickSheet(m.id, sheetKey)}
                            className={`w-full text-right px-3 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition flex items-center justify-between ${
                              active
                                ? 'bg-gradient-to-l from-[#e6bc70] to-[#c9953c] text-[#1e1505] font-bold'
                                : 'text-[#b7d3cc] hover:bg-white/8 hover:text-white'
                            }`}
                          >
                            <span className="truncate">{SHEET_LABELS[sheetKey]}</span>
                          </button>
                        );
                      })}
                      {canManageMonths && onMonthSettings && (
                        <button
                          type="button"
                          onClick={() => onMonthSettings(m.id)}
                          className="w-full text-right px-3 py-1.5 rounded-lg text-[11px] font-semibold text-[#e6bc70] hover:bg-[#e6bc70]/15 flex items-center gap-1.5 transition"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                          <span>رقم سرى / إيقاف التسجيل</span>
                        </button>
                      )}
                      {canManageMonths && !m.locked && (
                        <button
                          type="button"
                          onClick={() => onDeleteMonth(m.id)}
                          className="w-full text-right px-3 py-1.5 rounded-lg text-[11px] font-semibold text-[#e06c60] hover:bg-[#e06c60]/15 flex items-center gap-1.5 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف الشهر</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </>
        )}

      </div>

      {/* Footer actions */}
      <div className="p-3 pb-safe border-t border-white/10 space-y-2 bg-black/15">
        <PWAInstallButton />
        <div className="px-2 pt-1 flex items-center justify-between gap-2 text-[11px] text-[#8fb1aa]">
          <div className="min-w-0 flex-1">
            <div className="truncate font-bold text-white">{currentUser.name}</div>
            <div className="flex items-center gap-1.5 text-[10px]">
              <span>{ROLE_LABELS[currentUser.role]}</span>
              <span>·</span>
              <span className={cloudConnected ? 'text-[#46b57c]' : 'text-[#e06c60]'}>
                {cloudConnected ? 'متصل بالسحابة' : 'محلى'}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-[#f4a19a] hover:bg-white/15 shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج</span>
          </button>
        </div>
      </div>
    </div>
  );

  // Build mobile bottom tabs strictly from permissions
  const mobileTabs: Array<{
    key: string;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    onClick: () => void;
  }> = [];

  if (canAccessSheet(currentUser, 'receiptEntryMorning')) {
    mobileTabs.push({
      key: 'morning',
      label: 'صباحى',
      icon: <Sun className="w-5 h-5" />,
      active: currentSheet === 'receiptEntryMorning',
      onClick: () => currentMonth && onSelectSheet(currentMonth.id, 'receiptEntryMorning'),
    });
  }
  if (canAccessSheet(currentUser, 'receiptEntryEvening')) {
    mobileTabs.push({
      key: 'evening',
      label: 'مسائى',
      icon: <Moon className="w-5 h-5" />,
      active: currentSheet === 'receiptEntryEvening',
      onClick: () => currentMonth && onSelectSheet(currentMonth.id, 'receiptEntryEvening'),
    });
  }
  if (canAccessSheet(currentUser, 'xrevenue')) {
    mobileTabs.push({
      key: 'revenue',
      label: 'الإيرادات',
      icon: <BarChart3 className="w-5 h-5" />,
      active: currentSheet === 'xrevenue',
      onClick: () => currentMonth && onSelectSheet(currentMonth.id, 'xrevenue'),
    });
  }
  if (canAccessSheet(currentUser, 'supply')) {
    mobileTabs.push({
      key: 'supply',
      label: 'التوريد',
      icon: <Receipt className="w-5 h-5" />,
      active: currentSheet === 'supply',
      onClick: () => currentMonth && onSelectSheet(currentMonth.id, 'supply'),
    });
  }

  mobileTabs.push({
    key: 'more',
    label: 'القائمة',
    icon: <Menu className="w-5 h-5" />,
    active:
      drawerOpen ||
      isGlobal ||
      currentSheet === 'xexpense' ||
      currentSheet === 'xbank' ||
      currentSheet === 'people',
    onClick: () => setDrawerOpen(true),
  });

  return (
    <div className="min-h-dvh flex bg-transparent">
      {/* Desktop persistent RTL sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-72 lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh border-l border-[var(--c-border-subtle)]">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {drawerOpen && (
        <div
          className="no-print lg:hidden fixed inset-0 z-50 flex bg-black/65 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-[86%] max-w-[330px] h-full shadow-2xl border-l border-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact mobile sticky top bar */}
        <header className="no-print lg:hidden sticky top-0 z-30 pt-safe bg-[var(--c-topbar)] backdrop-blur-md border-b border-[var(--c-border-subtle)] flex flex-col">
          <div className="h-14 w-full flex items-center justify-between gap-2 px-3">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--c-title)] hover:bg-[var(--c-elevated)] shrink-0"
            aria-label="فتح القائمة"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="min-w-0 text-center flex-1">
            <div className="text-sm font-bold text-[var(--c-title)] truncate">{activeTitle}</div>
            {!isGlobal && currentMonth && (
              <div className="text-[11px] text-[var(--c-gold)] truncate leading-tight flex items-center justify-center gap-1.5">
                <span>
                  {currentMonth.label}
                  {currentMonth.locked ? ' · محفوظ' : ''}
                </span>
                {cloudConnected ? (
                  <Cloud className="w-3 h-3 text-[var(--c-ok)] inline" />
                ) : (
                  <CloudOff className="w-3 h-3 text-[var(--c-danger)] inline" />
                )}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-gold)] active:scale-95 transition"
              aria-label="تبديل الوضع الليلي والنهاري"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onSaveNow}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-[var(--c-gold)] active:scale-95 transition"
              aria-label="حفظ"
            >
              <Save className="w-4 h-4" />
            </button>
          </div>
          </div>
          {(adminTools.length > 0 || canResetAll) && (
            <div className="w-full flex items-center gap-1.5 overflow-x-auto px-3 pb-2" aria-label="أدوات إدارة النظام">
              {adminTools.map((t) => toolBtn(t, false))}
              <span className="mx-0.5 h-6 w-px bg-[var(--c-border)] shrink-0" aria-hidden="true" />
              {toolBtn(printTool, false)}
              {canResetAll && toolBtn(resetTool, false)}
              <PWAInstallButton compact />
            </div>
          )}
        </header>

        {/* Desktop content header */}
        <div className="no-print hidden lg:flex items-center justify-between gap-6 px-7 pt-6 pb-4">
          <div className="min-w-0">
            <div className="text-xs text-[var(--c-muted)] flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5" />
              <span>مستشفى سوهاج العام</span>
              {!isGlobal && currentMonth && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[var(--c-gold)] font-semibold">{currentMonth.label}</span>
                </>
              )}
              {!isGlobal && currentMonth?.locked && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>بيانات محفوظة للعرض فقط</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className={cloudConnected ? 'text-[var(--c-ok)] font-semibold' : 'text-[var(--c-danger)] font-semibold'}>
                {cloudConnected ? 'متصل بقاعدة البيانات' : 'وضع محلى'}
              </span>
            </div>
            <h1 className="text-xl font-extrabold text-[var(--c-title)] mt-1 truncate">{activeTitle}</h1>
          </div>
          <div className="flex items-center gap-1.5 shrink-0" aria-label="أدوات النظام">
            {adminTools.map((t) => toolBtn(t, true))}
            {adminTools.length > 0 && <span className="mx-1 h-6 w-px bg-[var(--c-border)]" aria-hidden="true" />}
            <PWAInstallButton compact />
            {toolBtn(themeTool, false)}
            {toolBtn(printTool, false)}
            {canResetAll && toolBtn(resetTool, false)}
            {toolBtn(saveTool, true)}
          </div>
        </div>

        {/* Scrollable page content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3 sm:px-5 lg:px-7 py-3 lg:py-2 pb-24 lg:pb-12">
          {!isGlobal && currentMonth?.locked && (
            <div className="no-print mb-3 rounded-2xl border border-[var(--c-gold-solid)]/30 bg-[var(--c-gold-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--c-gold)] flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>هذا الشهر من البيانات التاريخية المحفوظة — للعرض والتصدير فقط.</span>
            </div>
          )}
          {!isGlobal && !hasPerm(currentUser, 'edit_data') && currentSheet !== 'receiptEntryMorning' && currentSheet !== 'receiptEntryEvening' && (
            <div className="no-print mb-3 rounded-2xl border border-[var(--c-gold-solid)]/30 bg-[var(--c-gold-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--c-gold)] flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" />
              <span>وضع العرض فقط — ليس لديك صلاحية التعديل على هذه الصفحة.</span>
            </div>
          )}
          {children}
        </main>
      </div>

      {/* Fixed Bottom Tab Bar for Mobile */}
      <nav
        aria-label="التنقل السريع"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--c-bbar)] backdrop-blur-md border-t border-[var(--c-border-subtle)] pb-safe"
      >
        <div className="flex h-16 items-center px-1">
          {mobileTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={tab.onClick}
              className={`flex-1 flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-xl transition active:scale-95 ${
                tab.active
                  ? 'text-[var(--c-gold)]'
                  : 'text-[var(--c-muted)] hover:text-[var(--c-title)]'
              }`}
            >
              {tab.icon}
              <span className="text-[10px] font-bold leading-none whitespace-nowrap">
                {tab.label}
              </span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
};
