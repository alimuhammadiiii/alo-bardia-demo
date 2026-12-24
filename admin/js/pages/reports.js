/* ==========================================================================
   پنل مدیریت فروشگاه — گزارش‌های فروش
   --------------------------------------------------------------------------
   ناخالص، کمیسیون تخمینی، خالص، تعداد و میانگین سفارش و نرخ رد؛ با فیلتر بازه‌ی زمانی،
   شعبه و دسته‌ی محصولات. جدول‌های عددی: تفکیک روزانه/هفتگی/ماهانه، مقایسه با بازه‌ی
   قبل، محصولات پرفروش، عملکرد شعب و سهم دسته‌ها. همه‌ی اعداد از سفارش‌ها محاسبه می‌شوند.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.reports = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const F = MA.form;
        const ui = MA.ui;
        const I = (name, cls) => MA.icons.icon(name, cls);

        const MODES = [['day', 'روزانه'], ['week', 'هفتگی'], ['month', 'ماهانه']];
        let box = null;
        let filters = { period: '30d', branchId: 'all', categoryId: 'all', mode: 'day' };

        function autoMode(key) {
            if (key === 'today' || key === 'yesterday') return 'hour';
            if (key === 'all' || key === '90d' || key === 'lastMonth') return 'week';
            return 'day';
        }

        function changeCell(value) {
            return '<td class="num">' + ui.delta(value) + '</td>';
        }

        function filtersHtml(state) {
            return '<div class="toolbar card p-3 md:p-4 mb-4"><div class="toolbar-row">' +
                F.select({ name: 'period', value: filters.period, className: 'w-auto', ariaLabel: 'بازه‌ی زمانی', options: M.RANGE_KEYS.map(key => ({ value: key, label: M.RANGE_LABELS[key] })) }) +
                F.select({ name: 'branchId', value: filters.branchId, className: 'w-auto', ariaLabel: 'شعبه', options: [{ value: 'all', label: 'همه‌ی شعب' }].concat(state.branches.filter(b => !b.archived).map(b => ({ value: b.id, label: b.name }))) }) +
                F.select({ name: 'categoryId', value: filters.categoryId, className: 'w-auto', ariaLabel: 'دسته‌ی محصولات', options: [{ value: 'all', label: 'همه‌ی دسته‌ها' }].concat(state.categories.map(c => ({ value: c.id, label: c.emoji + ' ' + c.name }))) }) +
                '</div></div>';
        }

        function breakdownHtml(rows, mode, r) {
            const hourly = mode === 'hour';
            const tabs = '<div class="seg" role="group" aria-label="تفکیک زمانی">' + MODES.map(item =>
                '<button type="button" data-action="mode" data-mode="' + item[0] + '" aria-pressed="' + (!hourly && filters.mode === item[0]) + '"' + (hourly ? ' disabled' : '') + '>' + item[1] + '</button>'
            ).join('') + '</div>';
            const table = rows.length
                ? '<div class="table-wrap' + (rows.length > 10 ? ' scroll-y' : '') + '"><table class="table table-compact">' +
                  '<thead><tr><th scope="col">' + (hourly ? 'ساعت' : (mode === 'day' ? 'روز' : (mode === 'week' ? 'هفته' : 'ماه'))) + '</th>' +
                  '<th scope="col" class="num">سفارش</th><th scope="col" class="num">فروش ناخالص</th><th scope="col" class="num col-lg">کمیسیون</th><th scope="col" class="num">خالص</th><th scope="col" class="num">میانگین سفارش</th></tr></thead>' +
                  '<tbody>' + rows.map(row =>
                      '<tr' + (row.isToday ? ' class="font-semibold"' : '') + '><td>' + row.label + (row.weekday ? '<span class="cell-sub">' + row.weekday + '</span>' : '') + '</td>' +
                      '<td class="num">' + U.faDigits(row.orders) + '</td><td class="num">' + U.price(row.gross) + '</td><td class="num col-lg faint">' + U.price(row.commission) + '</td>' +
                      '<td class="num">' + U.price(row.gross - row.commission) + '</td><td class="num faint">' + U.price(row.orders ? row.gross / row.orders : 0) + '</td></tr>'
                  ).join('') + '</tbody>' +
                  '<tfoot><tr><td>جمع</td><td class="num">' + U.faDigits(U.sum(rows, x => x.orders)) + '</td><td class="num">' + U.price(U.sum(rows, x => x.gross)) + '</td>' +
                  '<td class="num col-lg">' + U.price(U.sum(rows, x => x.commission)) + '</td><td class="num">' + U.price(U.sum(rows, x => x.gross - x.commission)) + '</td><td class="num">—</td></tr></tfoot>' +
                  '</table></div>'
                : ui.empty({ icon: 'reports', title: 'در این بازه داده‌ای برای نمایش نیست', text: 'بازه‌ی زمانی یا فیلترها را تغییر دهید.' });
            return '<section class="card mb-4"><div class="card-h"><div class="min-w-0"><h2 class="card-title">' + I('reports') + 'فروش ' + (hourly ? 'ساعتی' : 'به تفکیک ' + MODES.filter(m => m[0] === mode).map(m => m[1])[0]) + '</h2>' +
                '<span class="card-sub block">' + M.periodLabel(r) + (hourly ? ' — برای بازه‌های یک‌روزه، تفکیک ساعتی نمایش داده می‌شود' : '') + '</span></div>' + tabs + '</div>' +
                '<div class="card-b flush py-0">' + table + '</div></section>';
        }

        function comparisonHtml(cur, before, prev) {
            const row = (label, now, earlier, isMoney) =>
                '<tr><td>' + label + '</td><td class="num">' + (isMoney ? U.price(now) : U.faDigits(now)) + '</td><td class="num faint">' + (isMoney ? U.price(earlier) : U.faDigits(earlier)) + '</td>' + changeCell(M.change(now, earlier)) + '</tr>';
            return '<section class="card mb-4"><div class="card-h"><h2 class="card-title">' + I('scale') + 'مقایسه با بازه‌ی قبل</h2><span class="card-sub">' + M.periodLabel(prev) + '</span></div>' +
                '<div class="table-wrap"><table class="table table-compact"><thead><tr><th scope="col">شاخص</th><th scope="col" class="num">این بازه</th><th scope="col" class="num">بازه‌ی قبل</th><th scope="col" class="num">تغییر</th></tr></thead><tbody>' +
                row('فروش ناخالص (تومان)', cur.gross, before.gross, true) +
                row('تعداد سفارش', cur.count, before.count, false) +
                row('میانگین مبلغ سفارش (تومان)', Math.round(cur.avg), Math.round(before.avg), true) +
                row('کمیسیون تخمینی (تومان)', Math.round(cur.commission), Math.round(before.commission), true) +
                '</tbody></table></div></section>';
        }

        function topHtml(list) {
            const state = MA.store.state;
            const body = list.length
                ? '<div class="table-wrap"><table class="table table-compact"><thead><tr><th scope="col">#</th><th scope="col">محصول</th><th scope="col" class="num">تعداد</th><th scope="col" class="num">فروش (تومان)</th><th scope="col" class="num col-lg">سهم</th></tr></thead><tbody>' +
                  list.map((item, index) => {
                      const product = state.products.find(p => p.id === item.productId);
                      const category = product ? state.categories.find(c => c.id === product.categoryId) : null;
                      const total = U.sum(list, x => x.revenue);
                      return '<tr><td><span class="rank rank-' + (index + 1) + '">' + U.faDigits(index + 1) + '</span></td>' +
                          '<td><div class="flex items-center gap-2">' + (product && product.image ? '<img src="' + U.esc(product.image) + '" alt="" class="thumb thumb-sm" loading="lazy">' : '<span class="thumb thumb-sm img-tile">' + (category ? category.emoji : '🍽️') + '</span>') +
                          '<div class="min-w-0"><span class="cell-main">' + U.esc(item.name) + '</span><span class="cell-sub">' + (category ? category.name : '') + '</span></div></div></td>' +
                          '<td class="num">' + U.faDigits(item.qty) + '</td><td class="num">' + U.price(item.revenue) + '</td><td class="num col-lg">' + U.pct(total ? item.revenue / total * 100 : 0) + '</td></tr>';
                  }).join('') + '</tbody></table></div>'
                : ui.empty({ icon: 'cube', title: 'در این بازه فروشی ثبت نشده', text: '' });
            return '<section class="card"><div class="card-h"><h2 class="card-title">' + I('cube') + 'محصولات پرفروش</h2><span class="card-sub">بر اساس تعداد</span></div><div class="card-b flush py-0">' + body + '</div></section>';
        }

        function branchesHtml(list) {
            const body = list.length
                ? '<div class="table-wrap"><table class="table table-compact"><thead><tr><th scope="col">شعبه</th><th scope="col" class="num">سفارش</th><th scope="col" class="num">فروش (تومان)</th><th scope="col" class="num col-lg">میانگین</th><th scope="col" class="num">سهم</th></tr></thead><tbody>' +
                  list.map(row => '<tr><td class="font-semibold">' + U.esc(row.name) + '</td><td class="num">' + U.faDigits(row.orders) + '</td><td class="num">' + U.price(row.gross) + '</td><td class="num col-lg faint">' + U.price(row.avg) + '</td><td class="num">' + U.pct(row.share) + '</td></tr>').join('') +
                  '</tbody></table></div>'
                : ui.empty({ icon: 'branches', title: 'در این بازه سفارشی ثبت نشده', text: '' });
            return '<section class="card"><div class="card-h"><h2 class="card-title">' + I('branches') + 'عملکرد شعب</h2></div><div class="card-b flush py-0">' + body + '</div></section>';
        }

        function categoriesHtml(list) {
            const body = list.length
                ? '<div class="table-wrap"><table class="table table-compact"><thead><tr><th scope="col">دسته</th><th scope="col" class="num">تعداد</th><th scope="col" class="num">فروش (تومان)</th><th scope="col" class="num">سهم</th></tr></thead><tbody>' +
                  list.map(row => '<tr><td class="font-semibold">' + row.emoji + ' ' + U.esc(row.name) + '</td><td class="num">' + U.faDigits(row.qty) + '</td><td class="num">' + U.price(row.revenue) + '</td><td class="num">' + U.pct(row.share) + '</td></tr>').join('') +
                  '</tbody></table></div>'
                : ui.empty({ icon: 'menu', title: 'در این بازه فروشی ثبت نشده', text: '' });
            return '<section class="card"><div class="card-h"><h2 class="card-title">' + I('tag') + 'سهم دسته‌ها</h2><span class="card-sub">از فروش اقلام</span></div><div class="card-b flush py-0">' + body + '</div></section>';
        }

        function render() {
            if (!box) return;
            const state = MA.store.state;
            const now = Date.now();
            const rate = state.settings.commissionRate;
            const r = M.range(filters.period, now);
            const prev = M.previous(r, now);
            const itemFilter = M.itemCategoryFilter(state, filters.categoryId);
            const inRange = M.filterOrders(state, { range: r, branchId: filters.branchId });
            const inPrev = M.filterOrders(state, { range: prev, branchId: filters.branchId });
            const cur = M.sales(inRange, rate, itemFilter);
            const before = M.sales(inPrev, rate, itemFilter);
            const hourly = autoMode(filters.period) === 'hour';
            const mode = hourly ? 'hour' : filters.mode;
            const rows = M.breakdown(inRange, mode, r, rate, itemFilter);
            const top = M.topProducts(inRange, 10, itemFilter);
            const branches = M.branchPerformance(state, inRange);
            const categories = M.categoryShare(state, inRange);
            const category = state.categories.find(c => c.id === filters.categoryId);
            const compare = (value, earlier) => ui.delta(M.change(value, earlier));

            const kpis =
                ui.kpi({ label: 'فروش ناخالص', value: U.price(cur.gross), unit: 'تومان', icon: 'wallet', tone: 'primary', foot: compare(cur.gross, before.gross) }) +
                ui.kpi({ label: 'کمیسیون تخمینی', value: U.price(cur.commission), unit: 'تومان', icon: 'percent', tone: 'danger', foot: 'نرخ ' + U.pct(rate * 100) }) +
                ui.kpi({ label: 'مبلغ خالص تخمینی', value: U.price(cur.net), unit: 'تومان', icon: 'reports', tone: 'success', foot: compare(cur.net, before.net) }) +
                ui.kpi({ label: 'تعداد سفارش', value: U.faDigits(cur.count), unit: 'سفارش', icon: 'orders', tone: 'info', foot: compare(cur.count, before.count) }) +
                ui.kpi({ label: 'میانگین مبلغ سفارش', value: U.price(cur.avg), unit: 'تومان', icon: 'avg', tone: 'teal', foot: compare(cur.avg, before.avg) }) +
                ui.kpi({ label: 'نرخ رد سفارش', value: U.pct(cur.rejectionRate), icon: 'warning', tone: 'warning', foot: U.faDigits(cur.rejected) + ' سفارش ردشده', });

            box.innerHTML = ui.pageHead({
                title: 'گزارش‌های فروش',
                desc: 'گزارش فروش ' + U.esc(state.store.name) + '؛ همه‌ی اعداد از سفارش‌های ثبت‌شده محاسبه می‌شوند.',
            }) +
                filtersHtml(state) +
                (category ? '<div class="alert alert-info mb-4">' + I('filter') + '<div>فقط اقلام دسته‌ی «' + category.emoji + ' ' + U.esc(category.name) + '» در این گزارش حساب شده‌اند؛ تخفیف و هزینه‌ی ارسال کل سفارش وارد نمی‌شود.</div></div>' : '') +
                '<div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 md:gap-4 mb-4">' + kpis + '</div>' +
                breakdownHtml(rows, mode, r) +
                '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4 items-start">' +
                comparisonHtml(cur, before, prev) + topHtml(top) +
                '</div>' +
                '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">' + branchesHtml(branches) + categoriesHtml(categories) + '</div>';

            box.querySelectorAll('select[name]').forEach(select => {
                select.addEventListener('change', () => { filters[select.name] = select.value; render(); });
            });
        }

        const actions = {
            mode: trigger => { filters.mode = trigger.dataset.mode; render(); },
        };

        function mount(root) {
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            render();
            return MA.store.subscribe(render);
        }

        return { id: 'reports', title: 'گزارش‌های فروش', nav: 'reports', mount: mount, actions: actions };
    })();
})();
