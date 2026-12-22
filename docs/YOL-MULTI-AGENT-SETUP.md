# راه‌اندازی تیم چندایجنتی YOL

## تیم
- assessment-design: طراحی تکلیف و سنجه‌های رفتاری
- gameplay-engineer: مکانیک بازی و اتاق‌ها
- test-automation: تست و کنترل خطا
- safety-review: بازبینی علمی و ایمنی
- orchestrator: هماهنگی، تولید patch، بازبینی و اجرای تست‌ها

## فعال‌سازی
در GitHub بروید به Settings → Secrets and variables → Actions:
1. یک Repository Secret با نام YOL_AGENT_API_KEY بسازید و کلید API سرویس مدل را وارد کنید.
2. یک Repository Variable با نام YOL_AGENT_MODEL بسازید و نام مدل مجاز حساب خود را قرار دهید.
3. در صورت نیاز YOL_AGENT_API_URL را نیز به‌عنوان Repository Variable تنظیم کنید.

کلید را در چت، کد، Issue یا فایل مخزن قرار ندهید. استفاده از API ممکن است هزینه داشته باشد؛ پیش از ساخت کلید و اجرای workflow قیمت و محدودیت حساب ارائه‌دهنده را بررسی کنید.

## اجرا
از Actions گردش کار YOL Multi-Agent Runner را انتخاب کنید، Run workflow را بزنید، شاخه feature/yol-agent-runtime-v1 را انتخاب کنید و وظیفه را وارد کنید. گزارش متخصصان، بازبینی ایمنی، patch و نتایج تست به‌صورت artifact ذخیره می‌شوند.

نسخه اول عمداً به مخزن push نمی‌کند و PR نمی‌سازد؛ ابتدا patch باید بازبینی شود.
