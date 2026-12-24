<div dir="rtl" align="right">

# 🍽️ سفارش غذا — دموی اپلیکیشن سفارش غذا

**دموی تعاملی و موبایل‌فرانت اپلیکیشن سفارش غذا** با HTML5، Tailwind CSS و Vanilla JavaScript؛ بدون Backend، بدون مرحله بیلد و بدون نصب پکیج. تمام داده‌ها Mock هستند و اطلاعات دائمی در `localStorage` ذخیره می‌شوند.

🌐 **نسخه آنلاین:** [https://alimuhammadiiii.github.io/alo-bardia-demo/](https://alimuhammadiiii.github.io/alo-bardia-demo/)

## 📸 تصاویر

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home.png" alt="صفحه خانه" width="236" /></td>
    <td align="center"><img src="docs/screenshots/orders.png" alt="صفحه سفارش‌ها" width="236" /></td>
    <td align="center"><img src="docs/screenshots/account.png" alt="صفحه حساب من" width="236" /></td>
    <td align="center"><img src="docs/screenshots/address-sheet.png" alt="باتم‌شیت انتخاب آدرس" width="236" /></td>
  </tr>
  <tr>
    <td align="center">خانه</td>
    <td align="center">سفارش‌ها</td>
    <td align="center">حساب من</td>
    <td align="center">انتخاب آدرس</td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/desktop.jpg" alt="نمای دسکتاپ: چیدمان ریسپانسیو با گرید سه ستونه" width="880" />
</p>
<p align="center"><sub>در دسکتاپ، محتوا در کانتینر وسط‌چین و کارت رستوران‌ها در سه ستون نمایش داده می‌شوند.</sub></p>

## ✨ قابلیت‌ها

- **خانه:** جست‌وجوی زنده بین رستوران‌ها (با نرمال‌سازی «ی/ک» عربی)، فیلتر چهار دسته (لمس دوباره، فیلتر را برمی‌دارد)، بنر ارسال رایگان و حالت «رستورانی پیدا نشد».
- **آدرس:** باتم‌شیت انتخاب، افزودن و حذف آدرس؛ بستن با کلیک بیرون، دکمه بستن و کلید `Escape`.
- **سفارش‌ها:** کارت سفارش فعال با پنج مرحله پیشرفت، اقلام، مبلغ و زمان تخمینی تحویل.
- **حساب من و اطلاعات کاربری:** ویرایش نام و نام خانوادگی؛ دکمه ذخیره فقط بعد از تغییر معتبر فعال می‌شود.
- **شش تم رنگی:** تغییر لحظه‌ای در همه صفحات و کامپوننت‌ها، با ذخیره در `localStorage`.
- **نوار ناوبری شناور:** تب فعال با رنگ تم، نشانگر سفارش فعال و مخفی‌شدن در صفحه اطلاعات کاربری.
- **Toast** اختصاصی به‌جای `alert`، انیمیشن ورود و خروج صفحات و حالت‌های Hover و Active.
- **ریسپانسیو:** موبایل تک‌ستونی، تبلت با گرید دو ستونه و دسکتاپ با کانتینر وسط‌چین و گرید سه ستونه.

## 🎨 تم‌ها

تم‌ها با متغیرهای CSS روی `[data-theme]` تعریف می‌شوند و از نوار بالای اپلیکیشن قابل تغییر هستند.

<img src="docs/screenshots/themes.png" alt="شش تم رنگی: زمردی، نعنایی، زیتونی، جنگلی، لیمویی، یشمی" width="780" />

| تم | مقدار `data-theme` | Primary | Accent |
|---|---|---|---|
| زمردی | `emerald` | `#059669` | `#10b981` |
| نعنایی | `mint` | `#0d9488` | `#14b8a6` |
| زیتونی | `olive` | `#65a30d` | `#84cc16` |
| جنگلی | `forest` | `#166534` | `#22c55e` |
| لیمویی | `lime` | `#15803d` | `#4ade80` |
| یشمی | `jade` | `#065f46` | `#34d399` |

## 🧰 تکنولوژی‌ها

- **HTML5** با ساختار معنایی و `dir="rtl"`
- **Tailwind CSS** از طریق Play CDN (بدون نیاز به بیلد)
- **Vanilla JavaScript** بدون فریم‌ورک و بدون وابستگی
- **CSS Variables** و ویژگی `data-theme` برای سیستم تم
- فونت **وزیرمتن**

## 🚀 اجرا

- **راه ساده:** روی `index.html` دابل‌کلیک کنید تا در مرورگر باز شود.
- **با سرور محلی:**

<div dir="ltr" align="left">

```bash
python -m http.server 8765
# then open http://127.0.0.1:8765 in the browser
```

</div>

> برای بارگذاری Tailwind و فونت وزیرمتن در اولین بازدید به اینترنت نیاز است. عکس‌ها محلی هستند.

## 🌐 انتشار روی GitHub Pages

ورک‌فلوی `.github/workflows/pages.yml` با هر `push` به شاخه `main` سایت را منتشر می‌کند. برای این ریپو یک بار تنظیم انجام شده و سایت در آدرس بالا در دسترس است.

برای استفاده در یک ریپوی جدید:

۱. روی GitHub یک ریپوی **خالی** بسازید (بدون README و بدون فایل‌های اولیه) و پروژه را push کنید:

<div dir="ltr" align="left">

```bash
git remote add origin https://github.com/<username>/alo-bardia-demo.git
git push -u origin main
```

</div>

۲. **GitHub Pages را یک بار فعال کنید:** در **Settings › Pages** قسمت Source را روی **GitHub Actions** بگذارید. تا این کار انجام نشود، اجرای ورک‌فلوی اول با خطای `Failed to create deployment (status: 404)` متوقف می‌شود.

۳. در تب **Actions** اجرای ناموفق را با **Re-run jobs** دوباره اجرا کنید. از آن به بعد هر push خودکار منتشر می‌شود.

> ریپو باید **Public** باشد؛ GitHub Pages برای ریپوی خصوصی فقط در پلن‌های Pro و Team در دسترس است.

<details>
<summary>روش جایگزین بدون GitHub Actions</summary>

اگر ترجیح می‌دهید از اکشن استفاده نشود، فایل `.github/workflows/pages.yml` را حذف کنید و در **Settings › Pages** بخش Source را روی **Deploy from a branch**، شاخه `main` و پوشه `/ (root)` بگذارید. فایل `.nojekyll` باعث می‌شود فایل‌ها بدون پردازش Jekyll منتشر شوند.

</details>

## 📁 ساختار پروژه

<div dir="ltr" align="left">

```text
.
├── index.html
├── styles.css
├── app.js
├── LICENSE
├── assets/
│   └── img/
├── docs/
│   └── screenshots/
└── .github/
    └── workflows/
        └── pages.yml
```

</div>

| فایل | نقش |
|---|---|
| `index.html` | مارک‌آپ کامل صفحات و قالب‌های کارت و ردیف با `data-tpl` |
| `styles.css` | متغیرهای شش تم، کانتینر و چیدمان ریسپانسیو، انیمیشن‌ها و باتم‌شیت |
| `app.js` | State مرکزی، ذخیره‌سازی، توابع رندر و جدول اکشن‌ها |
| `assets/img/` | عکس رستوران‌ها و تصویر جایگزین |
| `docs/screenshots/` | تصاویر همین README |
| `.github/workflows/pages.yml` | انتشار خودکار روی GitHub Pages |
| `LICENSE` | لایسنس MIT برای کد پروژه |

## 🧠 نحوه کار کد

- **State مرکزی:** یک شیء `state` واحد منبع حقیقت است (بخش ۳ در `app.js`). هر تغییر از طریق توابع رندر (بخش ۶) به رابط کاربری منعکس می‌شود.
- **قالب‌ها:** نمونه‌های اولیه کارت رستوران، ردیف آدرس و ردیف آیتم سفارش در HTML با `data-tpl` مشخص شده‌اند. لیست‌ها با `cloneNode` از همین قالب‌ها ساخته می‌شوند و فیلدها با `data-f` پر می‌شوند؛ بدون تکرار مارک‌آپ.
- **اکشن‌ها:** همه دکمه‌ها `data-action` دارند و در یک جدول مرکزی (بخش ۹) به تابع مربوطه وصل می‌شوند. هیچ `onclick` داخل HTML وجود ندارد.
- **اعداد فارسی:** داده‌ها به‌صورت عدد ذخیره می‌شوند و فقط هنگام نمایش به ارقام فارسی با جداکننده هزارگان تبدیل می‌شوند.
- **چیدمان:** هر بخش صفحه داخل کانتینر وسط‌چین قرار می‌گیرد (`styles.css`، بخش ۵). لیست رستوران‌ها در موبایل تک‌ستونی، در تبلت دو ستونه و در دسکتاپ سه ستونه است.

## 💾 ذخیره‌سازی

کلید `food-app-demo:v1` در `localStorage` شامل `theme`، `user` و `addresses` است و پس از Refresh بازیابی می‌شود. صفحه فعلی، متن جست‌وجو و فیلتر دسته فقط در همان جلسه می‌مانند.

برای بازگشت به حالت اولیه، این کلید را از **DevTools › Application › Local Storage** حذف کنید.

## 📱 رفتار در اندازه‌های مختلف

| بازه | رفتار |
|---|---|
| موبایل (کمتر از ۷۶۸px) | تک‌ستونی، تمام‌عرض صفحه، بدون سرریز افقی |
| تبلت (۷۶۸ تا ۱۰۲۳px) | کانتینر وسط‌چین، کارت رستوران‌ها دو ستونه، دسته‌ها با اندازه ثابت در وسط |
| دسکتاپ (۱۰۲۴px و بیشتر) | کانتینر وسط‌چین با حداکثر عرض ۱۱۲۰px و کارت رستوران‌ها سه ستونه؛ صفحات سفارش، حساب و اطلاعات کاربری در ستون ۶۴۰px |

## ⌨️ دسترس‌پذیری

- `role="dialog"` و `aria-modal` برای باتم‌شیت، نگه‌داشتن فوکوس داخل آن و بازگشت فوکوس پس از بستن
- فعال‌سازی کارت‌ها با کلیدهای `Enter` و `Space`
- `aria-pressed` برای دسته‌ها و تم‌ها، `aria-current` برای تب فعال و مرحله سفارش، `aria-live` برای Toast
- رعایت `prefers-reduced-motion`

## 🖼️ اعتبار تصاویر

عکس رستوران‌ها از Wikimedia Commons با لایسنس آزاد گرفته و به مربع ۴۸۰px برش خورده‌اند:

| فایل | فایل اصلی | عکاس | لایسنس |
|---|---|---|---|
| `dig-dolbar.jpg` | [Gondi, Ghormeh Sabzi and Sabzi Khordan.jpg](https://commons.wikimedia.org/wiki/File:Gondi,_Ghormeh_Sabzi_and_Sabzi_Khordan.jpg) | Nizzan Cohen | CC BY 4.0 |
| `faib.jpg` | [Persische Küche Hauptspeisen.jpg](https://commons.wikimedia.org/wiki/File:Persische_K%C3%BCche_Hauptspeisen.jpg) | Alice Wiegand | CC BY-SA 4.0 |
| `kebab-haj-reza.jpg` | [Kabab koobideh bbq persian food.jpg](https://commons.wikimedia.org/wiki/File:Kabab_koobideh_bbq_persian_food.jpg) | Amin | CC BY-SA 4.0 |
| `chelo-kebab-bistoon.jpg` | [Chelo Kabab Soltani Berlin Kourosh.jpg](https://commons.wikimedia.org/wiki/File:Chelo_Kabab_Soltani_Berlin_Kourosh.jpg) | Benreis | CC BY 3.0 |
| `pizza-napoli.jpg` | [Pizza-napoletana.jpg](https://commons.wikimedia.org/wiki/File:Pizza-napoletana.jpg) | Fabryx98 | CC BY-SA 4.0 |
| `pizza-padshah.jpg` | [Pepperoni Pizza from Fellini’s Pizza.jpg](https://commons.wikimedia.org/wiki/File:Pepperoni_Pizza_from_Fellini%E2%80%99s_Pizza.jpg) | BullDawg2021 | CC BY 4.0 |
| `burgertoon.jpg` | [Cheeseburger and fries 2.jpg](https://commons.wikimedia.org/wiki/File:Cheeseburger_and_fries_2.jpg) | Kurtkaiser | CC0 |
| `safari-traditional.jpg` | [Baghala polo.jpg](https://commons.wikimedia.org/wiki/File:Baghala_polo.jpg) | مانفی | CC BY-SA 4.0 |

فایل‌های CC BY-SA به‌صورت برش‌خورده (اثر اقتباسی) تحت همان لایسنس منتشر می‌شوند.

## 📄 لایسنس

کد این پروژه تحت لایسنس **MIT** منتشر شده است؛ متن کامل در فایل [LICENSE](LICENSE) آمده است.

تصاویر پوشه `assets/img` از این لایسنس مستثنا هستند و تابع لایسنس‌های جدول بالا (‏CC BY، CC BY-SA و CC0) هستند.

</div>
