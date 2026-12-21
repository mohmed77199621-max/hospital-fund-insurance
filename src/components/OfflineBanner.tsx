import React from 'react';
import { CloudUpload, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC<{ pending?: boolean }> = ({ pending = false }) => {
  const isOnline = useOnlineStatus();
  if (isOnline && !pending) return null;

  return (
    <div
      className={`no-print fixed top-0 inset-x-0 z-50 text-white px-4 py-2 pt-safe text-xs font-bold flex items-center justify-center gap-2 shadow-lg ${
        isOnline ? 'bg-[#8a6a12]' : 'bg-[#7a2b12]'
      }`}
    >
      {isOnline ? <CloudUpload className="w-4 h-4 shrink-0" /> : <WifiOff className="w-4 h-4 shrink-0" />}
      <span>
        {isOnline
          ? 'جارٍ رفع بيانات محفوظة على الجهاز إلى السحابة…'
          : pending
            ? 'لا يوجد إنترنت — بياناتك محفوظة على الجهاز وستُرفع تلقائيًا عند عودة الاتصال'
            : 'وضع عدم الاتصال — البيانات محفوظة محلياً على جهازك'}
      </span>
    </div>
  );
};
