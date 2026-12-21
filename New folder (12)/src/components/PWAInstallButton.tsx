import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface Props {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<Props> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          compact
            ? 'inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#d4a24c] px-3 py-2 text-xs font-bold text-[#1e1505] active:scale-[0.97] transition whitespace-nowrap shrink-0'
            : 'w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-[#e6bc70] to-[#c9953c] px-4 py-3 text-sm font-bold text-[#1e1505] active:scale-[0.98] transition min-h-[44px]'
        }
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>{compact ? 'تثبيت' : 'تثبيت التطبيق على الهاتف'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={
            compact
              ? 'inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--c-gold-solid)]/50 bg-[var(--c-gold-soft)] px-3 py-2 text-xs font-bold text-[var(--c-gold)] active:scale-[0.97] transition whitespace-nowrap shrink-0'
              : 'w-full flex items-center justify-center gap-2 rounded-xl border border-[#d4a24c]/45 bg-[#2e291d] px-4 py-3 text-sm font-bold text-[#e6bc70] active:scale-[0.98] transition min-h-[44px]'
          }
        >
          <Share className="w-4 h-4 shrink-0" />
          <span>{compact ? 'تثبيت' : 'تثبيت التطبيق على الآيفون'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-3xl border border-[var(--c-border)] bg-[var(--c-panel)] p-6 pb-8 text-[var(--c-text)] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[var(--c-border)] sm:hidden" />
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-[var(--c-gold)]">تثبيت على iPhone / iPad</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--c-muted)] hover:bg-[var(--c-elevated)]"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <ol className="space-y-3 text-sm text-[var(--c-text)] leading-relaxed list-decimal list-inside">
                <li>
                  اضغط على زر <strong className="text-[var(--c-title)]">مشاركة (Share)</strong> فى شريط متصفح Safari.
                </li>
                <li>
                  مرّر للأسفل واختر <strong className="text-[var(--c-title)]">إضافة إلى الشاشة الرئيسية</strong>.
                </li>
                <li>
                  اضغط <strong className="text-[var(--c-title)]">إضافة</strong> ليظهر التطبيق بأيقونته على شاشة الهاتف.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[46px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] text-sm font-bold text-[var(--c-title)]"
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
