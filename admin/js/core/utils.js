/* ==========================================================================
   پنل مدیریت فروشگاه — ابزارهای مشترک
   --------------------------------------------------------------------------
   ۱) اعداد و مبالغ (ارقام فارسی)
   ۲) تاریخ و زمان شمسی
   ۳) متن و HTML
   ۴) متفرقه (شناسه، debounce، تلفن، کلیپ‌بورد)
   ========================================================================== */
(function () {
    'use strict';
    MA.U = (function () {
        const FA = '۰۱۲۳۴۵۶۷۸۹';
        const AR = '٠١٢٣٤٥٦٧٨٩';
        const DAY_MS = 86400000;

        /* ---------- ۱) اعداد و مبالغ ---------- */

        /** تبدیل ارقام انگلیسی به فارسی */
        function faDigits(value) {
            return String(value).replace(/\d/g, digit => FA[Number(digit)]);
        }

        /** تبدیل ارقام فارسی و عربی به انگلیسی */
        function enDigits(value) {
            return String(value == null ? '' : value)
                .replace(/[۰-۹]/g, digit => FA.indexOf(digit))
                .replace(/[٠-٩]/g, digit => AR.indexOf(digit));
        }

        const numberFormat = new Intl.NumberFormat('en-US');

        /** مبلغ با جداکننده هزارگان و ارقام فارسی، مثل ۴۲,۸۰۰ */
        function price(value) {
            return faDigits(numberFormat.format(Math.round(Number(value) || 0)));
        }

        /** مبلغ همراه با واحد پول */
        function toman(value) {
            return price(value) + ' ' + MA.config.currency;
        }

        /** استخراج عدد از ورودی کاربر (ارقام فارسی، جداکننده هزارگان و فاصله را نادیده می‌گیرد) */
        function num(value) {
            const parsed = parseFloat(enDigits(String(value == null ? '' : value)).replace(/[,\s٬]/g, ''));
            return Number.isFinite(parsed) ? parsed : null;
        }

        /** درصد با ارقام فارسی، مثل ۱۲٫۵٪ */
        function pct(value) {
            const rounded = Math.round((Number(value) || 0) * 10) / 10;
            return faDigits(rounded.toLocaleString('en-US')) + '٪';
        }

        /** درصد با علامت (+ / −)؛ همیشه در یک بلوک چپ‌به‌راست تا علامت و عدد جابه‌جا نشوند */
        function signedPct(value) {
            const v = Number(value) || 0;
            const sign = v > 0 ? '+' : v < 0 ? '−' : '';
            return '<bdi class="ltr">' + sign + pct(Math.abs(v)) + '</bdi>';
        }

        /** «از ۱۸۵,۰۰۰ تومان» یا قیمت معمولی */
        function priceLabel(product) {
            if (product.variants && product.variants.length) return 'از ' + toman(Math.min.apply(null, product.variants.map(v => v.price)));
            return toman(product.price);
        }

        /* ---------- ۲) تاریخ و زمان (تقویم شمسی) ---------- */

        function safe(make, fallback) {
            try { return make(); } catch (error) { return fallback; }
        }

        const dfTime = safe(() => new Intl.DateTimeFormat('fa-IR', { hour: '2-digit', minute: '2-digit' }), { format: d => d.getHours() + ':' + d.getMinutes() });
        const dfDay = safe(() => new Intl.DateTimeFormat('fa-IR', { day: 'numeric', month: 'long' }), { format: d => d.getDate() + '' });
        const dfDayWeek = safe(() => new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long' }), { format: d => d.getDate() + '' });
        const dfFull = safe(() => new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' }), { format: d => d.getFullYear() + '' });
        const dfLong = safe(() => new Intl.DateTimeFormat('fa-IR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), { format: d => d.getFullYear() + '' });
        const dfMonth = safe(() => new Intl.DateTimeFormat('fa-IR', { month: 'long', year: 'numeric' }), { format: d => d.getFullYear() + '' });
        const jParts = safe(() => new Intl.DateTimeFormat('en-US-u-ca-persian', { year: 'numeric', month: '2-digit', day: '2-digit' }), null);

        /** کلید روز شمسی مثل 1405-10-03 (برای گروه‌بندی و مقایسه روزها) */
        function dayKey(ts) {
            if (!jParts) {
                const d = new Date(ts);
                return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
            }
            const parts = {};
            jParts.formatToParts(new Date(ts)).forEach(part => { parts[part.type] = part.value; });
            return parts.year + '-' + parts.month + '-' + parts.day;
        }

        const fmtTime = ts => faDigits(dfTime.format(ts));
        const fmtDate = ts => dfDay.format(ts);
        const fmtDateYear = ts => dfFull.format(ts);
        const fmtLong = ts => dfLong.format(ts);
        const fmtDateTime = ts => dfDay.format(ts) + '، ' + fmtTime(ts);
        const fmtMonth = ts => dfMonth.format(ts);

        /** «۱۱:۰۰ تا ۱۵:۳۰» */
        function fmtTimeRange(open, close) {
            return faDigits(open) + ' تا ' + faDigits(close);
        }

        /** روزهای هفته؛ اندیس ۰ = شنبه */
        const WEEK_DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'];

        /** شماره روز هفته به سبک ایرانی: شنبه = ۰ … جمعه = ۶ */
        function persianDay(date) {
            return (date.getDay() + 1) % 7;
        }

        function startOfDay(ts) {
            const d = new Date(ts);
            d.setHours(0, 0, 0, 0);
            return d.getTime();
        }

        /** شروع هفته (شنبه) */
        function startOfWeek(ts) {
            const d = new Date(startOfDay(ts));
            d.setDate(d.getDate() - persianDay(d));
            return d.getTime();
        }

        /** شروع ماه شمسی: از امروز به عقب برمی‌گردیم تا ماه عوض شود */
        function startOfMonth(ts) {
            let x = startOfDay(ts);
            const month = dayKey(x).slice(0, 7);
            for (let i = 0; i < 32; i++) {
                const d = new Date(x);
                d.setDate(d.getDate() - 1);
                if (dayKey(d).slice(0, 7) !== month) break;
                x = d.getTime();
            }
            return x;
        }

        /** افزودن روز به تاریخ با حفظ ساعت محلی (مقاوم در برابر تغییر ساعت) */
        function addDays(ts, days) {
            const d = new Date(ts);
            d.setDate(d.getDate() + days);
            return d.getTime();
        }

        function addMinutes(ts, minutes) {
            return ts + minutes * 60000;
        }

        /** تعداد روز بین دو تاریخ (تقویمی) */
        function daysBetween(a, b) {
            return Math.round((startOfDay(b) - startOfDay(a)) / DAY_MS);
        }

        function minutesText(minutes) {
            const min = Math.round(minutes);
            if (min < 1) return 'کمتر از ۱ دقیقه';
            if (min < 60) return faDigits(min) + ' دقیقه';
            const hours = Math.floor(min / 60);
            const rest = min % 60;
            return faDigits(hours) + ' ساعت' + (rest ? ' و ' + faDigits(rest) + ' دقیقه' : '');
        }

        /** زمان نسبی: «همین حالا»، «۴ دقیقه پیش» */
        function ago(ts, now) {
            const diff = (now || Date.now()) - ts;
            if (diff < 45000) return 'همین حالا';
            if (diff < 0) return 'لحظاتی پیش';
            return minutesText(diff / 60000) + ' پیش';
        }

        /* ---------- ۳) متن و HTML ---------- */

        /** escape برای درج متن کاربر در HTML (متن و مقدار ویژگی) */
        function esc(value) {
            const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
            return String(value == null ? '' : value).replace(/[&<>"']/g, char => map[char]);
        }

        /** نرمال‌سازی متن فارسی برای جست‌وجو (ی/ک عربی، ارقام، نیم‌فاصله) */
        function normalizeFa(value) {
            return enDigits(value)
                .toLowerCase()
                .replace(/[يى]/g, 'ی')
                .replace(/ك/g, 'ک')
                .replace(/[\u064B-\u065F]/g, '')
                .replace(/\u200c/g, ' ')
                .replace(/\s+/g, ' ')
                .trim();
        }

        /** حروف اول نام برای آواتار */
        function initials(name) {
            const parts = String(name || '').trim().split(/\s+/).filter(Boolean);
            if (!parts.length) return '؟';
            if (parts.length === 1) return parts[0].slice(0, 2);
            return parts[0].charAt(0) + parts[1].charAt(0);
        }

        function truncate(text, max) {
            const value = String(text || '');
            return value.length > max ? value.slice(0, max - 1) + '…' : value;
        }

        /* ---------- ۴) متفرقه ---------- */

        /** شناسه یکتا */
        function uid(prefix) {
            const random = window.crypto && typeof window.crypto.randomUUID === 'function'
                ? window.crypto.randomUUID()
                : Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
            return (prefix || 'id') + '-' + random;
        }

        function debounce(fn, ms) {
            let timer = null;
            return function () {
                const args = arguments, ctx = this;
                clearTimeout(timer);
                timer = setTimeout(() => fn.apply(ctx, args), ms);
            };
        }

        function clamp(value, min, max) {
            return Math.min(max, Math.max(min, value));
        }

        function sum(array, fn) {
            return array.reduce((acc, item) => acc + (fn ? fn(item) : item), 0);
        }

        /** ساخت عنصر از رشته HTML */
        function el(html) {
            const template = document.createElement('template');
            template.innerHTML = html.trim();
            return template.content.firstElementChild;
        }

        function byId(id) {
            return document.getElementById(id);
        }

        /** نرمال‌سازی شماره تلفن به قالب 09xxxxxxxxx */
        function normPhone(value) {
            let text = enDigits(value).replace(/[^\d+]/g, '');
            if (text.startsWith('+98')) text = '0' + text.slice(3);
            else if (text.startsWith('0098')) text = '0' + text.slice(4);
            else if (text.startsWith('98') && text.length === 12) text = '0' + text.slice(2);
            else if (text.startsWith('9') && text.length === 10) text = '0' + text;
            return text;
        }

        function isValidPhone(value) {
            return /^09\d{9}$/.test(value);
        }

        function telHref(phone) {
            const normalized = normPhone(phone);
            return 'tel:+' + (normalized.startsWith('0') ? '98' + normalized.slice(1) : normalized);
        }

        /** متن چپ‌به‌راست (شماره تلفن، کد) داخل صفحه راست‌به‌چپ */
        function ltr(text) {
            return '<bdi class="ltr">' + esc(text) + '</bdi>';
        }

        function copyText(text) {
            if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
            return new Promise((resolve, reject) => {
                const area = document.createElement('textarea');
                area.value = text;
                area.setAttribute('readonly', '');
                area.style.position = 'fixed';
                area.style.opacity = '0';
                document.body.appendChild(area);
                area.select();
                try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); } catch (error) { reject(error); } finally { area.remove(); }
            });
        }

        function prefersReducedMotion() {
            return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
        }

        return {
            faDigits: faDigits, enDigits: enDigits, price: price, toman: toman, num: num, pct: pct, signedPct: signedPct, priceLabel: priceLabel,
            dayKey: dayKey, WEEK_DAYS: WEEK_DAYS, persianDay: persianDay,
            fmtTime: fmtTime, fmtDate: fmtDate, fmtDateYear: fmtDateYear, fmtLong: fmtLong, fmtDateTime: fmtDateTime, fmtMonth: fmtMonth, fmtTimeRange: fmtTimeRange,
            startOfDay: startOfDay, startOfWeek: startOfWeek, startOfMonth: startOfMonth, addDays: addDays, addMinutes: addMinutes,
            daysBetween: daysBetween, minutesText: minutesText, ago: ago,
            esc: esc, normalizeFa: normalizeFa, initials: initials, truncate: truncate,
            uid: uid, debounce: debounce, clamp: clamp, sum: sum, el: el, byId: byId,
            normPhone: normPhone, isValidPhone: isValidPhone, telHref: telHref, ltr: ltr, copyText: copyText, prefersReducedMotion: prefersReducedMotion,
        };
    })();
})();
