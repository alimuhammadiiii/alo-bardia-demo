/* ==========================================================================
   پنل مدیریت فروشگاه — محاسبات (Metrics)
   --------------------------------------------------------------------------
   توابع خالص برای داشبورد و گزارش‌ها. همه‌ی اعداد از خود سفارش‌ها محاسبه می‌شوند.
   ۱) بازه‌های زمانی   ۲) فیلتر سفارش‌ها   ۳) آمار فروش   ۴) جدول‌های تفکیکی
   ۵) پرفروش‌ها و عملکرد شعب   ۶) نظرات   ۷) وضعیت باز/بسته بودن شعبه
   ========================================================================== */
(function () {
    'use strict';
    MA.metrics = (function () {
        const U = MA.U;
        const S = MA.orderStatus;

        /* ---------- ۱) بازه‌های زمانی ---------- */

        const RANGE_KEYS = ['today', 'yesterday', 'week', 'lastWeek', 'month', 'lastMonth', '30d', '90d', 'all'];
        const RANGE_LABELS = { today: 'امروز', yesterday: 'دیروز', week: 'هفته جاری', lastWeek: 'هفته گذشته', month: 'ماه جاری', lastMonth: 'ماه گذشته', '30d': '۳۰ روز اخیر', '90d': '۳ ماه اخیر', all: 'همه' };

        /** بازه [start, end) بر اساس کلید؛ پایان همیشه شامل کل «امروز» است */
        function range(key, now) {
            now = now || Date.now();
            const today = U.startOfDay(now);
            const tomorrow = U.addDays(today, 1);
            const weekStart = U.startOfWeek(now);
            switch (key) {
                case 'today': return { key: key, label: RANGE_LABELS[key], start: today, end: tomorrow };
                case 'yesterday': return { key: key, label: RANGE_LABELS[key], start: U.addDays(today, -1), end: today };
                case 'week': return { key: key, label: RANGE_LABELS[key], start: weekStart, end: tomorrow };
                case 'lastWeek': return { key: key, label: RANGE_LABELS[key], start: U.addDays(weekStart, -7), end: weekStart };
                case 'month': return { key: key, label: RANGE_LABELS[key], start: U.startOfMonth(now), end: tomorrow };
                case 'lastMonth': {
                    const end = U.startOfMonth(now);
                    return { key: key, label: RANGE_LABELS[key], start: U.startOfMonth(end - 1), end: end };
                }
                case '30d': return { key: key, label: RANGE_LABELS[key], start: U.addDays(today, -29), end: tomorrow };
                case '90d': return { key: key, label: RANGE_LABELS[key], start: U.addDays(today, -89), end: tomorrow };
                default: return { key: 'all', label: RANGE_LABELS.all, start: 0, end: tomorrow };
            }
        }

        /** بازه‌ی قبلی با همان طول (تا همین لحظه) برای مقایسه */
        function previous(r, now) {
            now = now || Date.now();
            const length = Math.max(0, Math.min(now, r.end) - r.start);
            return { key: r.key, label: 'بازه قبل', start: r.start - length, end: r.start };
        }

        /** درصد تغییر نسبت به قبل؛ اگر مقدار قبل صفر بود null برمی‌گردد */
        function change(current, before) {
            if (!before) return null;
            return (current - before) / before * 100;
        }

        /** «۱ آذر تا ۳ دی» */
        function periodLabel(r) {
            const last = r.end - 1;
            if (U.startOfDay(last) === U.startOfDay(r.start)) return U.fmtDate(r.start);
            return U.fmtDate(r.start) + ' تا ' + U.fmtDate(last);
        }

        /* ---------- ۲) فیلتر سفارش‌ها ---------- */

        /** شرط اقلام متعلق به یک دسته */
        function itemCategoryFilter(state, categoryId) {
            if (!categoryId || categoryId === 'all') return null;
            return item => {
                const product = state.products.find(p => p.id === item.productId);
                return Boolean(product) && product.categoryId === categoryId;
            };
        }

        /**
         * فیلتر سفارش‌ها.
         * f: { range, status, branchId, type, payment, q, categoryId }
         * نتیجه: جدیدترین اول
         */
        function filterOrders(state, f) {
            f = f || {};
            const categoryFilter = itemCategoryFilter(state, f.categoryId);
            const query = f.q ? U.normalizeFa(f.q) : '';
            return state.orders
                .filter(order => {
                    if (f.range && (order.createdAt < f.range.start || order.createdAt >= f.range.end)) return false;
                    if (f.status && f.status !== 'all' && order.status !== f.status) return false;
                    if (f.branchId && f.branchId !== 'all' && order.branchId !== f.branchId) return false;
                    if (f.type && f.type !== 'all' && order.type !== f.type) return false;
                    if (f.payment && f.payment !== 'all' && order.payment !== f.payment) return false;
                    if (categoryFilter && !order.items.some(categoryFilter)) return false;
                    if (query && U.normalizeFa(order.code + ' ' + order.customerName + ' ' + order.customerPhone).indexOf(query) === -1) return false;
                    return true;
                })
                .sort((a, b) => b.createdAt - a.createdAt);
        }

        function findOrder(state, id) {
            return state.orders.find(order => order.id === id) || null;
        }

        function pending(state) {
            return state.orders.filter(order => order.status === 'pending').sort((a, b) => b.createdAt - a.createdAt);
        }

        /** سفارش‌هایی که منتظر اقدام فروشنده هستند (در انتظار تأیید یا تأییدشده) */
        function needsAction(state) {
            return state.orders.filter(order => S.needsAction(order.status)).sort((a, b) => b.createdAt - a.createdAt);
        }

        /* ---------- ۳) آمار فروش ---------- */

        /**
         * آمار فروش یک مجموعه سفارش؛ سفارش‌های رد شده حساب نمی‌شوند.
         * با itemFilter فقط درآمد اقلام منطبق (مثلاً یک دسته) محاسبه می‌شود.
         */
        function sales(orders, rate, itemFilter) {
            const valid = orders.filter(order => order.status !== 'rejected');
            const amount = order => (itemFilter ? U.sum(order.items.filter(itemFilter), item => item.total) : order.total);
            const count = valid.length;
            const gross = U.sum(valid, amount);
            const commission = U.sum(valid, order => (itemFilter ? amount(order) : order.total - order.deliveryFee) * rate);
            return {
                count: count,
                gross: gross,
                commission: commission,
                net: gross - commission,
                avg: count ? gross / count : 0,
                discount: itemFilter ? 0 : U.sum(valid, order => order.discount),
                deliveryFees: itemFilter ? 0 : U.sum(valid, order => order.deliveryFee),
                items: U.sum(valid, order => U.sum(order.items.filter(itemFilter || Boolean), item => item.qty)),
                rejected: orders.length - count,
                rejectionRate: orders.length ? (orders.length - count) / orders.length * 100 : 0,
            };
        }

        /* ---------- ۴) جدول‌های تفکیکی ---------- */

        /**
         * سطور فروش بر اساس بازه.
         * mode: hour | day | week | month — هر سطر: { key, label, ts, orders, gross, commission }
         * با itemFilter فقط درآمد اقلام منطبق (مثلاً یک دسته) در هر سطر حساب می‌شود.
         */
        function breakdown(orders, mode, r, rate, itemFilter) {
            rate = rate || 0;
            const amount = order => (itemFilter ? U.sum(order.items.filter(itemFilter), item => item.total) : order.total);
            const rows = [];
            const index = {};
            const now = Date.now();
            const push = (key, label, ts, extra) => {
                if (!index[key]) {
                    index[key] = Object.assign({ key: key, label: label, ts: ts, orders: 0, gross: 0 }, extra || {});
                    rows.push(index[key]);
                }
                return index[key];
            };

            if (mode === 'hour') {
                for (let hour = 10; hour < 24; hour++) {
                    const next = hour === 23 ? '۰۰' : U.faDigits(hour + 1);
                    push('h' + hour, U.faDigits(hour) + ' تا ' + next, U.startOfDay(now) + hour * 3600000);
                }
            } else if (mode === 'day') {
                for (let ts = U.startOfDay(r.start); ts < r.end; ts = U.addDays(ts, 1)) {
                    const isToday = ts === U.startOfDay(now);
                    push(U.dayKey(ts), isToday ? 'امروز' : U.fmtDate(ts), ts, { isToday: isToday, weekday: U.WEEK_DAYS[U.persianDay(new Date(ts))] });
                }
            } else if (mode === 'week') {
                for (let ts = U.startOfWeek(r.start); ts < r.end; ts = U.addDays(ts, 7)) {
                    push('w' + ts, 'هفته‌ی ' + U.fmtDate(ts), ts);
                }
            } else {
                for (let ts = U.startOfMonth(r.start); ts < r.end && rows.length < 24; ts = U.startOfMonth(U.addDays(ts, 32))) {
                    push(U.dayKey(ts).slice(0, 7), U.fmtMonth(ts), ts);
                }
            }

            orders.forEach(order => {
                if (order.status === 'rejected') return;
                let key;
                if (mode === 'hour') key = 'h' + new Date(order.createdAt).getHours();
                else if (mode === 'day') key = U.dayKey(order.createdAt);
                else if (mode === 'week') key = 'w' + U.startOfWeek(order.createdAt);
                else key = U.dayKey(order.createdAt).slice(0, 7);
                const row = index[key];
                if (!row) return;
                row.orders++;
                row.gross += amount(order);
            });
            rows.forEach(row => { row.commission = row.gross * rate; });
            return rows;
        }

        /* ---------- ۵) پرفروش‌ها و عملکرد شعب ---------- */

        /** پرفروش‌ها بر اساس تعداد فروش */
        function topProducts(orders, limit, itemFilter) {
            const map = {};
            orders.forEach(order => {
                if (order.status === 'rejected') return;
                order.items.forEach(item => {
                    if (itemFilter && !itemFilter(item)) return;
                    const row = map[item.productId] || (map[item.productId] = { productId: item.productId, name: item.name, qty: 0, revenue: 0, orders: 0 });
                    row.qty += item.qty;
                    row.revenue += item.total;
                    row.orders++;
                });
            });
            return Object.keys(map).map(key => map[key]).sort((a, b) => b.qty - a.qty || b.revenue - a.revenue).slice(0, limit || 5);
        }

        /** سهم هر دسته از فروش */
        function categoryShare(state, orders) {
            const map = {};
            let total = 0;
            orders.forEach(order => {
                if (order.status === 'rejected') return;
                order.items.forEach(item => {
                    const product = state.products.find(p => p.id === item.productId);
                    const categoryId = product ? product.categoryId : 'other';
                    const row = map[categoryId] || (map[categoryId] = { categoryId: categoryId, qty: 0, revenue: 0 });
                    row.qty += item.qty;
                    row.revenue += item.total;
                    total += item.total;
                });
            });
            return Object.keys(map).map(key => {
                const row = map[key];
                const category = state.categories.find(c => c.id === row.categoryId);
                return { categoryId: row.categoryId, name: category ? category.name : 'سایر', emoji: category ? category.emoji : '🍽️', qty: row.qty, revenue: row.revenue, share: total ? row.revenue / total * 100 : 0 };
            }).sort((a, b) => b.revenue - a.revenue);
        }

        function branchName(state, branchId) {
            const branch = state.branches.find(b => b.id === branchId);
            return branch ? branch.name : 'شعبه حذف‌شده';
        }

        function activeBranches(state) {
            return state.branches.filter(b => !b.archived);
        }

        /** عملکرد شعب؛ سفارش‌های رد شده هم برای محاسبه‌ی نرخ رد لازم است */
        function branchPerformance(state, orders) {
            const map = {};
            let total = 0;
            const rowFor = id => map[id] || (map[id] = { branchId: id, name: branchName(state, id), orders: 0, gross: 0, rejected: 0, items: 0 });
            orders.forEach(order => {
                const row = rowFor(order.branchId);
                if (order.status === 'rejected') {
                    row.rejected++;
                    return;
                }
                row.orders++;
                row.gross += order.total;
                row.items += U.sum(order.items, item => item.qty);
                total += order.total;
            });
            return Object.keys(map).map(key => {
                const row = map[key];
                row.avg = row.orders ? row.gross / row.orders : 0;
                row.share = total ? row.gross / total * 100 : 0;
                row.rejectionRate = row.orders + row.rejected ? row.rejected / (row.orders + row.rejected) * 100 : 0;
                return row;
            }).sort((a, b) => b.gross - a.gross);
        }

        /* ---------- ۶) نظرات ---------- */

        /** میانگین امتیاز و توزیع ستاره‌ها */
        function ratingSummary(reviews) {
            const count = reviews.length;
            const total = U.sum(reviews, r => r.rating);
            const dist = [5, 4, 3, 2, 1].map(stars => {
                const n = reviews.filter(r => r.rating === stars).length;
                return { stars: stars, count: n, pct: count ? n / count * 100 : 0 };
            });
            return {
                count: count,
                avg: count ? Math.round(total / count * 10) / 10 : 0,
                answered: reviews.filter(r => r.reply && r.reply.text).length,
                dist: dist,
            };
        }

        /** f: { rating: 'all' | 1..5, branchId, q, unanswered } */
        function filterReviews(state, f) {
            f = f || {};
            const query = f.q ? U.normalizeFa(f.q) : '';
            return state.reviews
                .filter(review => {
                    if (f.rating && f.rating !== 'all' && review.rating !== Number(f.rating)) return false;
                    if (f.branchId && f.branchId !== 'all' && review.branchId !== f.branchId) return false;
                    if (f.unanswered && review.reply && review.reply.text) return false;
                    if (query && U.normalizeFa(review.text + ' ' + review.customerName).indexOf(query) === -1) return false;
                    return true;
                })
                .sort((a, b) => b.createdAt - a.createdAt);
        }

        /* ---------- ۷) وضعیت باز/بسته بودن شعبه ---------- */

        function minutesOf(text) {
            const parts = String(text || '0:0').split(':').map(Number);
            return (parts[0] || 0) * 60 + (parts[1] || 0);
        }

        /**
         * وضعیت فعلی شعبه از روی فعالیت، تعطیلی موقت و ساعات کاری.
         * خروجی: { open, code, label, detail, reason? }
         */
        function branchStatus(state, branch, now) {
            now = now || Date.now();
            if (!branch || branch.archived) return { open: false, code: 'archived', label: 'حذف‌شده', detail: 'این شعبه حذف شده است' };
            if (!branch.isActive) return { open: false, code: 'inactive', label: 'غیرفعال', detail: 'فعالیت این شعبه غیرفعال است' };

            const closure = state.temporaryClosures[branch.id];
            if (closure && closure.closed) {
                const until = closure.until ? new Date(closure.until).getTime() : 0;
                if (!until || until > now) {
                    return { open: false, code: 'temporary', label: 'تعطیلی موقت', detail: until ? 'بازگشایی ' + U.fmtDateTime(until) : 'زمان بازگشایی اعلام نشده', reason: closure.reason || '' };
                }
            }

            const week = state.workingHours[branch.id] || [];
            const nowMin = Math.floor((now - U.startOfDay(now)) / 60000);
            const ruleOf = ts => week[U.persianDay(new Date(ts))];
            const when = (offset, time) => {
                if (offset === 0) return 'امروز ساعت ' + U.faDigits(time);
                if (offset === 1) return 'فردا ساعت ' + U.faDigits(time);
                return U.WEEK_DAYS[U.persianDay(new Date(U.addDays(now, offset)))] + ' ساعت ' + U.faDigits(time);
            };

            const today = ruleOf(now);
            if (today && today.enabled) {
                for (let i = 0; i < today.ranges.length; i++) {
                    const open = minutesOf(today.ranges[i].open);
                    const close = minutesOf(today.ranges[i].close);
                    if (nowMin >= open && nowMin < close) return { open: true, code: 'open', label: 'باز است', detail: 'تا ساعت ' + U.faDigits(today.ranges[i].close) };
                    if (nowMin < open) return { open: false, code: 'before', label: 'بسته است', detail: when(0, today.ranges[i].open) + ' باز می‌شود' };
                }
            }
            for (let offset = 1; offset <= 7; offset++) {
                const rule = ruleOf(U.addDays(now, offset));
                if (rule && rule.enabled && rule.ranges.length) return { open: false, code: 'closed', label: 'بسته است', detail: when(offset, rule.ranges[0].open) + ' باز می‌شود' };
            }
            return { open: false, code: 'closed', label: 'بسته است', detail: 'زمان بازگشایی مشخص نیست' };
        }

        /** «۱۱:۰۰ تا ۱۵:۳۰ • ۱۷:۰۰ تا ۲۳:۰۰» یا «تعطیل» */
        function dayRangesText(rule) {
            if (!rule || !rule.enabled || !rule.ranges.length) return 'تعطیل';
            return rule.ranges.map(range => U.fmtTimeRange(range.open, range.close)).join(' • ');
        }

        /** خلاصه‌ی ساعات امروز برای کارت شعبه */
        function todayText(state, branch, now) {
            now = now || Date.now();
            const week = state.workingHours[branch.id] || [];
            return dayRangesText(week[U.persianDay(new Date(now))]);
        }

        /* ---------- ۸) اقلام سفارش ---------- */

        function itemCount(order) {
            return U.sum(order.items, item => item.qty);
        }

        function orderFacts(order) {
            return { count: itemCount(order), variety: order.items.length };
        }

        return {
            RANGE_KEYS: RANGE_KEYS, RANGE_LABELS: RANGE_LABELS,
            range: range, previous: previous, change: change, periodLabel: periodLabel,
            itemCategoryFilter: itemCategoryFilter, filterOrders: filterOrders, findOrder: findOrder, pending: pending, needsAction: needsAction,
            sales: sales, breakdown: breakdown,
            topProducts: topProducts, categoryShare: categoryShare, branchPerformance: branchPerformance, branchName: branchName, activeBranches: activeBranches,
            ratingSummary: ratingSummary, filterReviews: filterReviews,
            branchStatus: branchStatus, dayRangesText: dayRangesText, todayText: todayText, minutesOf: minutesOf,
            itemCount: itemCount, orderFacts: orderFacts,
        };
    })();
})();
