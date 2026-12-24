/* ==========================================================================
   پنل مدیریت فروشگاه — State مرکزی و ذخیره‌سازی
   --------------------------------------------------------------------------
   یک شیء state منبع حقیقت است. هر تغییر از Store.commit می‌گذرد: اعمال، ذخیره در
   localStorage و اطلاع به مشترک‌ها. کلید ذخیره‌سازی جدا از اپلیکیشن مشتری است.
   ========================================================================== */
(function () {
    'use strict';
    MA.store = (function () {
        const cfg = MA.config;
        let state = null;
        let listeners = [];
        let storageWarned = false;

        /* ---------- خواندن و نوشتن امن ---------- */

        function read(key) {
            try {
                return JSON.parse(localStorage.getItem(key) || 'null');
            } catch (error) {
                return null;
            }
        }

        function write(key, value) {
            try {
                localStorage.setItem(key, JSON.stringify(value));
                return true;
            } catch (error) {
                return false;
            }
        }

        function remove(key) {
            try { localStorage.removeItem(key); } catch (error) { /* حافظه در دسترس نیست */ }
        }

        /* ---------- چرخه‌ی حیات ---------- */

        /** بارگذاری داده؛ در نبود یا خرابی داده‌ی ذخیره‌شده، داده‌ی دمو ساخته می‌شود */
        function load(now) {
            now = now || Date.now();
            const saved = read(cfg.storageKey);
            const usable = saved && saved.v === cfg.dataVersion && saved.data && typeof saved.data === 'object' && Array.isArray(saved.data.orders);
            state = usable ? saved.data : MA.seed.build(now);
            MA.seed.retime(state, now);
            save();
            return state;
        }

        function save() {
            const ok = write(cfg.storageKey, { v: cfg.dataVersion, savedAt: Date.now(), data: state });
            if (!ok && !storageWarned) {
                storageWarned = true;
                if (MA.ui) MA.ui.toast('حافظه‌ی مرورگر در دسترس نیست؛ تغییرات فقط در همین صفحه می‌ماند', 'error', { duration: 6000 });
            }
            return ok;
        }

        /** اعمال یک تغییر روی state، ذخیره و اطلاع‌رسانی */
        function commit(mutate) {
            mutate(state);
            save();
            notify();
        }

        function subscribe(listener) {
            listeners.push(listener);
            return function unsubscribe() {
                listeners = listeners.filter(item => item !== listener);
            };
        }

        function notify() {
            listeners.slice().forEach(listener => {
                try { listener(state); } catch (error) { console.error('[store listener]', error); }
            });
        }

        /** بازگرداندن همه‌ی داده‌ها به حالت اولیه‌ی دمو */
        function reset(now) {
            state = MA.seed.build(now);
            save();
            notify();
            return state;
        }

        /* ---------- نشست ورود و ترجیح‌های رابط کاربری ---------- */

        const session = {
            ok: function () { return read(cfg.sessionKey) === true; },
            set: function () { write(cfg.sessionKey, true); },
            clear: function () { remove(cfg.sessionKey); },
        };

        const ui = {
            get: function () { const saved = read(cfg.uiKey); return saved && typeof saved === 'object' ? saved : {}; },
            set: function (patch) { write(cfg.uiKey, Object.assign({}, ui.get(), patch)); },
        };

        return {
            get state() { return state; },
            load: load, commit: commit, subscribe: subscribe, reset: reset,
            session: session, ui: ui,
        };
    })();
})();
