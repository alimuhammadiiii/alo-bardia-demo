/* ==========================================================================
   پنل مدیریت فروشگاه — مسیریاب (Hash Router)
   --------------------------------------------------------------------------
   مسیرها با #/ نوشته می‌شوند؛ دکمه‌ی بازگشت مرورگر، Refresh و لینک مستقیم کار می‌کنند.
   هر صفحه: { id, title (رشته یا تابع), nav, actions: {data-action → تابع},
              beforeLeave (اختیاری، برای فرم‌های ذخیره‌نشده), mount(root, params) → cleanup }
   اکشن‌ها به‌صورت مرکزی از data-action پیدا و اجرا می‌شوند (مثل اپلیکیشن مشتری).
   ========================================================================== */
(function () {
    'use strict';
    MA.router = (function () {
        const routes = [];
        let current = null;
        let cleanup = null;
        let view = null;

        /* ---------- تعریف و تطبیق مسیرها ---------- */

        function add(pattern, page) {
            routes.push({ parts: pattern.split('/').filter(Boolean), page: page });
        }

        function parse(hash) {
            const raw = String(hash || '').replace(/^#\/?/, '');
            const pair = raw.split('?');
            const params = {};
            if (pair[1]) {
                pair[1].split('&').forEach(item => {
                    const kv = item.split('=');
                    if (kv[0]) params[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || '');
                });
            }
            return { parts: pair[0].split('/').filter(Boolean), params: params };
        }

        function match(parts, params) {
            for (let i = 0; i < routes.length; i++) {
                const route = routes[i];
                if (route.parts.length !== parts.length) continue;
                const values = Object.assign({}, params);
                let ok = true;
                route.parts.forEach((part, index) => {
                    if (part.charAt(0) === ':') values[part.slice(1)] = decodeURIComponent(parts[index]);
                    else if (part !== parts[index]) ok = false;
                });
                if (ok) return { page: route.page, params: values };
            }
            return null;
        }

        /* ---------- اجرای مسیر ---------- */

        function toCamel(name) {
            return String(name).replace(/-([a-z])/g, (match, letter) => letter.toUpperCase());
        }

        function mount(key, page, params) {
            if (cleanup) {
                try { cleanup(); } catch (error) { console.error('[page cleanup]', error); }
                cleanup = null;
            }
            MA.ui.closeLayers();
            MA.ui.closePops();
            MA.layout.closeNav();
            view.innerHTML = '';
            current = { key: key, page: page, params: params, hash: location.hash };
            const title = typeof page.title === 'function' ? page.title(params) : page.title;
            MA.layout.setActive(page.nav || key, title);
            document.title = title + ' | ' + MA.store.state.store.name;
            window.scrollTo(0, 0);
            cleanup = page.mount(view, params) || null;
            MA.layout.refresh();
        }

        async function run() {
            const root = document.documentElement;
            // صفحه‌ی فعلی اجازه‌ی خروج می‌دهد؟ (فرم با تغییرات ذخیره‌نشده)
            if (current && typeof current.page.beforeLeave === 'function') {
                let allowed = true;
                try { allowed = await current.page.beforeLeave(); } catch (error) { console.error('[beforeLeave]', error); }
                if (allowed === false) {
                    // نشانی به مسیر قبلی برمی‌گردد و صفحه بدون تغییر می‌ماند.
                    // اگر کاربر با دکمه‌ی بازگشت مرورگر آمده باشد جلو می‌رویم؛ وگرنه (ناوبری درون برنامه) عقب.
                    const type = window.navigation && navigation.activation ? navigation.activation.navigationType : 'push';
                    if (type === 'traverse') history.forward();
                    else if (history.length > 1) history.back();
                    setTimeout(() => { if (location.hash !== current.hash) history.replaceState(null, '', current.hash); }, 350);
                    return;
                }
            }
            if (!MA.store.session.ok()) {
                root.setAttribute('data-auth', '0');
                if (!current || current.key !== 'login') mount('login', MA.pages.login, {});
                return;
            }
            root.setAttribute('data-auth', '1');
            const parsed = parse(location.hash);
            if (!parsed.parts.length) {
                history.replaceState(null, '', '#/dashboard');
                return run();
            }
            const found = match(parsed.parts, parsed.params) || { page: MA.pages.notFound, params: {} };
            mount(found.page.id, found.page, found.params);
        }

        function onHashChange() {
            // بازگشت به همین مسیر پس از لغو خروج: صفحه همین است، دوباره ساخته نمی‌شود
            if (current && location.hash === current.hash) return;
            run();
        }

        /** رفتن به یک مسیر (با گارد خروج) */
        function go(path) {
            const hash = path.charAt(0) === '#' ? path : '#' + path;
            if (location.hash === hash) { run(); return; }
            location.hash = hash.slice(1);
        }

        /* ---------- اکشن‌های سراسری مسیریاب ---------- */

        const actions = {
            go: trigger => go(trigger.dataset.to || '#/dashboard'),
            back: () => { if (history.length > 1) history.back(); else go('#/dashboard'); },
        };

        /* ---------- رویدادهای سراسری ---------- */

        /** پیدا کردن اکشن: اول اکشن‌های خودِ مسیریاب، بعد صفحه، پوسته، فیش و رابط کاربری.
         *  کلیدها می‌توانند camelCase یا kebab-case باشند. */
        function lookup(name, raw) {
            const tables = [actions, current && current.page.actions, MA.layout && MA.layout.actions, MA.receipt && MA.receipt.actions, MA.ui && MA.ui.actions];
            for (let i = 0; i < tables.length; i++) {
                const table = tables[i];
                if (!table) continue;
                if (table[name]) return table[name];
                if (raw && table[raw]) return table[raw];
            }
            return null;
        }

        function dispatch(event) {
            const target = event.target instanceof Element ? event.target : null;
            const trigger = target ? target.closest('[data-action]') : null;
            if (!trigger || trigger.disabled) return;
            const raw = trigger.dataset.action;
            const handler = lookup(toCamel(raw), raw);
            if (!handler) return;
            if (trigger.tagName === 'A' && !trigger.getAttribute('href')) event.preventDefault();
            handler(trigger, event);
        }

        /** فعال‌سازی عناصر قابل کلیک غیر دکمه‌ای (ردیف جدول، کارت) با کلید Enter و Space */
        function onKeyDown(event) {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            const target = event.target;
            if (!(target instanceof Element) || !target.hasAttribute('data-action')) return;
            const tag = target.tagName;
            if (tag === 'BUTTON' || tag === 'A' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || tag === 'LABEL') return;
            event.preventDefault();
            dispatch(event);
        }

        /** بخش‌های مسیر فعلی، مثل ['menu', 'categories'] */
        function path() {
            return parse(location.hash).parts;
        }

        function start() {
            view = MA.U.byId('view');
            document.addEventListener('click', dispatch);
            document.addEventListener('keydown', onKeyDown);
            window.addEventListener('hashchange', onHashChange);
            run();
        }

        return { add: add, start: start, go: go, run: run, path: path, current: function () { return current; } };
    })();
})();
