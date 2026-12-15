import React from 'react';
import { X } from 'lucide-react';

interface Props {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<Props> = ({ open, title, onClose, children }) => {
  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-3xl border border-[var(--c-border)] bg-[var(--c-panel)] text-[var(--c-text)] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-3 pb-1 flex justify-center sm:hidden shrink-0">
          <div className="h-1.5 w-10 rounded-full bg-[var(--c-border)]" />
        </div>
        <div className="flex items-center justify-between px-5 py-3 border-b border-[var(--c-border)] shrink-0">
          <h3 className="text-base font-bold text-[var(--c-title)] truncate">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--c-muted)] hover:bg-[var(--c-elevated)] hover:text-[var(--c-title)] transition"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-5 pb-safe">{children}</div>
      </div>
    </div>
  );
};
