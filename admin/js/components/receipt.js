/* ==========================================================================
   پنل مدیریت فروشگاه — فیش مشتری
   --------------------------------------------------------------------------
   قالب فیش از داده‌ی همان سفارش ساخته می‌شود و در دو جا استفاده می‌شود:
     ۱) پیش‌نمایش روی صفحه با عرض واقعی کاغذ (۵۸ یا ۸۰ میلی‌متر)
     ۲) میزبان پنهان چاپ؛ هنگام چاپ فقط همین میزبان دیده می‌شود (receipt.css)
   چاپ از طریق پنجره‌ی چاپ مرورگر انجام می‌شود (window.print)؛ در این نسخه‌ی دمو
   اتصال مستقیم به چاپگر وجود ندارد و شبیه‌سازی هم نمی‌شود.
   ========================================================================== */
(function () {
    'use strict';
    MA.receipt = (function () {
        const U = MA.U;
        const S = MA.orderStatus;
        const I = (name, cls) => MA.icons.icon(name, cls);

        /** ساخت عنصر فیش از روی یک سفارش */
        function build(order, state) {
            state = state || MA.store.state;
            const settings = state.settings.print;
            const store = state.store;
            const branch = state.branches.find(b => b.id === order.branchId);
            const payment = S.PAYMENT[order.payment] || { label: order.payment };
            const paymentStatus = S.PAYMENT_STATUS[order.paymentStatus] || { label: order.paymentStatus };
            const row = (term, value) => '<dt>' + term + '</dt><dd>' + value + '</dd>';
            const total = (label, value, extra) => '<div class="rc-tot' + (extra ? ' ' + extra : '') + '"><span>' + label + '</span><b>' + value + '</b></div>';
            const delivery = order.type === 'delivery';
            const deliveryText = order.deliveryFee > 0 ? U.price(order.deliveryFee) : (delivery ? 'رایگان' : '—');

            const root = document.createElement('div');
            root.className = 'rc rc--' + (settings.paperWidth === 58 ? 58 : 80);
            root.setAttribute('dir', 'rtl');
            root.setAttribute('lang', 'fa');
            root.innerHTML =
                /* سربرگ: لوگو و نام فروشگاه، شعبه و شماره تماس */
                '<div class="rc-head">' +
                (store.logo ? '<img class="rc-logo" src="' + store.logo + '" alt="">' : '') +
                '<div class="rc-name">' + U.esc(store.name) + '</div>' +
                (branch ? '<div class="rc-line">شعبه: ' + U.esc(branch.name) + '</div>' : '') +
                '<div class="rc-line">تلفن: <bdi>' + U.esc(store.phone) + '</bdi></div>' +
                (branch && branch.address ? '<div class="rc-line">' + U.esc(branch.address) + '</div>' : '') +
                '</div>' +
                '<hr class="rc-sep">' +
                /* اطلاعات سفارش و مشتری */
                '<dl class="rc-meta">' +
                row('شماره سفارش', '<bdi>#' + U.faDigits(order.code) + '</bdi>') +
                row('تاریخ', U.fmtDateYear(order.createdAt)) +
                row('ساعت', '<bdi>' + U.fmtTime(order.createdAt) + '</bdi>') +
                row('نوع سفارش', S.TYPE[order.type].long) +
                row('نام مشتری', U.esc(order.customerName)) +
                row('تلفن مشتری', '<bdi>' + U.esc(order.customerPhone) + '</bdi>') +
                (order.address ? row('آدرس', U.esc(order.address)) : '') +
                '</dl>' +
                '<hr class="rc-sep">' +
                /* اقلام: تنوع و افزودنی‌های هر قلم زیر آن می‌آید */
                '<div class="rc-sec">اقلام سفارش</div>' +
                '<table class="rc-items"><thead><tr><th>شرح</th><th class="rc-qty">تعداد</th><th class="rc-amt">مبلغ</th></tr></thead>' +
                order.items.map(item =>
                    '<tbody class="rc-item"><tr><td>' + U.esc(item.name) + '</td><td class="rc-qty">' + U.faDigits(item.qty) + '</td><td class="rc-amt">' + U.price(item.total) + '</td></tr>' +
                    (item.variant ? '<tr><td colspan="3"><div class="rc-opt"><span>' + U.esc(item.variant) + '</span><span>' + U.price(item.unitPrice) + '</span></div></td></tr>' : '') +
                    item.addOns.map(option => '<tr><td colspan="3"><div class="rc-opt"><span>+ ' + U.esc(option.name) + '</span><span>' + (option.price ? '+' + U.price(option.price) : '') + '</span></div></td></tr>').join('') +
                    '</tbody>'
                ).join('') +
                '</table>' +
                (order.note ? '<div class="rc-note"><b>توضیحات مشتری:</b> ' + U.esc(order.note) + '</div>' : '') +
                '<hr class="rc-sep">' +
                /* مبالغ */
                total('مبلغ کل محصولات', U.price(order.subtotal)) +
                (order.discount > 0 ? total('تخفیف', '-' + U.price(order.discount)) : '') +
                total('هزینه‌ی ارسال', deliveryText) +
                total('مبلغ نهایی قابل پرداخت', U.price(order.total), 'rc-grand') +
                total('وضعیت پرداخت', U.esc(paymentStatus.label) + ' (' + U.esc(payment.short) + ')') +
                '<hr class="rc-sep">' +
                '<div class="rc-foot">با تشکر از انتخاب شما<br>' + U.esc(store.name) + '</div>';
            return root;
        }

        /* ---------- چاپ ---------- */

        function print(order) {
            const host = U.byId('receipt-print-root');
            if (!host) return;
            host.replaceChildren(build(order));
            // عرض کاغذ حرارتی؛ این قانون باید در سطح بالای CSS باشد و با هر چاپ به‌روز می‌شود
            U.byId('receipt-page-size').textContent = '@page { size: ' + (MA.store.state.settings.print.paperWidth === 58 ? 58 : 80) + 'mm auto; margin: 0; }';
            setTimeout(() => window.print(), 60);
        }

        /* ---------- پیش‌نمایش ---------- */

        /** سفارش نمونه‌ی چاپ آزمایشی؛ قیمت‌ها از منوی فعلی خوانده می‌شوند و در داده‌ها ذخیره نمی‌شود */
        function sampleOrder() {
            const state = MA.store.state;
            const find = id => state.products.find(p => p.id === id);
            const kebab = find('p-koobideh');
            const salad = find('p-shirazi');
            const doogh = find('p-doogh');
            const items = [];
            if (kebab) {
                const variant = kebab.variants[1] || kebab.variants[0];
                const unit = variant ? variant.price : kebab.price;
                items.push({ name: kebab.name, qty: 1, unitPrice: unit, variant: variant ? variant.name : null, addOns: [{ name: 'کره‌ی محلی', price: 15000 }, { name: 'نان سنگک اضافه', price: 10000 }], total: unit + 25000 });
            }
            if (salad) items.push({ name: salad.name, qty: 2, unitPrice: salad.price, variant: null, addOns: [], total: salad.price * 2 });
            if (doogh) items.push({ name: doogh.name, qty: 1, unitPrice: doogh.price, variant: null, addOns: [], total: doogh.price });
            const subtotal = U.sum(items, item => item.total);
            const branch = state.branches.filter(b => !b.archived && b.isMain)[0] || state.branches.filter(b => !b.archived)[0];
            const discount = Math.round(subtotal * 0.1 / 1000) * 1000;
            return {
                id: 'sample', code: 48999, branchId: branch ? branch.id : '', type: 'delivery',
                customerName: 'سارا احمدی', customerPhone: '09131234567', address: 'کاشان، خیابان امیرکبیر، کوچه‌ی ۸، پلاک ۱۴',
                note: 'زنگ در خانه کار نمی‌کند؛ لطفاً تماس بگیرید', items: items, subtotal: subtotal,
                discount: discount, deliveryFee: 0, total: subtotal - discount,
                payment: 'online', paymentStatus: 'paid', createdAt: Date.now(),
            };
        }

        function paperWidth() {
            return MA.store.state.settings.print.paperWidth === 58 ? 58 : 80;
        }

        /**
         * پیش‌نمایش فیش با عرض واقعی کاغذ.
         * عرض ۵۸ یا ۸۰ میلی‌متر همین‌جا قابل تغییر است و در تنظیمات چاپ ذخیره می‌شود.
         */
        function preview(order, opts) {
            opts = opts || {};
            const handle = MA.ui.layer({
                kind: 'modal',
                size: 'md',
                title: opts.title || 'پیش‌نمایش فیش مشتری',
                body:
                    '<div class="flex items-center justify-between gap-3 flex-wrap mb-3">' +
                    '<div class="seg" role="group" aria-label="عرض کاغذ">' +
                    '<button type="button" data-action="receipt-width" data-width="58">۵۸ میلی‌متر</button>' +
                    '<button type="button" data-action="receipt-width" data-width="80">۸۰ میلی‌متر</button>' +
                    '</div>' +
                    '<span class="text-xs faint">' + (opts.sample ? 'این فیش با اطلاعات نمونه ساخته شده و سفارش واقعی نیست.' : 'فیش با اندازه‌ی واقعی کاغذ نمایش داده می‌شود.') + '</span>' +
                    '</div>' +
                    '<div class="paper-wrap"><div class="paper" data-paper></div></div>',
                footer:
                    '<button type="button" class="btn btn-ghost" data-action="close-layer">بستن</button>' +
                    '<button type="button" class="btn btn-primary" data-print>' + I('print') + '<span>چاپ فیش مشتری</span></button>',
            });
            const paper = handle.root.querySelector('[data-paper]');
            paper.replaceChildren(build(order));
            syncWidth(handle.root);
            handle.root.querySelector('[data-print]').addEventListener('click', () => print(order));
            return handle;
        }

        /** هماهنگ کردن عرض پیش‌نمایش و حالت دکمه‌های ۵۸/۸۰ با تنظیمات چاپ */
        function syncWidth(scope) {
            const paper = scope.querySelector('[data-paper]');
            if (paper) {
                paper.className = 'paper paper--' + paperWidth();
                const rc = paper.querySelector('.rc');
                if (rc) rc.className = 'rc rc--' + paperWidth();
            }
            scope.querySelectorAll('[data-action="receipt-width"]').forEach(button => {
                button.setAttribute('aria-pressed', String(Number(button.dataset.width) === paperWidth()));
            });
        }

        /** چاپ آزمایشی با اطلاعات نمونه */
        function testPrint() {
            const order = sampleOrder();
            if (MA.store.state.settings.print.previewBeforePrint) preview(order, { title: 'چاپ آزمایشی فیش (اطلاعات نمونه)', sample: true });
            else print(order);
        }

        /** چاپ یک سفارش واقعی؛ بسته به تنظیم، اول پیش‌نمایش نشان داده می‌شود */
        function printOrder(order) {
            if (!order) return;
            if (MA.store.state.settings.print.previewBeforePrint) preview(order);
            else print(order);
        }

        const actions = {
            'receipt-width': trigger => {
                MA.store.commit(state => { state.settings.print.paperWidth = Number(trigger.dataset.width) === 58 ? 58 : 80; });
                syncWidth(trigger.closest('.layer') || document);
            },
            'print-receipt': trigger => printOrder(MA.metrics.findOrder(MA.store.state, trigger.dataset.id)),
            'test-print': () => testPrint(),
        };

        return { build: build, print: print, preview: preview, testPrint: testPrint, printOrder: printOrder, sampleOrder: sampleOrder, actions: actions };
    })();
})();
