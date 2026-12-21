import React, { useMemo, useState } from 'react';
import { Eye, EyeOff, Plus, Search } from 'lucide-react';
import { BottomSheet } from './BottomSheet';

interface Props {
  services: string[];
  servicePrices: Record<string, number>;
  serviceMartyrPrices: Record<string, number>;
  hiddenServices: string[];
  readOnly?: boolean;
  onAddService: (name: string, price: number, martyrPrice: number) => void;
  onSetPrice: (name: string, price: number) => void;
  onSetMartyrPrice: (name: string, price: number) => void;
  onToggleHidden: (name: string) => void;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const ServicesManagerView: React.FC<Props> = ({
  services,
  servicePrices,
  serviceMartyrPrices,
  hiddenServices,
  readOnly = false,
  onAddService,
  onSetPrice,
  onSetMartyrPrice,
  onToggleHidden,
  onNotify,
}) => {
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newMartyr, setNewMartyr] = useState('5');

  const activeList = useMemo(
    () =>
      services.filter(
        (n) => !hiddenServices.includes(n) && (!search.trim() || n.includes(search.trim()))
      ),
    [services, hiddenServices, search]
  );

  const hiddenList = useMemo(
    () => services.filter((n) => hiddenServices.includes(n)),
    [services, hiddenServices]
  );

  const handleAdd = () => {
    const clean = newName.trim();
    if (!clean) {
      onNotify('أدخل اسم الخدمة', true);
      return;
    }
    if (services.includes(clean)) {
      onNotify('هذه الخدمة موجودة بالفعل', true);
      return;
    }
    onAddService(clean, parseFloat(newPrice) || 0, parseFloat(newMartyr) || 5);
    setNewName('');
    setNewPrice('');
    setNewMartyr('5');
    setAddOpen(false);
    onNotify('تمت إضافة الخدمة');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[var(--c-muted)] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن خدمة..."
            className="w-full min-h-[44px] rounded-xl bg-[var(--c-panel)] border border-[var(--c-border)] pr-9 pl-3 text-sm text-[var(--c-title)] placeholder:text-[var(--c-muted)]/70"
          />
        </div>
        {!readOnly && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-[#1f7a6e] text-white text-xs font-bold shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>خدمة</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {activeList.map((name) => (
          <div
            key={name}
            className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-[var(--c-title)] truncate">{name}</div>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    onToggleHidden(name);
                    onNotify(`تم إخفاء «${name}» (البيانات التاريخية محفوظة)`);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-xl text-[var(--c-muted)] hover:bg-[var(--c-elevated)] hover:text-[var(--c-danger)] shrink-0"
                  title="إخفاء الخدمة"
                  aria-label="إخفاء الخدمة"
                >
                  <EyeOff className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="block text-[10px] text-[var(--c-muted)] mb-1">
                  السعر الافتراضى (ج.م)
                </span>
                <input
                  type="number"
                  inputMode="decimal"
                  disabled={readOnly}
                  value={servicePrices[name] ?? ''}
                  placeholder="0"
                  onChange={(e) => onSetPrice(name, parseFloat(e.target.value) || 0)}
                  className="w-full min-h-[38px] rounded-lg bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-xs font-bold text-[var(--c-title)] text-center tabular-nums disabled:opacity-60"
                />
              </label>
              <label className="block">
                <span className="block text-[10px] text-[var(--c-muted)] mb-1">طابع شهداء (ج.م)</span>
                <input
                  type="number"
                  inputMode="decimal"
                  disabled={readOnly}
                  value={serviceMartyrPrices[name] ?? 5}
                  onChange={(e) =>
                    onSetMartyrPrice(
                      name,
                      e.target.value === '' ? 5 : parseFloat(e.target.value) || 0
                    )
                  }
                  className="w-full min-h-[38px] rounded-lg bg-[var(--c-elevated)] border border-[var(--c-border)] px-2 text-xs font-bold text-[var(--c-gold)] text-center tabular-nums disabled:opacity-60"
                />
              </label>
            </div>
          </div>
        ))}
      </div>

      {hiddenList.length > 0 && (
        <div className="rounded-2xl bg-[var(--c-panel)] border border-[var(--c-border)] p-4 space-y-2.5">
          <h2 className="text-sm font-bold text-[var(--c-muted)]">
            الخدمات المخفية ({hiddenList.length})
          </h2>
          <div className="space-y-2">
            {hiddenList.map((name) => (
              <div
                key={name}
                className="flex items-center justify-between gap-2 rounded-xl bg-[var(--c-elevated)] px-3 py-2.5"
              >
                <span className="text-xs font-semibold text-[var(--c-muted)]">{name}</span>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => {
                      onToggleHidden(name);
                      onNotify(`تم إظهار «${name}» مجدداً`);
                    }}
                    className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg bg-[#1f7a6e] text-white text-[11px] font-bold"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>إظهار</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <BottomSheet
        open={addOpen}
        title="إضافة خدمة جديدة"
        onClose={() => setAddOpen(false)}
      >
        <div className="space-y-3">
          <label className="block">
            <span className="block text-xs text-[var(--c-muted)] mb-1">اسم الخدمة</span>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="مثال: أشعة رنين مفصل"
              className="w-full min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="block text-xs text-[var(--c-muted)] mb-1">السعر الافتراضى</span>
              <input
                type="number"
                inputMode="decimal"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="0"
                className="w-full min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)] text-center tabular-nums"
              />
            </label>
            <label className="block">
              <span className="block text-xs text-[var(--c-muted)] mb-1">سعر شهداء</span>
              <input
                type="number"
                inputMode="decimal"
                value={newMartyr}
                onChange={(e) => setNewMartyr(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-[var(--c-elevated)] border border-[var(--c-border)] px-3 text-sm text-[var(--c-title)] text-center tabular-nums"
              />
            </label>
          </div>
          <button
            type="button"
            onClick={handleAdd}
            className="w-full min-h-[48px] rounded-xl bg-[#1f7a6e] text-white text-sm font-bold mt-2"
          >
            إضافة الخدمة
          </button>
        </div>
      </BottomSheet>
    </div>
  );
};
