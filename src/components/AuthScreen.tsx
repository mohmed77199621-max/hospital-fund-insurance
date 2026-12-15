import React, { useState } from 'react';
import { Cloud, CloudOff, Lock, LogIn, Moon, RefreshCw, Sun, UserPlus } from 'lucide-react';
import type { AppUser } from '../types';
import type { ThemeMode } from '../hooks/useTheme';
import { hashPassword } from '../utils/crypto';
import { uid } from '../utils/format';

interface Props {
  mode: 'loading' | 'setup' | 'login' | 'error';
  users: AppUser[];
  cloudConnected: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onRetryBoot: () => void;
  onSetupAdmin: (admin: AppUser) => Promise<boolean>;
  onLoginSuccess: (user: AppUser) => void;
}

export const AuthScreen: React.FC<Props> = ({
  mode,
  users,
  cloudConnected,
  theme,
  onToggleTheme,
  onRetryBoot,
  onSetupAdmin,
  onLoginSuccess,
}) => {
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [password2, setPassword2] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const un = username.trim().toLowerCase();
    if (!un || !password) {
      setError('أدخل اسم المستخدم وكلمة المرور');
      return;
    }
    setBusy(true);
    setTimeout(() => {
      const user = users.find((u) => u.username === un);
      if (!user) {
        setBusy(false);
        setError('اسم المستخدم أو كلمة المرور غير صحيحة');
        return;
      }
      if (user.active === false) {
        setBusy(false);
        setError('هذا الحساب موقوف — تواصل مع المدير');
        return;
      }
      const matches =
        user.salt && user.hash ? hashPassword(password, user.salt) === user.hash : false;
      setBusy(false);
      if (!matches) {
        setError('اسم المستخدم أو كلمة المرور غير صحيحة');
        return;
      }
      onLoginSuccess(user);
    }, 20);
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanName = name.trim();
    const cleanUn = username.trim().toLowerCase();
    if (!cleanName || !cleanUn) {
      setError('أدخل الاسم واسم المستخدم');
      return;
    }
    if (/\s/.test(cleanUn)) {
      setError('اسم المستخدم يجب أن يكون بدون مسافات');
      return;
    }
    if (password.length < 4) {
      setError('كلمة المرور 4 أحرف على الأقل');
      return;
    }
    if (password !== password2) {
      setError('كلمتا المرور غير متطابقتين');
      return;
    }
    setBusy(true);
    const salt = uid('s');
    const admin: AppUser = {
      id: uid('u'),
      username: cleanUn,
      name: cleanName,
      role: 'admin',
      salt,
      hash: hashPassword(password, salt),
      active: true,
      perms: {},
    };
    const ok = await onSetupAdmin(admin);
    setBusy(false);
    if (!ok) {
      setError('تعذر حفظ حساب المدير — تحقق من الاتصال');
    }
  };

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center px-4 py-8 bg-[var(--c-canvas)]">
      <div className="w-full max-w-md rounded-3xl bg-[var(--c-panel)] border border-[var(--c-border)] p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <div
            className={`inline-flex items-center gap-1.5 text-[11px] font-bold ${
              cloudConnected ? 'text-[var(--c-ok)]' : 'text-[var(--c-danger)]'
            }`}
          >
            {cloudConnected ? (
              <>
                <Cloud className="w-3.5 h-3.5" />
                <span>متصل بقاعدة البيانات</span>
              </>
            ) : (
              <>
                <CloudOff className="w-3.5 h-3.5" />
                <span>وضع محلى</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-xs font-bold text-[var(--c-text)]"
            aria-label="تبديل الوضع الليلي والنهاري"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-[var(--c-gold)]" />
                <span>نهارى</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-[var(--c-gold)]" />
                <span>ليلى</span>
              </>
            )}
          </button>
        </div>

        <div className="text-center space-y-2">
          <div className="mx-auto h-16 w-16 rounded-2xl overflow-hidden border border-[var(--c-gold-solid)]/40 bg-[#193330]">
            <img
              src={`${import.meta.env.BASE_URL}assets/aistudio/icon-192_9f9ec22e.png`}
              alt="توزيعة الصندوق"
              className="h-full w-full object-cover"
            />
          </div>
          <h1 className="text-lg font-extrabold text-[var(--c-title)]">
            توزيعة الصندوق — مستشفى سوهاج العام
          </h1>
          <p className="text-xs font-semibold text-[var(--c-muted)]">
            {mode === 'loading' && 'جارى الاتصال بقاعدة البيانات...'}
            {mode === 'error' && 'تعذر الاتصال بقاعدة البيانات'}
            {mode === 'setup' && 'أول تشغيل — أنشئ حساب المدير العام'}
            {mode === 'login' && 'تسجيل الدخول بحسابك'}
          </p>
        </div>

        {mode === 'loading' && (
          <div className="py-6 flex justify-center">
            <RefreshCw className="w-7 h-7 animate-spin text-[var(--c-gold)]" />
          </div>
        )}

        {mode === 'error' && (
          <button
            type="button"
            onClick={onRetryBoot}
            className="w-full min-h-[48px] rounded-xl bg-[#1f7a6e] text-white text-sm font-bold flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            <span>إعادة المحاولة</span>
          </button>
        )}

        {mode === 'setup' && (
          <form onSubmit={handleSetup} className="space-y-3">
            <label className="block">
              <span className="block text-xs font-bold text-[var(--c-muted)] mb-1">الاسم</span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3.5 text-sm font-bold text-[var(--c-title)]"
                placeholder="المدير العام"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-[var(--c-muted)] mb-1">
                اسم المستخدم
              </span>
              <input
                type="text"
                dir="ltr"
                autoCapitalize="none"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3.5 text-sm font-bold text-[var(--c-title)] text-left"
                placeholder="admin"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-[var(--c-muted)] mb-1">
                كلمة المرور
              </span>
              <input
                type="password"
                dir="ltr"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3.5 text-sm font-bold text-[var(--c-title)] text-left"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-[var(--c-muted)] mb-1">
                تأكيد كلمة المرور
              </span>
              <input
                type="password"
                dir="ltr"
                value={password2}
                onChange={(e) => setPassword2(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3.5 text-sm font-bold text-[var(--c-title)] text-left"
              />
            </label>
            {error && (
              <div className="text-xs font-bold text-[var(--c-danger)] text-center">{error}</div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl bg-[#1f7a6e] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <UserPlus className="w-4 h-4" />
              <span>{busy ? 'جارى الإنشاء...' : 'إنشاء الحساب والدخول'}</span>
            </button>
          </form>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-3">
            <label className="block">
              <span className="block text-xs font-bold text-[var(--c-muted)] mb-1">
                اسم المستخدم
              </span>
              <input
                type="text"
                dir="ltr"
                autoCapitalize="none"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3.5 text-sm font-bold text-[var(--c-title)] text-left"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-[var(--c-muted)] mb-1">
                كلمة المرور
              </span>
              <input
                type="password"
                dir="ltr"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3.5 text-sm font-bold text-[var(--c-title)] text-left"
              />
            </label>
            {error && (
              <div className="text-xs font-bold text-[var(--c-danger)] text-center">{error}</div>
            )}
            <button
              type="submit"
              disabled={busy}
              className="w-full min-h-[48px] rounded-xl bg-[#1f7a6e] text-white text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-60"
            >
              <LogIn className="w-4 h-4" />
              <span>{busy ? 'جارى التحقق...' : 'دخول'}</span>
            </button>
            <div className="pt-1 flex items-center justify-center gap-1.5 text-[11px] text-[var(--c-muted)]">
              <Lock className="w-3 h-3" />
              <span>تظهر الشاشات تلقائياً حسب الصلاحيات الممنوحة من المدير</span>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
