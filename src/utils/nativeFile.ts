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

/** يحفظ ملفًا جاهزًا (مثل ExcelJS): تنزيل عادى على الويب، ومشاركة/حفظ داخل تطبيق الأندرويد. */
export async function saveBuffer(buf: ArrayBuffer, filename: string): Promise<void> {
  if (!isNativeApp()) {
    const blob = new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return;
  }
  let bin = '';
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  const data = btoa(bin);
  try {
    const r = await Filesystem.writeFile({ path: filename, data, directory: Directory.Cache });
    await Share.share({ title: filename, dialogTitle: 'حفظ أو مشاركة الملف', url: r.uri });
  } catch (e) {
    const msg = String((e as Error)?.message || e).toLowerCase();
    if (!msg.includes('cancel')) alert('تعذر حفظ الملف: ' + msg);
  }
}
