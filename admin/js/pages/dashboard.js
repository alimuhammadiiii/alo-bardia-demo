/* ==========================================================================
   پنل مدیریت فروشگاه — داشبورد
   --------------------------------------------------------------------------
   کارت‌های آماری، جدول فروش به تفکیک ساعت/روز، سفارش‌های نیازمند رسیدگی،
   آخرین سفارش‌ها، محصولات پرفروش، عملکرد شعب و میانبرها. فقط آمار عددی.
   با هر تغییر در داده‌ها (مثل شبیه‌ساز سفارش) صفحه به‌روز می‌شود.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.dashboard = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const S = MA.orderStatus;
        const ui = MA.ui;
        const I = (name, cls) => MA.icons.icon(name, cls);

        const RANGES = [['today', 'امروز'], ['week', 'هفته جاری'], ['month', 'ماه جاری']];
        const SHORT_ACTION = { confirm: 'تأیید', prepare: 'شروع آماده‌سازی' };

        let box = null;
        let rangeKey = 'today';

        /* ---------- اجزای صفحه ---------- */

        function head(title, sub, extra) {
            return '<div class="card-h"><div class="min-w-0"><h2 class="card-title">' + title + '</h2>' + (sub ? '<span class="card-sub block">' + sub + '</span>' : '') + '</div>' + (extra || '') + '</div>';
        }

        function compare(current, before, label) {
            return (label ? '<span class="faint">' + label + '</span> ' : '') + ui.delta(M.change(current, before));
        }

        function rangeSwitch() {
            return '<div class="seg seg-primary" role="group" aria-label="بازه‌ی زمانی داشبورد">' +
                RANGES.map(item => '<button type="button" data-action="range" data-range="' + item[0] + '" aria-pressed="' + (item[0] === rangeKey) + '">' + item[1] + '</button>').join('') +
                '</div>';
        }

        /** سفارش‌های نیازمند رسیدگی با اقدام سریع */
        function actionCard(list) {
            const body = list.length
                ? '<div class="mini-list">' + list.slice(0, 6).map(order => {
                    const primary = S.actions(order).find(action => action.kind !== 'danger');
                    return '<div class="mini-item">' + ui.avatar(order.customerName, 'sm') +
                        '<div class="grow"><button type="button" class="link text-sm block max-w-full truncate" data-action="open" data-id="' + U.esc(order.id) + '">' +
                        '<bdi>#' + U.faDigits(order.code) + '</bdi> ' + U.esc(order.customerName) + '</button>' +
                        '<div class="text-xs faint truncate">' + U.esc(M.branchName(MA.store.state, order.branchId)) + ' • ' + U.ago(order.createdAt) + '</div></div>' +
                        '<div class="flex items-center gap-1 shrink-0">' +
                        (primary ? '<button type="button" class="btn btn-primary btn-sm" data-action="' + primary.act + '" data-id="' + U.esc(order.id) + '">' + (SHORT_ACTION[primary.act] || primary.label) + '</button>' : '') +
                        '<button type="button" class="btn btn-danger-ghost btn-sm btn-icon" data-action="reject" data-id="' + U.esc(order.id) + '" aria-label="رد سفارش" title="رد سفارش">' + I('close') + '</button>' +
                        '</div></div>';
                }).join('') + '</div>'
                : ui.empty({ icon: 'check', title: 'سفارشِ در انتظار اقدامی نیست', text: 'همه‌ی سفارش‌های رسیده تأیید و در حال آماده‌سازی هستند.' });
            return '<section class="card order-1">' +
                head('نیازمند رسیدگی', 'در انتظار تأیید یا شروع آماده‌سازی', list.length ? ui.badge(U.faDigits(list.length), 'warning') : '') +
                '<div class="card-b py-2">' + body + '</div>' +
                (list.length ? '<div class="card-f"><span class="text-xs faint">باز زدن روی نام، جزئیات سفارش را نشان می‌دهد</span><a class="card-link" href="#/orders?status=pending">همه‌ی سفارش‌ها' + I('chevron-left') + '</a></div>' : '') +
                '</section>';
        }

        function latestCard(list) {
            const now = Date.now();
            const state = MA.store.state;
            const rows = list.map(order => ({
                attrs: 'data-action="open" data-id="' + U.esc(order.id) + '" tabindex="0" role="button" aria-label="سفارش ' + U.faDigits(order.code) + '"',
                cells: [
                    '<bdi class="tnum">#' + U.faDigits(order.code) + '</bdi>',
                    '<span class="cell-prod">' + ui.avatar(order.customerName, 'sm') + '<div><span class="cell-main">' + U.esc(order.customerName) + '</span></div></span>',
                    '<span class="cell-sub">' + U.esc(M.branchName(state, order.branchId)) + '</span>',
                    '<span class="cell-sub nowrap">' + U.ago(order.createdAt, now) + '</span>',
                    '<span class="num font-bold">' + U.toman(order.total) + '</span>',
                    ui.statusBadge(order),
                ],
                card:
                    '<div class="dl-card" data-action="open" data-id="' + U.esc(order.id) + '" tabindex="0" role="button">' +
                    '<div class="dl-card-head"><span class="dl-card-title"><bdi>#' + U.faDigits(order.code) + '</bdi> ' + U.esc(order.customerName) + '</span>' + ui.statusBadge(order) + '</div>' +
                    '<div class="dl-card-row"><span>' + U.esc(M.branchName(state, order.branchId)) + '</span><b>' + U.toman(order.total) + '</b></div>' +
                    '<div class="dl-card-row"><span>' + U.ago(order.createdAt, now) + '</span><span>' + U.esc(S.TYPE[order.type].long) + '</span></div>' +
                    '</div>',
            }));
            return '<section class="card order-2">' +
                head('آخرین سفارش‌ها', 'تازه‌ترین سفارش‌های ثبت‌شده', '<a class="card-link" href="#/orders">همه‌ی سفارش‌ها' + I('chevron-left') + '</a>') +
                MA.list.table({
                    columns: [{ label: 'شماره' }, { label: 'مشتری' }, { label: 'شعبه', className: 'col-lg' }, { label: 'زمان' }, { label: 'مبلغ', className: 'num' }, { label: 'وضعیت' }],
                    rows: rows,
                    className: 'table-compact',
                    empty: ui.empty({ icon: 'orders', title: 'هنوز سفارشی ثبت نشده', text: 'با دکمه‌ی «سفارش نمونه» می‌توانید یک سفارش جدید شبیه‌سازی کنید.' }),
                }) +
                '</section>';
        }

        function salesCard(rows, cur, r) {
            const hourly = rangeKey === 'today';
            const table = rows.length && cur.count
                ? '<div class="table-wrap' + (rows.length > 9 ? ' scroll-y' : '') + '"><table class="table table-compact">' +
                  '<thead><tr><th scope="col">' + (hourly ? 'ساعت' : 'روز') + '</th><th scope="col" class="num">سفارش</th><th scope="col" class="num">فروش ناخالص</th><th scope="col" class="num col-lg">کمیسیون</th><th scope="col" class="num">خالص</th></tr></thead>' +
                  '<tbody>' + rows.map(row =>
                      '<tr' + (row.isToday ? ' class="bg-[var(--primary-light)]"' : '') + '><td><span class="font-semibold">' + row.label + '</span>' + (row.weekday ? '<span class="cell-sub">' + row.weekday + '</span>' : '') + '</td>' +
                      '<td class="num">' + U.faDigits(row.orders) + '</td><td class="num">' + U.price(row.gross) + '</td><td class="num col-lg faint">' + U.price(row.commission) + '</td><td class="num">' + U.price(row.gross - row.commission) + '</td></tr>'
                  ).join('') + '</tbody>' +
                  '<tfoot><tr><td>جمع</td><td class="num">' + U.faDigits(U.sum(rows, x => x.orders)) + '</td><td class="num">' + U.price(U.sum(rows, x => x.gross)) + '</td><td class="num col-lg">' + U.price(U.sum(rows, x => x.commission)) + '</td><td class="num">' + U.price(U.sum(rows, x => x.gross - x.commission)) + '</td></tr></tfoot>' +
                  '</table></div>'
                : ui.empty({ icon: 'reports', title: 'در این بازه سفارشی ثبت نشده', text: 'بازه‌ی زمانی را عوض کنید یا با «سفارش نمونه» یک سفارش جدید ثبت کنید.' });
            return '<section class="card order-3">' +
                head('فروش ' + r.label, hourly ? 'به تفکیک ساعت' : 'به تفکیک روز') +
                '<div class="card-b flush py-0">' + table + '</div>' +
                '</section>';
        }

        function topCard(list) {
            const product = id => MA.store.state.products.find(p => p.id === id);
            const body = list.length
                ? '<div class="mini-list">' + list.map((item, index) =>
                    '<div class="mini-item"><span class="rank rank-' + (index + 1) + '">' + U.faDigits(index + 1) + '</span>' +
                    thumb(product(item.productId)) +
                    '<div class="grow min-w-0"><div class="text-sm font-semibold truncate">' + U.esc(item.name) + '</div><div class="text-xs faint">' + U.faDigits(item.qty) + ' عدد در ' + U.faDigits(item.orders) + ' سفارش</div></div>' +
                    '<b class="nowrap tnum text-sm">' + U.price(item.revenue) + '</b></div>'
                ).join('') + '</div>'
                : ui.empty({ icon: 'cube', title: 'در این بازه فروشی ثبت نشده', text: '' });
            return '<section class="card order-4">' + head('محصولات پرفروش', 'بر اساس تعداد فروش در بازه') + '<div class="card-b py-2">' + body + '</div></section>';
        }

        /** تصویر کوچک محصول؛ اگر تصویری نبود، ایموجی دسته‌ی آن نمایش داده می‌شود */
        function thumb(product) {
            const category = product ? MA.store.state.categories.find(c => c.id === product.categoryId) : null;
            if (product && product.image) return '<img src="' + U.esc(product.image) + '" alt="" class="thumb thumb-sm" loading="lazy">';
            return '<span class="thumb thumb-sm img-tile">' + (category ? category.emoji : '🍽️') + '</span>';
        }

        function branchCard(list) {
            const body = list.length
                ? '<div class="table-wrap"><table class="table table-compact"><thead><tr><th scope="col">شعبه</th><th scope="col" class="num">سفارش</th><th scope="col" class="num">فروش</th><th scope="col" class="num">سهم</th></tr></thead><tbody>' +
                  list.map(row => '<tr><td class="font-semibold">' + U.esc(row.name) + '</td><td class="num">' + U.faDigits(row.orders) + '</td><td class="num">' + U.price(row.gross) + '</td><td class="num">' + U.pct(row.share) + '</td></tr>').join('') +
                  '</tbody></table></div>'
                : ui.empty({ icon: 'branches', title: 'در این بازه سفارشی ثبت نشده', text: '' });
            return '<section class="card order-5">' + head('عملکرد شعب', 'در بازه‌ی انتخاب‌شده', '<a class="card-link" href="#/reports">گزارش کامل' + I('chevron-left') + '</a>') + '<div class="card-b flush py-0">' + body + '</div></section>';
        }

        const SHORTCUTS = [
            { icon: 'plus', label: 'محصول جدید', href: '#/menu/products/new' },
            { icon: 'branches', label: 'شعبه جدید', href: '#/branches?new=1' },
            { icon: 'staff', label: 'افزودن پرسنل', href: '#/staff?new=1' },
            { icon: 'print', label: 'چاپ آزمایشی فیش', action: 'test-print' },
            { icon: 'delivery', label: 'تنظیمات ارسال', href: '#/delivery' },
            { icon: 'reviews', label: 'نظرات بدون پاسخ', href: '#/reviews?unanswered=1' },
        ];

        function shortcutCard() {
            return '<section class="card order-6">' + head('دسترسی سریع', 'عملیات پرکاربرد') +
                '<div class="card-b grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-2">' +
                SHORTCUTS.map(item => '<' + (item.href ? 'a' : 'button') + ' class="shortcut"' + (item.href ? ' href="' + item.href + '"' : ' type="button" data-action="' + item.action + '"') + '>' + I(item.icon) + '<span>' + item.label + '</span></' + (item.href ? 'a' : 'button') + '>').join('') +
                '</div></section>';
        }

        /* ---------- رندر ---------- */

        function render() {
            if (!box) return;
            const state = MA.store.state;
            const now = Date.now();
            const rate = state.settings.commissionRate;
            const r = M.range(rangeKey, now);
            const prev = M.previous(r, now);
            const inRange = M.filterOrders(state, { range: r });
            const inPrev = M.filterOrders(state, { range: prev });
            const cur = M.sales(inRange, rate);
            const before = M.sales(inPrev, rate);
            const all = M.sales(state.orders, rate);
            const pending = M.pending(state);
            const actionList = M.needsAction(state);

            let rows = M.breakdown(inRange, rangeKey === 'today' ? 'hour' : 'day', r, rate);
            if (rangeKey === 'today') rows = rows.filter(row => row.ts <= now);
            const top = M.topProducts(inRange, 5);
            const branches = M.branchPerformance(state, inRange);
            const latest = state.orders.slice().sort((a, b) => b.createdAt - a.createdAt).slice(0, 6);

            const kpis =
                ui.kpi({ label: 'فروش ' + r.label, value: U.price(cur.gross), unit: 'تومان', icon: 'wallet', tone: 'primary', foot: compare(cur.gross, before.gross, 'نسبت به بازه‌ی قبل') }) +
                ui.kpi({ label: 'سفارش‌های ' + r.label, value: U.faDigits(cur.count), unit: 'سفارش', icon: 'orders', tone: 'info', foot: compare(cur.count, before.count, 'نسبت به بازه‌ی قبل') }) +
                '<a href="#/orders?status=pending" class="block">' + ui.kpi({ label: 'در انتظار تأیید', value: U.faDigits(pending.length), unit: 'سفارش', icon: 'bell', tone: 'warning', foot: pending.length ? '<span class="text-danger font-bold">نیازمند رسیدگی شما</span>' : 'سفارش در انتظاری نیست' }) + '</a>' +
                ui.kpi({ label: 'میانگین مبلغ سفارش', value: U.price(cur.avg), unit: 'تومان', icon: 'avg', tone: 'teal', foot: compare(cur.avg, before.avg, 'نسبت به بازه‌ی قبل') }) +
                ui.kpi({ label: 'مجموع فروش', value: U.price(all.gross), unit: 'تومان', icon: 'reports', tone: 'violet', foot: U.faDigits(all.count) + ' سفارش موفق از ابتدا' }) +
                ui.kpi({ label: 'کمیسیون تخمینی پلتفرم', value: U.price(cur.commission), unit: 'تومان', icon: 'percent', tone: 'danger', foot: 'خالص تخمینی ' + U.toman(cur.net) });

            box.innerHTML =
                ui.pageHead({
                    title: 'داشبورد',
                    desc: 'وضعیت فروش ' + U.esc(state.store.name) + ' در یک نگاه؛ همه‌ی اعداد از سفارش‌های پنل محاسبه می‌شوند.',
                    actions: rangeSwitch(),
                }) +
                '<div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4">' + kpis + '</div>' +
                '<div class="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">' +
                /* ستون اصلی: در موبایل با order در جای خود می‌ایستد؛ از تبلت یک ستون مستقل است */
                '<div class="contents lg:flex lg:flex-col lg:gap-4 lg:col-span-2 lg:row-start-1 xl:col-start-1 xl:row-start-1">' +
                latestCard(latest) + salesCard(rows, cur, r) +
                '</div>' +
                /* ستون کناری */
                '<div class="contents lg:grid lg:grid-cols-2 lg:gap-4 lg:col-span-2 lg:row-start-2 xl:flex xl:flex-col xl:col-span-1 xl:col-start-3 xl:row-start-1">' +
                actionCard(actionList) + topCard(top) + branchCard(branches) + shortcutCard() +
                '</div>' +
                '</div>';
        }

        function mount(root) {
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            box = root.firstElementChild;
            render();
            return MA.store.subscribe(render);
        }

        return {
            id: 'dashboard',
            title: 'داشبورد',
            nav: 'dashboard',
            mount: mount,
            actions: Object.assign({
                range: trigger => { rangeKey = trigger.dataset.range; render(); },
                'test-print': () => MA.receipt.testPrint(),
            }, MA.orderActions.pageActions()),
        };
    })();
})();
