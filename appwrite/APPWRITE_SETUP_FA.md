# اتصال YOL به Appwrite (جایگزین Cloudflare)

این پوشه کد Backend است؛ هیچ API Key یا رمز واقعی نباید داخل GitHub قرار بگیرد. مسیر فعال API فقط Appwrite است؛ فایل‌های استقرار Cloudflare حذف می‌شوند.

## 1. ساخت Appwrite Function
1. وارد https://cloud.appwrite.io/ شو و پروژه YOL را باز کن.
2. از Functions یک Function بساز با شناسه `yol-api` و Runtime مربوط به Node.js سازگار با SDK.
3. دسترسی Execute را روی `Any` بگذار؛ این فقط اجازه اجرای تابع را می‌دهد و **دسترسی پرونده‌ها همچنان با ADMIN_TOKEN کنترل می‌شود**.
4. کد این پوشه را به‌عنوان سورس Function وصل کن. Entry point: `index.js` (the root `index.js` file imports `src/main.js`) و build command: `npm install`.
5. پس از افزودن متغیرها، Deploy کن.

## 2. ساخت Database و مجموعه‌ها
یک Database بساز و شناسه‌اش را در `APPWRITE_DATABASE_ID` بگذار. مجموعه‌ها را با Document Security روشن بساز؛ هیچ دسترسی عمومی برای خواندن/نوشتن مجموعه‌ها نده. تابع با API Key سروری کار می‌کند و از مسیر خود تابع دسترسی می‌دهد.

### Collection: patients
Attributes:
- `code` string (64), required
- `name` string (200), required
- `createdAt` string (40), required
Index: unique index روی `code`.

### Collection: sessions
Attributes:
- `sessionId` string (128), required
- `playerCode` string (64), required
- `receivedAt` string (40), required
- `completed` boolean, required
- `eventCount` integer, required
- `sessionDurationMs` integer, required
- `completedRooms` string (5000), required
- `path` string (5000), required
- `reportFileId` string (64), required
Indexes:
- unique index on `sessionId`
- index on `playerCode`
- index on `receivedAt`

### Storage bucket: reports
بساز و شناسه‌اش را در `APPWRITE_REPORTS_BUCKET_ID` بگذار. فایل‌ها خصوصی باشند؛ دسترسی عمومی نده.

## 3. Function Variables
این متغیرها را در تنظیمات Function اضافه کن:
- `APPWRITE_ENDPOINT`: آدرس endpoint پروژه، مثل `https://<REGION>.cloud.appwrite.io/v1`
- `APPWRITE_PROJECT_ID`: شناسه پروژه
- `APPWRITE_API_KEY`: کلید سروری با دسترسی لازم برای خواندن/نوشتن Documents و Storage. این کلید فقط در Function Variables باشد.
- `APPWRITE_DATABASE_ID`
- `APPWRITE_PATIENTS_COLLECTION_ID`
- `APPWRITE_SESSIONS_COLLECTION_ID`
- `APPWRITE_REPORTS_BUCKET_ID`
- `ADMIN_TOKEN`: رمز قوی و مستقل برای ورود متخصص
- `CORS_ORIGIN`: `https://topaltopalchi-ship-it.github.io`

## 4. نکات امنیتی
- برای هر بیمار باید رضایت آگاهانه ثبت شود. تابع ارسال گزارش را رد می‌کند مگر آن‌که گزارش شامل `consent: true` باشد.
- گزارش‌ها به‌صورت فایل خصوصی ذخیره می‌شوند؛ اطلاعات تشخیصی نیستند و باید متخصص تفسیرشان کند.
- هیچ داده واقعی بیمار را برای آزمایش استفاده نکن.
- اتصال هنوز عملیاتی محسوب نمی‌شود تا Function، Database و Storage در پروژه واقعی ساخته شوند و تست end-to-end موفق شود.

## 5. متغیرهای عمومی برای ساخت بازی در GitHub
در مخزن GitHub برو به Settings → Secrets and variables → Actions → Variables و این Repository variables را بساز:
- `VITE_APPWRITE_ENDPOINT`: همان endpoint کامل با `/v1`
- `VITE_APPWRITE_PROJECT_ID`: شناسه پروژه
- `VITE_APPWRITE_FUNCTION_ID`: `yol-api`

سپس در Actions، workflow «Deploy PsychGame» را اجرا کن. این سه مقدار شناسه/نشانی عمومی‌اند؛ **APPWRITE_API_KEY و ADMIN_TOKEN را فقط در Function Variables اپ‌ورایت نگه‌دار** و هرگز در GitHub Variables عمومی یا کد برنامه نگذار.

پنل متخصص در `clinician.html` نیز بخش تنظیم اتصال دارد. مقدار endpoint و Project ID را همان‌جا وارد و ذخیره کن؛ Function ID باید `yol-api` باشد. رمز متخصص همان مقدار سروری `ADMIN_TOKEN` است که هنگام ساخت Function تعیین می‌کنی؛ هیچ رمز پیش‌فرضی وجود ندارد.

تا زمانی که Function، Database، Collectionها و Storage واقعاً در Appwrite ساخته و متغیرها تنظیم نشده‌اند، ذخیره و بازیابی پرونده‌ها فعال نیست.
