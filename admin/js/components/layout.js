/* ==========================================================================
   پنل مدیریت فروشگاه — پوسته (Layout)
   --------------------------------------------------------------------------
   سایدبار (ثابت / نوار آیکونی / Drawer)، هدر، ناوبری پایین موبایل، اعلان‌ها،
   منوی کاربر، شبیه‌ساز سفارش دمو و صدای اعلان.
   ========================================================================== */
(function () {
    'use strict';
    MA.layout = (function () {
        const U = MA.U;
        const I = (name, cls) => MA.icons.icon(name, cls);
        const cfg = MA.config;

        const NAV = [
            { label: 'عمومی', items: [{ key: 'dashboard', label: 'داشبورد', icon: 'dashboard', href: '#/dashboard' }] },
            {
                label: 'عملیات', items: [
                    { key: 'orders', label: 'سفارش‌ها', icon: 'orders', href: '#/orders', badge: 'orders' },
                    { key: 'menu', label: 'منو و محصولات', icon: 'menu', href: '#/menu' },
                    { key: 'reviews', label: 'نظرات مشتریان', icon: 'reviews', href: '#/reviews' },
                ],
            },
            {
                label: 'فروشگاه', items: [
                    { key: 'branches', label: 'شعب', icon: 'branches', href: '#/branches' },
                    { key: 'hours', label: 'ساعات کاری', icon: 'hours', href: '#/hours' },
                    { key: 'delivery', label: 'ارسال و تحویل', icon: 'delivery', href: '#/delivery' },
                    { key: 'staff', label: 'پرسنل', icon: 'staff', href: '#/staff' },
                ],
            },
            {
                label: 'مالی و تنظیمات', items: [
                    { key: 'reports', label: 'گزارش‌های فروش', icon: 'reports', href: '#/reports' },
                    { key: 'profile', label: 'پروفایل فروشگاه', icon: 'profile', href: '#/profile' },
                    { key: 'print-settings', label: 'چاپ فیش مشتری', icon: 'print', href: '#/print-settings' },
                ],
            },
        ];
        const MOBILE_NAV = ['dashboard', 'orders', 'menu', 'reports'];

        const el = {};
        let pref = {};
        let audio = null;
        let autoTimer = null;
        let autoCount = 0;

        /* ---------- ساخت پوسته ---------- */

        function navItem(item) {
            return '<a class="nav-item" href="' + item.href + '" data-nav="' + item.key + '" title="' + item.label + '">' +
                I(item.icon) + '<span class="nav-label">' + item.label + '</span>' +
                (item.badge ? '<span class="nav-badge" data-badge="' + item.badge + '" hidden></span>' : '') +
                '</a>';
        }

        function brandLogo() {
            const store = MA.store.state.store;
            return '<span class="brand-logo">' + (store.logo ? '<img src="' + store.logo + '" alt="">' : U.esc(store.logoEmoji)) + '</span>';
        }

        function renderShell() {
            el.sidebar.innerHTML =
                '<a class="sidebar-brand" href="#/dashboard" aria-label="داشبورد">' + brandLogo() +
                '<div class="brand-text"><div class="brand-name"></div><div class="brand-sub">' + (cfg.brand ? U.esc(cfg.brand) + ' • ' : '') + U.esc(cfg.appName) + '</div></div></a>' +
                '<nav class="sidebar-nav" aria-label="ناوبری اصلی">' +
                NAV.map(group => '<div class="nav-group-label">' + group.label + '</div>' + group.items.map(navItem).join('')).join('') +
                '</nav>' +
                '<div class="sidebar-foot"><div class="foot-status"></div>' +
                '<div class="foot-user">' + MA.ui.avatar(cfg.demoAccount.name, 'lg') + '<div class="min-w-0"><b>' + U.esc(cfg.demoAccount.name) + '</b><span>' + U.esc(cfg.demoAccount.role) + '</span></div></div>' +
                '</div>';

            el.topbar.innerHTML =
                '<button type="button" class="icon-btn btn-toggle-sidebar" data-action="toggle-nav" aria-label="باز و بسته کردن منو" aria-controls="sidebar">' + I('menuBars') + '</button>' +
                '<div class="topbar-heading"><div class="topbar-title"></div><div class="topbar-sub"></div></div>' +
                '<div class="topbar-tools">' +
                '<button type="button" class="btn btn-secondary btn-sm" data-action="simulate" title="ثبت یک سفارش نمونه‌ی جدید (ابزار دمو)">' + I('sparkles') + '<span class="hidden md:inline">سفارش نمونه</span></button>' +
                '<button type="button" class="icon-btn" data-action="toggle-sound" aria-label="صدای اعلان"></button>' +
                '<button type="button" class="icon-btn" data-action="bell" aria-label="اعلان سفارش‌های جدید" aria-haspopup="menu" aria-expanded="false">' + I('bell') + '<span class="badge-dot" data-badge="pending" hidden></span></button>' +
                '<button type="button" class="icon-btn p-0" data-action="user-menu" aria-label="منوی کاربر" aria-haspopup="menu" aria-expanded="false">' + MA.ui.avatar(cfg.demoAccount.name) + '</button>' +
                '</div>';

            el.mnav.innerHTML = MOBILE_NAV.map(key => {
                const item = NAV.find(group => group.items.some(i => i.key === key)).items.find(i => i.key === key);
                return '<a class="mnav-item" href="' + item.href + '" data-nav="' + item.key + '">' + I(item.icon) + '<span>' + item.label + '</span>' +
                    (item.badge ? '<span class="mnav-badge" data-badge="' + item.badge + '" hidden></span>' : '') + '</a>';
            }).join('') +
            '<button type="button" class="mnav-item" data-action="more">' + I('menuBars') + '<span>بیشتر</span></button>';

            applySidebarMode();
            refresh();
        }

        /* ---------- حالت سایدبار بر اساس اندازه‌ی صفحه ---------- */

        function applySidebarMode() {
            const width = window.innerWidth;
            const open = document.documentElement.getAttribute('data-nav-open') === '1';
            if (width >= 1024) {
                document.documentElement.setAttribute('data-nav-open', '0');
                document.documentElement.setAttribute('data-sidebar', pref.rail ? 'rail' : 'full');
                el.sidebar.classList.toggle('is-rail', Boolean(pref.rail));
                el.sidebar.classList.remove('is-overlay');
            } else {
                document.documentElement.removeAttribute('data-sidebar');
                el.sidebar.classList.toggle('is-rail', width >= 768 && !open);
                el.sidebar.classList.toggle('is-overlay', width >= 768 && open);
            }
        }

        function toggleNav() {
            if (window.innerWidth >= 1024) {
                pref.rail = !pref.rail;
                MA.store.ui.set({ rail: pref.rail });
            } else {
                const open = document.documentElement.getAttribute('data-nav-open') === '1';
                document.documentElement.setAttribute('data-nav-open', open ? '0' : '1');
            }
            applySidebarMode();
        }

        function closeNav() {
            if (document.documentElement.getAttribute('data-nav-open') !== '1') return false;
            document.documentElement.setAttribute('data-nav-open', '0');
            applySidebarMode();
            return true;
        }

        /* ---------- به‌روزرسانی بخش‌های پویا ---------- */

        function setActive(key, title) {
            document.querySelectorAll('[data-nav]').forEach(node => {
                if (node.dataset.nav === key) node.setAttribute('aria-current', 'page');
                else node.removeAttribute('aria-current');
            });
            el.topbar.querySelector('.topbar-title').textContent = title || '';
        }

        function setBadges(count) {
            document.querySelectorAll('[data-badge]').forEach(node => {
                node.hidden = !count;
                node.textContent = U.faDigits(count);
            });
        }

        function refresh() {
            const state = MA.store.state;
            if (!state) return;
            const now = Date.now();
            el.sidebar.querySelector('.brand-name').textContent = state.store.name;
            const logo = el.sidebar.querySelector('.brand-logo');
            if (state.store.logo && !logo.querySelector('img')) logo.innerHTML = '<img src="' + state.store.logo + '" alt="">';
            else if (!state.store.logo && logo.querySelector('img')) logo.textContent = state.store.logoEmoji;

            setBadges(MA.metrics.pending(state).length);

            const main = MA.metrics.activeBranches(state).find(b => b.isMain) || state.branches[0];
            if (main) {
                const status = MA.metrics.branchStatus(state, main, now);
                el.sidebar.querySelector('.foot-status').innerHTML =
                    '<span class="status-pulse ' + (status.open ? 'on' : 'off') + '"></span><span class="min-w-0 truncate">' + U.esc(main.name) + ': <b>' + U.esc(status.label) + '</b></span>';
            }
            el.topbar.querySelector('.topbar-sub').textContent = U.fmtLong(now);
            const soundButton = el.topbar.querySelector('[data-action="toggle-sound"]');
            soundButton.innerHTML = I(state.settings.notifications.sound ? 'sound' : 'mute');
            soundButton.title = state.settings.notifications.sound ? 'صدای اعلان روشن است' : 'صدای اعلان خاموش است';
            soundButton.setAttribute('aria-label', state.settings.notifications.sound ? 'خاموش کردن صدای اعلان' : 'روشن کردن صدای اعلان');
            soundButton.setAttribute('aria-pressed', String(Boolean(state.settings.notifications.sound)));
            syncAuto();
        }

        /* ---------- منوی اعلان‌ها ---------- */

        function openBell(trigger) {
            const state = MA.store.state;
            const now = Date.now();
            const list = MA.metrics.needsAction(state).slice(0, 8);
            const rows = list.map(order =>
                '<button type="button" class="pop-item" data-action="go" data-to="#/orders/' + U.esc(order.id) + '">' +
                MA.ui.avatar(order.customerName, 'sm') +
                '<span class="min-w-0"><span class="cell-main"><bdi>#' + U.faDigits(order.code) + '</bdi> ' + U.esc(order.customerName) + '</span>' +
                '<small>' + U.esc(MA.metrics.branchName(state, order.branchId)) + ' • ' + U.ago(order.createdAt, now) + '</small></span>' +
                '<span class="ms-auto text-end"><b class="nowrap tnum">' + U.toman(order.total) + '</b><br>' + MA.ui.statusBadge(order) + '</span>' +
                '</button>'
            ).join('');
            const html =
                '<div class="pop-head">سفارش‌های نیازمند رسیدگی <span class="faint">(' + U.faDigits(list.length) + ')</span></div>' +
                (list.length
                    ? '<div class="pop-scroll">' + rows + '</div><div class="pop-sep"></div><button type="button" class="pop-item" data-action="go" data-to="#/orders?status=pending">' + I('orders') + 'مشاهده‌ی همه‌ی سفارش‌ها</button>'
                    : '<div class="pop-row faint">همه‌چیز مرتب است؛ سفارشی در انتظار اقدام نیست.</div>');
            MA.ui.pop(trigger, html);
        }

        /* ---------- منوی کاربر ---------- */

        function openUserMenu(trigger) {
            const notifications = MA.store.state.settings.notifications;
            const html =
                '<div class="pop-head"><div>' + U.esc(cfg.demoAccount.name) + '</div><small class="faint">' + U.esc(cfg.demoAccount.role) + ' • <bdi>' + U.esc(cfg.demoAccount.phone) + '</bdi></small></div>' +
                '<div class="pop-sep"></div>' +
                '<button type="button" class="pop-item" data-action="go" data-to="#/profile">' + I('profile') + 'پروفایل فروشگاه</button>' +
                '<button type="button" class="pop-item" data-action="go" data-to="#/print-settings">' + I('print') + 'تنظیمات چاپ فیش</button>' +
                '<div class="pop-sep"></div>' +
                '<div class="pop-row-between"><span class="switch-label">سفارش خودکار دمو</span><label class="switch"><input type="checkbox" data-auto ' + (notifications.autoSimulate ? 'checked' : '') + ' aria-label="سفارش خودکار دمو"><span class="switch-track"><span class="switch-thumb"></span></span></label></div>' +
                '<p class="field-hint px-2">هر یک دقیقه یک سفارش نمونه‌ی جدید ثبت می‌شود؛ حداکثر ' + U.faDigits(cfg.autoSimulate.sessionCap) + ' سفارش در این نشست.</p>' +
                '<div class="pop-sep"></div>' +
                '<a class="pop-item" href="' + cfg.customerAppUrl + '" target="_blank" rel="noopener">' + I('external') + 'مشاهده‌ی اپلیکیشن مشتری</a>' +
                '<button type="button" class="pop-item danger" data-action="reset-demo">' + I('refresh') + 'بازگرداندن داده‌های دمو</button>' +
                '<button type="button" class="pop-item" data-action="logout">' + I('logout') + 'خروج از پنل</button>';
            const node = MA.ui.pop(trigger, html, { sticky: true });
            node.querySelector('[data-auto]').addEventListener('change', event => setAuto(event.target.checked));
        }

        /* ---------- «بیشتر» در موبایل ---------- */

        function openMore() {
            MA.ui.layer({
                kind: 'sheet',
                title: 'همه‌ی بخش‌ها',
                body: '<div class="grid grid-cols-2 gap-2">' + NAV.map(group => group.items.map(item =>
                    '<a class="shortcut" href="' + item.href + '"><span class="flex items-center gap-2 w-full">' + I(item.icon) + item.label + '</span></a>'
                ).join('')).join('') + '</div>',
            });
        }

        /* ---------- شبیه‌ساز سفارش و اعلان ---------- */

        /** صدای کوتاه اعلان با Web Audio (بدون فایل صوتی) */
        function chime() {
            try {
                const Ctx = window.AudioContext || window.webkitAudioContext;
                if (!Ctx) return;
                if (!audio) audio = new Ctx();
                if (audio.state === 'suspended') audio.resume();
                const start = audio.currentTime;
                [[880, 0], [1174.66, 0.16]].forEach(pair => {
                    const oscillator = audio.createOscillator();
                    const gain = audio.createGain();
                    oscillator.type = 'sine';
                    oscillator.frequency.value = pair[0];
                    gain.gain.setValueAtTime(0.0001, start + pair[1]);
                    gain.gain.exponentialRampToValueAtTime(0.22, start + pair[1] + 0.02);
                    gain.gain.exponentialRampToValueAtTime(0.0001, start + pair[1] + 0.42);
                    oscillator.connect(gain);
                    gain.connect(audio.destination);
                    oscillator.start(start + pair[1]);
                    oscillator.stop(start + pair[1] + 0.45);
                });
            } catch (error) { /* پخش صدا در این مرورگر در دسترس نیست */ }
        }

        /** ثبت یک سفارش نمونه‌ی جدید و اعلان آن */
        function simulate(manual) {
            const order = MA.seed.createRandomOrder(MA.store.state, Date.now());
            if (!order) {
                if (manual) MA.ui.toast('شعبه‌ی فعالی با منوی موجود برای ثبت سفارش پیدا نشد', 'warning');
                return null;
            }
            MA.store.commit(state => {
                state.orders.push(order);
                state.meta.nextOrderCode = Math.max(state.meta.nextOrderCode, order.code + 1);
            });
            autoCount++;
            const state = MA.store.state;
            if (state.settings.notifications.sound) chime();
            MA.ui.toast(
                'سفارش جدید ' + U.ltr('#' + U.faDigits(order.code)) + ' — ' + order.customerName + ' (' + MA.metrics.branchName(state, order.branchId) + ')',
                'warning',
                { duration: manual ? 4500 : 8000, action: { label: 'مشاهده', onClick: () => MA.router.go('#/orders/' + order.id) } }
            );
            return order;
        }

        function setAuto(enabled) {
            MA.store.commit(state => { state.settings.notifications.autoSimulate = Boolean(enabled); });
            syncAuto();
            MA.ui.toast(enabled ? 'سفارش خودکار دمو روشن شد' : 'سفارش خودکار دمو خاموش شد', 'info', { duration: 2200 });
        }

        function syncAuto() {
            const enabled = Boolean(MA.store.state && MA.store.state.settings.notifications.autoSimulate);
            clearInterval(autoTimer);
            autoTimer = null;
            if (!enabled) return;
            autoTimer = setInterval(() => {
                if (autoCount >= cfg.autoSimulate.sessionCap || document.hidden) return;
                simulate(false);
            }, cfg.autoSimulate.intervalMs);
        }

        function toggleSound() {
            const enabled = !MA.store.state.settings.notifications.sound;
            MA.store.commit(state => { state.settings.notifications.sound = enabled; });
            refresh();
            MA.ui.toast(enabled ? 'صدای اعلان سفارش جدید روشن شد' : 'صدای اعلان سفارش جدید خاموش شد', 'info', { duration: 2200 });
        }

        /* ---------- حساب و داده‌های دمو ---------- */

        function logout() {
            MA.ui.confirm({ title: 'خروج از پنل', message: 'از حساب نمایشی خارج می‌شوید. برای ورود دوباره از همان حساب دمو استفاده کنید.', confirmText: 'خروج', danger: true })
                .then(ok => { if (ok) { MA.store.session.clear(); MA.router.run(); } });
        }

        function resetDemo() {
            MA.ui.confirm({
                title: 'بازگرداندن داده‌های دمو',
                message: 'سفارش‌ها، منو، شعب، نظرات، پرسنل و تنظیمات به حالت اولیه‌ی دمو برمی‌گردند و همه‌ی تغییرات شما حذف می‌شود. این عمل قابل بازگشت نیست.',
                confirmText: 'بازگرداندن داده‌ها',
                danger: true,
            }).then(ok => {
                if (!ok) return;
                MA.store.reset();
                MA.ui.toast('داده‌های دمو به حالت اولیه برگشت', 'success');
                MA.router.go('#/dashboard');
            });
        }

        /* ---------- اکشن‌های پوسته ---------- */

        const actions = {
            'toggle-nav': () => toggleNav(),
            'close-nav': () => closeNav(),
            bell: trigger => openBell(trigger),
            'user-menu': trigger => openUserMenu(trigger),
            'toggle-sound': () => toggleSound(),
            simulate: () => simulate(true),
            logout: () => logout(),
            'reset-demo': () => resetDemo(),
            more: () => openMore(),
        };

        function init() {
            el.sidebar = U.byId('sidebar');
            el.topbar = U.byId('topbar');
            el.mnav = U.byId('mnav');
            pref = MA.store.ui.get();
            renderShell();
            window.addEventListener('resize', U.debounce(applySidebarMode, 120));
            MA.store.subscribe(() => refresh());
        }

        return {
            init: init, refresh: refresh, setActive: setActive, closeNav: closeNav, simulate: simulate, actions: actions,
            setAuth: function (ok) { document.documentElement.setAttribute('data-auth', ok ? '1' : '0'); },
        };
    })();
})();
