/* ==========================================================================
   پنل مدیریت فروشگاه — تولید داده‌های نمایشی
   --------------------------------------------------------------------------
   ۱) ساخت State اولیه: داده‌های کاتالوگ + سفارش‌های ۳۰ روز گذشته
   ۲) نگه‌داشتن زنده‌بودن دمو: انتقال تاریخ‌ها به روز جاری و زمان‌بندی سفارش‌های در جریان
   ۳) ساخت سفارش تصادفی برای شبیه‌ساز دمو
   مبالغ همه‌ی سفارش‌ها از خود منو محاسبه می‌شوند؛ هیچ عدد ثابتی وجود ندارد.
   ========================================================================== */
(function () {
    'use strict';
    MA.seed = (function () {
        const U = MA.U;
        const C = MA.catalog;
        const DAY = 86400000;
        const MIRRORED_CODE = 48201;   // همان سفارشی که در اپلیکیشن مشتری به‌صورت فعال دیده می‌شود
        const SEED = 20261224;         // بذر مولّد؛ ثابت می‌ماند تا داده‌ی دمو همیشه یکسان باشد

        /* ---------- تصادفی قطعی ---------- */

        function mulberry32(seed) {
            let a = seed >>> 0;
            return function () {
                a = (a + 0x6D2B79F5) >>> 0;
                let t = a;
                t = Math.imul(t ^ (t >>> 15), t | 1);
                t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
            };
        }

        function hashSeed(text) {
            let h = 2166136261;
            for (let i = 0; i < text.length; i++) {
                h ^= text.charCodeAt(i);
                h = Math.imul(h, 16777619);
            }
            return h >>> 0;
        }

        function pick(rnd, array) {
            return array.length ? array[Math.floor(rnd() * array.length) % array.length] : undefined;
        }

        function between(rnd, min, max) {
            return min + rnd() * (max - min);
        }

        function round1000(value) {
            return Math.round(value / 1000) * 1000;
        }

        function clone(obj) {
            return JSON.parse(JSON.stringify(obj));
        }

        /* ---------- ساعات کاری (اندیس روز: شنبه = ۰) ---------- */

        function week(spec) {
            return U.WEEK_DAYS.map((name, day) => {
                const ranges = spec[day] !== undefined ? spec[day] : spec.all;
                return { day: day, enabled: ranges !== null, ranges: (ranges || []).map(range => ({ open: range[0], close: range[1] })) };
            });
        }

        const HOURS = {
            'br-central': week({ all: [['11:00', '15:30'], ['17:00', '23:00']], 6: [['11:00', '16:00'], ['17:30', '23:30']] }),
            'br-zaydi': week({ all: [['11:30', '15:30'], ['17:00', '22:30']], 6: null }),
            'br-rajaei': week({ all: [['12:00', '23:30']] }),
        };

        /* ---------- ساخت اقلام و سفارش ---------- */

        const NOTES = ['بدون پیاز لطفاً', 'زنگ در خانه کار نمی‌کند؛ تماس بگیرید', 'درب اصلی مجتمع، واحد ۳', 'سس اضافه لطفاً', 'کم نمک باشد لطفاً', 'گوجه کبابی نخورد'];
        const HOUR_WEIGHTS = [1, 3, 6, 7, 5, 2, 2, 3, 5, 7, 6, 4, 2, 1]; // ساعت ۱۰ تا ۲۳

        function orderMinute(rnd) {
            let roll = rnd() * HOUR_WEIGHTS.reduce((a, b) => a + b, 0);
            let hour = 0;
            while (hour < HOUR_WEIGHTS.length - 1 && roll > HOUR_WEIGHTS[hour]) {
                roll -= HOUR_WEIGHTS[hour];
                hour++;
            }
            return (10 + hour) * 60 + Math.floor(rnd() * 60);
        }

        /** یک قلم سفارش باsnapshot نام، قیمت، تنوع و افزودنی‌ها */
        function line(rnd, product, groups) {
            let unit = product.price;
            let variant = null;
            if (product.variants.length) {
                const chosen = pick(rnd, product.variants);
                unit = chosen.price;
                variant = chosen.name;
            }
            const addOns = [];
            product.addOnGroupIds.forEach(groupId => {
                const group = groups[groupId];
                if (!group || !group.options.length) return;
                const capacity = Math.min(group.max || group.options.length, group.options.length);
                let count = group.required ? group.min : (rnd() < 0.5 ? 0 : 1 + Math.floor(rnd() * capacity));
                count = U.clamp(count, 0, capacity);
                const options = group.options.slice();
                while (count-- > 0 && options.length) {
                    const index = Math.floor(rnd() * options.length);
                    addOns.push({ name: options[index].name, price: options[index].price });
                    options.splice(index, 1);
                }
            });
            const qty = product.categoryId === 'c-drinks' ? 1 + Math.floor(rnd() * 3) : (rnd() < 0.82 ? 1 : 2);
            const extra = U.sum(addOns, option => option.price);
            return { id: U.uid('li'), productId: product.id, name: product.name, qty: qty, unitPrice: unit, variant: variant, addOns: addOns, total: (unit + extra) * qty };
        }

        function pool(state, categoryIds) {
            return state.products.filter(p => categoryIds.indexOf(p.categoryId) !== -1 && p.isActive && p.inStock);
        }

        function takeDistinct(rnd, source, chosenProducts, count) {
            const options = source.filter(p => chosenProducts.indexOf(p) === -1);
            while (count-- > 0 && options.length) {
                const index = Math.floor(rnd() * options.length);
                chosenProducts.push(options[index]);
                options.splice(index, 1);
            }
        }

        /** انتخاب اقلام یک سفارش از منوی فعال و موجود */
        function pickItems(rnd, state) {
            const chosen = [];
            const packs = pool(state, ['c-catering']);
            const mains = pool(state, ['c-kebab', 'c-khoresht']);
            if (packs.length && rnd() < 0.04) takeDistinct(rnd, packs, chosen, 1);
            else takeDistinct(rnd, mains, chosen, rnd() < 0.75 ? 1 : 2);
            takeDistinct(rnd, pool(state, ['c-starters']), chosen, [0, 0, 1, 1, 1, 2][Math.floor(rnd() * 6)]);
            takeDistinct(rnd, pool(state, ['c-drinks']), chosen, [0, 1, 1, 1, 2, 2][Math.floor(rnd() * 6)]);
            if (rnd() < 0.2) takeDistinct(rnd, pool(state, ['c-desserts']), chosen, 1);
            const groups = {};
            state.addOnGroups.forEach(group => { groups[group.id] = group; });
            return chosen.map(product => line(rnd, product, groups));
        }

        function staffName(rnd, state) {
            const active = state.staff.filter(member => member.isActive && member.role !== 'manager');
            const member = pick(rnd, active.length ? active : state.staff);
            return member.firstName + ' ' + member.lastName;
        }

        /** محاسبه مبالغ سفارش از روی اقلام و تنظیمات ارسال شعبه */
        function computeTotals(order, state) {
            order.subtotal = U.sum(order.items, item => item.total);
            order.deliveryFee = order.type === 'delivery'
                ? (() => {
                    const settings = state.delivery[order.branchId];
                    if (!settings) return 0;
                    return settings.freeDeliveryEnabled && (order.subtotal - order.discount) >= settings.freeDeliveryMin ? 0 : settings.deliveryFee;
                })()
                : 0;
            order.total = order.subtotal - order.discount + order.deliveryFee;
        }

        /** ساخت یک سفارش؛ opts همه‌ی ویژگی‌های اختیاری را بازنویسی می‌کند */
        function composeOrder(state, rnd, opts) {
            const type = opts.type || (rnd() < 0.72 ? 'delivery' : 'pickup');
            const branches = state.branches.filter(b => b.isActive && !b.archived);
            const branch = opts.branch || weightedBranch(rnd, branches);
            if (!branch || !state.customers.length) return null;
            const customer = opts.customer || pick(rnd, state.customers);
            const items = opts.items || pickItems(rnd, state);
            const subtotal = U.sum(items, item => item.total);
            const payment = opts.payment || (rnd() < 0.55 ? 'online' : 'cash');
            const status = opts.status || 'delivered';
            const order = {
                id: U.uid('ord'),
                code: 0,
                branchId: branch.id,
                type: type,
                status: status,
                customerId: customer.id,
                customerName: customer.firstName + ' ' + customer.lastName,
                customerPhone: customer.phone,
                address: type === 'delivery' ? (customer.addresses[0] ? customer.addresses[0].detail : '') : null,
                note: opts.note !== undefined ? opts.note : (rnd() < 0.18 ? pick(rnd, NOTES) : ''),
                items: items,
                subtotal: subtotal,
                discount: opts.discount !== undefined ? opts.discount : (rnd() < 0.15 ? round1000(subtotal * (rnd() < 0.5 ? 0.10 : 0.05)) : 0),
                deliveryFee: 0,
                total: 0,
                payment: payment,
                paymentStatus: status === 'rejected' ? (payment === 'online' ? 'refunded' : 'none') : (status === 'delivered' || payment === 'online' ? 'paid' : 'unpaid'),
                rejectReason: '',
                createdAt: opts.at,
                timeline: [],
            };
            computeTotals(order, state);
            return order;
        }

        /** انتخاب شعبه با وزن (شعبه‌ی اول پرتقاضاترین است) */
        function weightedBranch(rnd, branches) {
            if (!branches.length) return null;
            const weights = [5, 3, 2, 1];
            let roll = rnd() * branches.reduce((total, item, index) => total + (weights[index] || 1), 0);
            for (let i = 0; i < branches.length; i++) {
                roll -= weights[i] || 1;
                if (roll <= 0) return branches[i];
            }
            return branches[branches.length - 1];
        }

        /** تاریخچه‌ی وضعیت: رویدادها بین زمان ثبت و زمان آخرین وضعیت پخش می‌شوند */
        function setTimeline(order, rnd, actor, lastAt) {
            const steps = MA.orderStatus.flow(order.type);
            const index = steps.indexOf(order.status);
            const span = Math.max(60000, lastAt - order.createdAt);
            const events = [{ status: 'pending', at: order.createdAt, by: 'مشتری' }];
            if (order.status === 'rejected') {
                events.push({ status: 'rejected', at: order.createdAt + span, by: actor, note: order.rejectReason });
            } else {
                for (let i = 1; i <= index; i++) {
                    const ratio = i / index;
                    events.push({ status: steps[i], at: order.createdAt + span * (ratio - 0.06) + (i < index ? rnd() * span * 0.08 : 0), by: actor });
                }
            }
            order.timeline = events;
        }

        /* سفارش‌های امروز؛ زمان‌ها نسبت به «اکنون» هستند و در هر بارگذاری دوباره تنظیم می‌شوند */
        const TODAY_PLAN = [
            { ago: 215, status: 'delivered', type: 'pickup', branch: 1, customer: 4 },
            { ago: 170, status: 'delivered', type: 'delivery', branch: 0, customer: 3 },
            { ago: 98, status: 'out_for_delivery', type: 'delivery', branch: 0, customer: 1 },
            { ago: 74, status: 'out_for_delivery', type: 'delivery', branch: 2, customer: 7 },
            { ago: 52, status: 'ready', type: 'pickup', branch: 2, customer: 5 },
            { ago: 46, status: 'preparing', type: 'delivery', branch: 0, customer: 2 },
            { ago: 38, status: 'preparing', type: 'delivery', branch: 1, customer: 0, mirrored: true },
            { ago: 33, status: 'preparing', type: 'pickup', branch: 0, customer: 8 },
            { ago: 7, status: 'confirmed', type: 'delivery', branch: 0, customer: 9, payment: 'online' },
            { ago: 4, status: 'pending', type: 'delivery', branch: 1, customer: 1, payment: 'online' },
            { ago: 1.5, status: 'pending', type: 'pickup', branch: 2, customer: 6, payment: 'cash' },
        ];

        /** همان اقلام سفارش فعال اپلیکیشن مشتری (کد ۴۸۲۰۱، ارسال رایگان، مجموع ۲۱۰,۰۰۰ تومان) */
        function mirroredItems() {
            return [
                { id: U.uid('li'), productId: 'p-koobideh', name: 'چلو کباب کوبیده ویژه', qty: 1, unitPrice: 185000, variant: 'یک سیخ', addOns: [], total: 185000 },
                { id: U.uid('li'), productId: 'p-doogh', name: 'دوغ محلی سنتی', qty: 1, unitPrice: 25000, variant: null, addOns: [], total: 25000 },
            ];
        }

        /* ---------- ساخت State اولیه ---------- */

        function build(now) {
            now = now || Date.now();
            const rnd = mulberry32(SEED);
            const state = {
                store: clone(C.STORE),
                branches: clone(C.BRANCHES),
                categories: clone(C.CATEGORIES),
                products: clone(C.PRODUCTS),
                addOnGroups: clone(C.ADDON_GROUPS),
                customers: clone(C.CUSTOMERS),
                staff: clone(C.STAFF),
                reviews: [],
                orders: [],
                workingHours: clone(HOURS),
                temporaryClosures: {},
                delivery: clone(C.DELIVERY),
                settings: { commissionRate: 0.07, print: { paperWidth: 80, previewBeforePrint: true }, notifications: { sound: true, autoSimulate: false } },
                meta: { seededAt: now, baseDay: U.startOfDay(now), nextOrderCode: MIRRORED_CODE },
            };

            const today = U.startOfDay(now);
            const base = [7, 8, 7, 8, 8, 11, 12]; // تعداد پایه‌ی سفارش به تفکیک روز هفته

            for (let ago = 29; ago >= 1; ago--) {
                const dayStart = U.addDays(today, -ago);
                const weekday = U.persianDay(new Date(dayStart));
                const count = Math.max(3, base[weekday] + Math.floor(rnd() * 5) - 2);
                for (let i = 0; i < count; i++) {
                    const at = dayStart + orderMinute(rnd) * 60000;
                    const status = rnd() < 0.055 ? 'rejected' : 'delivered';
                    const order = composeOrder(state, rnd, { at: at, status: status });
                    if (status === 'rejected') order.rejectReason = pick(rnd, MA.orderStatus.REJECT_REASONS);
                    const duration = status === 'rejected' ? between(rnd, 2, 8) : (order.type === 'delivery' ? between(rnd, 55, 115) : between(rnd, 30, 60));
                    setTimeline(order, rnd, staffName(rnd, state), at + duration * 60000);
                    state.orders.push(order);
                }
            }

            TODAY_PLAN.forEach(spec => {
                const order = composeOrder(state, rnd, {
                    at: now - spec.ago * 60000,
                    status: spec.status,
                    type: spec.type,
                    branch: state.branches[spec.branch],
                    customer: state.customers[spec.customer],
                    payment: spec.payment,
                    note: '',
                });
                if (spec.mirrored) {
                    order.items = mirroredItems();
                    order.discount = 0;
                    order.address = 'کاشان، زیدی، استاندارد، شهید اکرامی قبل از میدان';
                    order.mirrored = true;
                    computeTotals(order, state);
                }
                setTimeline(order, rnd, staffName(rnd, state), now - (spec.status === 'pending' ? 0 : between(rnd, 1, 6)) * 60000);
                state.orders.push(order);
            });

            state.orders.sort((a, b) => a.createdAt - b.createdAt);
            const anchor = state.orders.findIndex(order => order.mirrored);
            state.orders.forEach((order, index) => { order.code = MIRRORED_CODE + (index - anchor); });
            state.meta.nextOrderCode = state.orders[state.orders.length - 1].code + 1;

            linkReviews(state, rnd, now);
            retime(state, now);
            return state;
        }

        /** اتصال هر نظر به یک سفارش تحویل‌شده‌ی واقعی و تعیین تاریخ ثبت */
        function linkReviews(state, rnd, now) {
            const delivered = state.orders.filter(order => order.status === 'delivered');
            state.reviews = C.REVIEWS.map(seed => {
                let candidates = delivered.filter(order => order.customerId === seed.customerId && order.branchId === seed.branchId);
                if (!candidates.length) candidates = delivered.filter(order => order.branchId === seed.branchId);
                if (!candidates.length) candidates = delivered;
                const order = candidates.length ? candidates[Math.floor(rnd() * candidates.length)] : null;
                const customer = state.customers.find(item => item.id === seed.customerId);
                const base = order ? order.timeline[order.timeline.length - 1].at + between(rnd, 2, 10) * 3600000 : now - between(rnd, 3, 24) * DAY;
                const createdAt = Math.min(base, now - 3600000);
                const review = {
                    id: seed.id,
                    customerId: seed.customerId,
                    customerName: customer ? customer.firstName + ' ' + customer.lastName : 'مشتری',
                    branchId: seed.branchId,
                    orderId: order ? order.id : null,
                    rating: seed.rating,
                    text: seed.text,
                    createdAt: createdAt,
                    reply: null,
                };
                if (seed.reply) review.reply = { text: seed.reply, updatedAt: Math.min(createdAt + between(rnd, 2, 20) * 3600000, now - 1800000) };
                return review;
            });
            state.reviews.sort((a, b) => b.createdAt - a.createdAt);
        }

        /* ---------- نگه‌داشتن زنده‌بودن دمو ---------- */

        // مدت زمان گذشته از ثبت سفارش بر اساس وضعیت فعلی (دقیقه)
        const ELAPSED = {
            pending: rnd => between(rnd, 2, 10),
            confirmed: rnd => between(rnd, 4, 15),
            preparing: rnd => between(rnd, 12, 38),
            ready: rnd => between(rnd, 22, 48),
            out_for_delivery: rnd => between(rnd, 45, 85),
        };

        function shiftDays(state, days) {
            state.orders.forEach(order => {
                order.createdAt = U.addDays(order.createdAt, days);
                order.timeline.forEach(event => { event.at = U.addDays(event.at, days); });
            });
            state.reviews.forEach(review => {
                review.createdAt = U.addDays(review.createdAt, days);
                if (review.reply) review.reply.updatedAt = U.addDays(review.reply.updatedAt, days);
            });
            Object.keys(state.temporaryClosures).forEach(branchId => {
                const closure = state.temporaryClosures[branchId];
                if (closure.until) closure.until = U.addDays(closure.until, days);
            });
        }

        /**
         * در هر بارگذاری اجرا می‌شود:
         * - تاریخ‌ها به روز جاری منتقل می‌شوند تا «امروز» همیشه سفارش داشته باشد
         * - سفارش‌های در جریان نسبت به ساعت فعلی زمان‌بندی می‌شوند
         * - سفارش‌های تمام‌شده‌ای که در آینده افتاده‌اند به گذشته منتقل می‌شوند
         */
        function retime(state, now) {
            now = now || Date.now();
            const diff = U.daysBetween(state.meta.baseDay, now);
            if (diff > 0) {
                shiftDays(state, diff);
                state.meta.baseDay = U.startOfDay(now);
            }
            let overflow = 0;
            state.orders.forEach(order => {
                const rnd = mulberry32(hashSeed(order.id));
                if (!MA.orderStatus.isFinal(order.status)) {
                    const elapsed = ELAPSED[order.status](rnd) * 60000;
                    order.createdAt = now - elapsed;
                    setTimeline(order, rnd, order.timeline.length > 1 ? order.timeline[order.timeline.length - 1].by : staffName(rnd, state), now - elapsed * between(rnd, 0.06, 0.18));
                } else if (order.createdAt > now - 10 * 60000) {
                    const lastAt = now - (25 + overflow * 9 + rnd() * 6) * 60000;
                    const delta = order.timeline.length ? order.timeline[order.timeline.length - 1].at - lastAt : order.createdAt - lastAt;
                    order.createdAt -= delta;
                    order.timeline.forEach(event => { event.at -= delta; });
                    overflow++;
                }
            });
            state.reviews.forEach(review => {
                const limit = now - 3600000;
                if (review.createdAt > limit) review.createdAt = limit;
                if (review.reply && review.reply.updatedAt > now) review.reply.updatedAt = Math.min(now, review.createdAt + 60000);
            });
        }

        /* ---------- سفارش تصادفی برای شبیه‌ساز ---------- */

        /** یک سفارش جدید با وضعیت «در انتظار تأیید» از منوی فعلی می‌سازد */
        function createRandomOrder(state, now, random) {
            const rnd = random || Math.random;
            const options = [];
            state.branches.filter(b => b.isActive && !b.archived).forEach(branch => {
                const settings = state.delivery[branch.id];
                if (settings && settings.deliveryEnabled) options.push({ branch: branch, type: 'delivery' });
                if (settings && settings.pickupEnabled) options.push({ branch: branch, type: 'pickup' });
            });
            if (!options.length || !state.customers.length) return null;
            const choice = pick(rnd, options);
            const order = composeOrder(state, rnd, {
                at: now,
                status: 'pending',
                type: choice.type,
                branch: choice.branch,
                customer: pick(rnd, state.customers),
                payment: rnd() < 0.6 ? 'online' : 'cash',
            });
            if (!order.items.length) return null;
            order.code = state.meta.nextOrderCode;
            order.timeline = [{ status: 'pending', at: now, by: 'مشتری' }];
            return order;
        }

        return { build: build, retime: retime, createRandomOrder: createRandomOrder, MIRRORED_CODE: MIRRORED_CODE };
    })();
})();
