import { Capacitor } from '@capacitor/core';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import * as XLSX from 'xlsx';

export const isNativeApp = () => Capacitor.isNativePlatform();

/** يحفظ ملف الإكسل: تنزيل عادى على الويب، ومشاركة/حفظ داخل تطبيق الأندرويد. */
export function saveWorkbook(wb: XLSX.WorkBook, filename: string) {
  if (!isNativeApp()) {
    XLSX.writeFile(wb, filename);
    return;
  }
  const data = XLSX.write(wb, { bookType: 'xlsx', type: 'base64' }) as string;
  Filesystem.writeFile({ path: filename, data, directory: Directory.Cache })
    .then((r) =>
      Share.share({ title: filename, dialogTitle: 'حفظ أو مشاركة الملف', url: r.uri }),
    )
    .catch((e) => {
      if (!String(e?.message || e).toLowerCase().includes('cancel')) alert('تعذر حفظ الملف: ' + (e?.message || e));
    });
}
