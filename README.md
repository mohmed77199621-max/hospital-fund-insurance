# توزيعة الصندوق — مستشفى سوهاج العام

مشروع واحد يطلّع 3 نسخ بنفس الشكل: **موقع** (يتثبّت كتطبيق من المتصفح) + **تطبيق أندرويد APK** + **تطبيق ويندوز EXE**.

## الخطوات على GitHub

1. ارفع كل محتويات هذا المجلد للمستودع (على فرع `main`).
2. **مهم:** تأكد إن مجلد `.github/workflows/build.yml` اتّرفع. لو مش ظاهر عندك:
   - من المستودع اختر **Add file → Create new file**
   - اكتب فى خانة الاسم: `.github/workflows/build.yml`
   - الصق محتوى الملف `WORKFLOW-COPY-build.yml` ثم **Commit changes**.
3. **Settings → Pages → Build and deployment → Source** اختر **GitHub Actions** (وليس Deploy from a branch).
   وبعدها افتح **Settings → Actions → General → Workflow permissions** واختر **Read and write permissions**.
4. افتح تبويب **Actions** وانتظر اكتمال **Build website, Android APK and Windows app**.
5. النتيجة:
   - **الموقع:** رابط Pages (يظهر فى Settings → Pages).
   - **Releases → latest:** ملف `tawzee3a-alsandouq.apk` للموبايل، و`tawzee3a-alsandouq-windows.exe` للكمبيوتر.

## ملاحظات
- لازم الصفحة الأساسية للمستودع تكون الـ Actions فقط؛ نشر Pages من الفرع مباشرة يعرض الكود الخام وتظهر صفحة فارغة.
- ملف الـ APK موقّع بمفتاح تجريبى ويصلح للتثبيت المباشر.
- تطبيق ويندوز نسخة محمولة (Portable) لا تحتاج تثبيت. قد يعرض Windows تحذير «SmartScreen» لأن الملف غير موقّع: اختر **More info → Run anyway**.
- داخل أندرويد: تصدير Excel يفتح نافذة الحفظ/المشاركة، وزر الطباعة مخفى.
- التشغيل المحلى: `npm install` ثم `npm run dev`.

## ملاحظة عن شكل الصفحات
صفحات الإيرادات وصافى التوزيع، المنصرف، توريد البنك (دفتر 37)، توريد وإيصالات، وتوزيع الأشخاص بنفس جداول وألوان النظام الأصلى (تنسيقاتها فى `src/hx.css`، ولها وضع ليلى).
