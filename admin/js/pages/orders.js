/* ==========================================================================
   پنل مدیریت فروشگاه — مدیریت سفارش‌ها (لیست)
   --------------------------------------------------------------------------
   جست‌وجو (شماره، نام مشتری، موبایل)، تب‌های وضعیت با شمارنده، فیلتر شعبه/نوع/
   بازه‌ی زمانی، صفحه‌بندی. جدول در تبلت و دسکتاپ، کارت در موبایل.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.orders = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const S = MA.orderStatus;
        const ui = MA.ui;
        const F = MA.form;
        const I = (name, cls) => MA.icons.icon(name, cls);

        const PAGE = MA.config.pageSize;
        const PERIODS = [['all', 'همه‌ی زمان‌ها'], ['today', 'امروز'], ['yesterday', 'دیروز'], ['week', 'هفته جاری'], ['month', 'ماه جاری']];
        const CLEAN = { q: '', status: 'all', branchId: 'all', type: 'all', period: 'all' };

        let rootEl = null;
        let results = null;
        let tabsEl = null;
        let filters = Object.assign({}, CLEAN);
        let page = 1;

        /* ---------- کمکی‌ها ---------- */

        function when(ts) {
            const now = Date.now();
            const today = U.startOfDay(now);
            if (ts >= today) return 'امروز، ' + U.fmtTime(ts);
            if (ts >= U.addDays(today, -1)) return 'دیروز، ' + U.fmtTime(ts);
            return U.fmtDateTime(ts);
        }

        function isFiltered() {
            return filters.q || filters.status !== 'all' || filters.branchId !== 'all' || filters.type !== 'all' || filters.period !== 'all';
        }

        /** فیلتر کامل بدون وضعیت؛ extra وضعیت را بازنویسی می‌کند */
        function query(extra) {
            return M.filterOrders(MA.store.state, Object.assign({
                q: filters.q,
                branchId: filters.branchId,
                type: filters.type,
                range: filters.period !== 'all' ? M.range(filters.period) : null,
            }, extra || {}));
        }

        function thumb(product) {
            const category = product ? MA.store.state.categories.find(c => c.id === product.categoryId) : null;
            if (product && product.image) return '<img src="' + U.esc(product.image) + '" alt="" class="thumb thumb-sm" loading="lazy">';
            return '<span class="thumb thumb-sm img-tile">' + (category ? category.emoji : '🍽️') + '</span>';
        }

        /* ---------- اجزای صفحه ---------- */

        function toolbarHtml() {
            const state = MA.store.state;
            return '<div class="toolbar card p-3 md:p-4">' +
                '<div class="toolbar-row">' +
                '<div class="search grow">' + I('search') +
                '<input type="search" id="order-q" class="input" placeholder="جست‌وجوی شماره سفارش، نام مشتری یا موبایل…" aria-label="جست‌وجوی سفارش" autocomplete="off">' +
                '</div>' +
                F.select({ name: 'branchId', value: filters.branchId, className: 'w-auto', ariaLabel: 'فیلتر شعبه', options: [{ value: 'all', label: 'همه‌ی شعب' }].concat(M.activeBranches(state).map(b => ({ value: b.id, label: b.name }))) }) +
                F.select({ name: 'type', value: filters.type, className: 'w-auto', ariaLabel: 'فیلتر نوع سفارش', options: [{ value: 'all', label: 'همه‌ی انواع' }, { value: 'delivery', label: 'ارسال' }, { value: 'pickup', label: 'دریافت حضوری' }] }) +
                F.select({ name: 'period', value: filters.period, className: 'w-auto', ariaLabel: 'فیلتر بازه‌ی زمانی', options: PERIODS.map(p => ({ value: p[0], label: p[1] })) }) +
                '</div>' +
                '<div class="tabs" role="tablist" aria-label="وضعیت سفارش" data-tabs></div>' +
                '</div>';
        }

        function renderTabs() {
            const list = query({ status: '' });
            const counts = { all: list.length };
            list.forEach(order => { counts[order.status] = (counts[order.status] || 0) + 1; });
            // ترتیب تب‌ها مطابق جریان واقعی سفارش؛ «رد شده» در انتها
            const tabs = [{ key: 'all', label: 'همه' }].concat(['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered', 'rejected'].map(key => ({ key: key, label: S.LABELS[key] })));
            tabsEl.innerHTML = tabs.map(tab =>
                '<button type="button" class="tab" role="tab" data-action="filter-status" data-status="' + tab.key + '" aria-selected="' + (filters.status === tab.key) + '">' +
                tab.label + ' <span class="tab-count">' + U.faDigits(counts[tab.key] || 0) + '</span></button>'
            ).join('');
        }

        function renderResults() {
            const state = MA.store.state;
            const list = query({ status: filters.status === 'all' ? '' : filters.status });
            const pages = Math.max(1, Math.ceil(list.length / PAGE));
            page = U.clamp(page, 1, pages);
            const slice = list.slice((page - 1) * PAGE, page * PAGE);
            const from = list.length ? (page - 1) * PAGE + 1 : 0;
            const to = from + slice.length - (slice.length ? 1 : 0);
            const valid = slice.filter(order => order.status !== 'rejected');

            const summary =
                '<div class="flex items-center justify-between gap-3 flex-wrap mb-3">' +
                '<p class="text-sm muted">نمایش <b class="text-[var(--text)] tnum">' + U.faDigits(from) + ' تا ' + U.faDigits(to) + '</b> از <b class="text-[var(--text)] tnum">' + U.faDigits(list.length) + '</b> سفارش' +
                (valid.length ? ' — مجموع این صفحه: <b class="text-[var(--text)] tnum">' + U.toman(U.sum(valid, o => o.total)) + '</b>' : '') +
                '</p>' +
                (isFiltered() ? '<button type="button" class="btn btn-ghost btn-sm" data-action="clear-filters">' + I('close') + 'پاک کردن فیلترها</button>' : '') +
                '</div>';

            if (!slice.length) {
                results.innerHTML = summary + '<div class="card">' + ui.empty({
                    icon: isFiltered() ? 'search' : 'orders',
                    title: isFiltered() ? 'سفارشی با این فیلترها پیدا نشد' : 'سفارشی ثبت نشده است',
                    text: isFiltered() ? 'عبارت جست‌وجو یا فیلترها را تغییر دهید.' : 'با دکمه‌ی «سفارش نمونه» در بالای صفحه می‌توانید یک سفارش جدید ثبت کنید.',
                    action: isFiltered() ? '<button type="button" class="btn btn-secondary mt-2" data-action="clear-filters">نمایش همه‌ی سفارش‌ها</button>' : '',
                }) + '</div>';
                return;
            }

            const rows = slice.map(order => ({
                attrs: 'data-action="open" data-id="' + U.esc(order.id) + '" tabindex="0" role="button" aria-label="جزئیات سفارش ' + U.faDigits(order.code) + '"',
                cells: [
                    '<bdi class="font-bold tnum">#' + U.faDigits(order.code) + '</bdi>',
                    '<span class="cell-prod">' + ui.avatar(order.customerName, 'sm') + '<div><span class="cell-main">' + U.esc(order.customerName) + '</span></div></span>',
                    '<span class="cell-sub">' + U.esc(M.branchName(state, order.branchId)) + '</span>',
                    '<span class="cell-sub nowrap">' + when(order.createdAt) + '</span>',
                    ui.typeChip(order.type),
                    '<span class="cell-sub nowrap">' + S.PAYMENT[order.payment].short + '</span>',
                    '<span class="num font-bold">' + U.toman(order.total) + '</span>',
                    ui.statusBadge(order),
                ],
                card:
                    '<div class="dl-card" data-action="open" data-id="' + U.esc(order.id) + '" tabindex="0" role="button">' +
                    '<div class="dl-card-head"><span class="dl-card-title"><bdi>#' + U.faDigits(order.code) + '</bdi> ' + U.esc(order.customerName) + '</span>' + ui.statusBadge(order) + '</div>' +
                    '<div class="dl-card-row"><span>' + U.esc(M.branchName(state, order.branchId)) + '</span><b>' + U.toman(order.total) + '</b></div>' +
                    '<div class="dl-card-row"><span>' + when(order.createdAt) + '</span><span>' + S.TYPE[order.type].long + '</span></div>' +
                    '</div>',
            }));

            results.innerHTML = summary +
                MA.list.table({
                    columns: [
                        { label: 'شماره' }, { label: 'مشتری' }, { label: 'شعبه', className: 'col-lg' }, { label: 'تاریخ' },
                        { label: 'نوع' }, { label: 'پرداخت', className: 'col-lg' }, { label: 'مبلغ', className: 'num' }, { label: 'وضعیت' },
                    ],
                    rows: rows,
                    className: 'table-compact',
                }) +
                MA.list.pager({
                    page: page, pages: pages,
                    summary: 'صفحه‌ی ' + U.faDigits(page) + ' از ' + U.faDigits(pages),
                });
        }

        /* ---------- اتصال رویدادها ---------- */

        function bind() {
            const search = rootEl.querySelector('#order-q');
            search.addEventListener('input', U.debounce(() => {
                filters.q = search.value.trim();
                page = 1;
                renderTabs();
                renderResults();
            }, 220));

            rootEl.querySelectorAll('select[name]').forEach(select => {
                select.addEventListener('change', () => {
                    filters[select.name] = select.value;
                    page = 1;
                    renderTabs();
                    renderResults();
                });
            });
        }

        function reset() {
            filters = Object.assign({}, CLEAN);
            page = 1;
            const search = rootEl.querySelector('#order-q');
            if (search) search.value = '';
            rootEl.querySelectorAll('select[name]').forEach(select => { select.value = 'all'; });
            renderTabs();
            renderResults();
        }

        function mount(root, params) {
            params = params || {};
            filters = Object.assign({}, CLEAN);
            if (params.status && S.ALL.indexOf(params.status) !== -1) filters.status = params.status;
            page = 1;
            rootEl = root;
            root.innerHTML = '<div class="page">' +
                ui.pageHead({ title: 'مدیریت سفارش‌ها', desc: 'همه‌ی سفارش‌های فروشگاه؛ برای مشاهده‌ی جزئیات و تغییر وضعیت، روی هر سفارش بزنید.' }) +
                toolbarHtml() + '<div data-results></div>' +
                '</div>';
            results = root.querySelector('[data-results]');
            tabsEl = root.querySelector('[data-tabs]');
            bind();
            renderTabs();
            renderResults();
            return MA.store.subscribe(() => { renderTabs(); renderResults(); });
        }

        return {
            id: 'orders',
            title: 'مدیریت سفارش‌ها',
            nav: 'orders',
            mount: mount,
            actions: Object.assign({
                'filter-status': trigger => { filters.status = trigger.dataset.status; page = 1; renderTabs(); renderResults(); },
                page: trigger => {
                    page = Number(trigger.dataset.page) || 1;
                    renderResults();
                    const top = results.getBoundingClientRect().top;
                    if (top < 0 || top > 200) results.scrollIntoView({ block: 'start', behavior: U.prefersReducedMotion() ? 'auto' : 'smooth' });
                },
                'clear-filters': () => reset(),
            }, MA.orderActions.pageActions()),
        };
    })();
})();
