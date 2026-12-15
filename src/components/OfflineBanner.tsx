import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="no-print fixed top-0 inset-x-0 z-50 bg-[#7a2b12] text-white px-4 py-2 pt-safe text-xs font-bold flex items-center justify-center gap-2 shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>وضع عدم الاتصال — البيانات محفوظة محلياً على جهازك</span>
    </div>
  );
};
