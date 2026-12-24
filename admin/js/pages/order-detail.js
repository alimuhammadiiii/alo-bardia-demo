/* ==========================================================================
   پنل مدیریت فروشگاه — جزئیات سفارش
   --------------------------------------------------------------------------
   اطلاعات کامل سفارش: مشتری، آدرس، اقلام با تنوع و افزودنی‌ها، مبالغ، وضعیت پرداخت،
   تاریخچه‌ی وضعیت، مدیریت وضعیت (با دلیل رد) و چاپ فیش مشتری.
   در تبلت و موبایل نوار عملیات چسبان پایین صفحه، گام بعدی و چاپ را در دسترس نگه می‌دارد.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.orderDetail = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const S = MA.orderStatus;
        const ui = MA.ui;
        const I = (name, cls) => MA.icons.icon(name, cls);

        const STEP_LABEL = { pending: 'ثبت سفارش', confirmed: 'تأیید', preparing: 'آماده‌سازی', ready: 'آماده', out_for_delivery: 'ارسال', delivered: 'تحویل' };
        const ACTION_ICON = { confirm: 'check', reject: 'close', prepare: 'hours', ready: 'check', ship: 'delivery', deliver: 'check' };
        const HINTS = {
            pending: 'این سفارش ثبت شده و منتظر تأیید شماست.',
            confirmed: 'سفارش تأیید شده است؛ با شروع آماده‌سازی، آشپزخانه را در جریان بگذارید.',
            preparing: 'غذا در حال آماده‌سازی است. وقتی آماده شد، وضعیت را به‌روز کنید.',
            out_for_delivery: 'سفارش تحویل پیک شده و در راه مشتری است. بعد از تحویل، وضعیت را کامل کنید.',
        };

        let box = null;
        let orderId = null;

        function thumb(product) {
            const category = product ? MA.store.state.categories.find(c => c.id === product.categoryId) : null;
            if (product && product.image) return '<img src="' + U.esc(product.image) + '" alt="" class="thumb" loading="lazy">';
            return '<span class="thumb img-tile">' + (category ? category.emoji : '🍽️') + '</span>';
        }

        function money(label, value, negative) {
            return '<div class="sum-row"><span>' + label + '</span><b' + (negative ? ' class="text-danger"' : '') + '>' + (negative ? '−' : '') + U.price(Math.abs(value)) + ' تومان</b></div>';
        }

        function hintFor(order) {
            if (order.status === 'ready') return order.type === 'delivery' ? 'سفارش آماده است؛ می‌توانید آن را به پیک بسپارید.' : 'سفارش آماده است و مشتری برای دریافت آن منتظر است.';
            return HINTS[order.status] || '';
        }

        function title(params) {
            const order = M.findOrder(MA.store.state, params && params.id);
            return order ? 'سفارش #' + U.faDigits(order.code) : 'جزئیات سفارش';
        }

        /* ---------- رندر ---------- */

        function render() {
            if (!box) return;
            const state = MA.store.state;
            const order = M.findOrder(state, orderId);
            if (!order) {
                box.innerHTML = ui.empty({
                    icon: 'question',
                    title: 'سفارش پیدا نشد',
                    text: 'این سفارش حذف شده یا آدرس اشتباه است.',
                    action: '<a class="btn btn-primary mt-2" href="#/orders">بازگشت به سفارش‌ها</a>',
                });
                return;
            }
            const branch = state.branches.find(b => b.id === order.branchId);
            const branchName = branch ? branch.name : 'شعبه حذف‌شده';
            const rejected = order.status === 'rejected';
            const delivered = order.status === 'delivered';
            const steps = S.flow(order.type);
            const index = S.stepIndex(order.status);
            const facts = M.orderFacts(order);
            const actions = S.actions(order);
            const delivery = order.type === 'delivery';

            /* استپر وضعیت */
            const stepper = rejected
                ? '<div class="alert alert-danger">' + I('error') + '<div><b>این سفارش رد شده است.</b><br>دلیل: ' + U.esc(order.rejectReason || 'ثبت نشده') +
                  (order.paymentStatus === 'refunded' ? '<br>مبلغ پرداخت‌شده به حساب مشتری بازگردانده شده است.' : '') + '</div></div>'
                : '<ol class="stepper">' + steps.map((step, i) => {
                    const cls = i < index || delivered ? 'done' : (i === index ? 'current' : '');
                    const label = step === 'ready' ? S.label('ready', order.type) : STEP_LABEL[step];
                    return '<li class="step ' + cls + '"' + (i === index && !delivered ? ' aria-current="step"' : '') + '>' +
                        '<span class="step-dot">' + (cls === 'done' ? I('check') : U.faDigits(i + 1)) + '</span>' +
                        '<span class="step-label">' + label + '</span></li>';
                  }).join('') + '</ol>';

            /* اقلام */
            const itemRows = order.items.map(item => {
                const product = state.products.find(p => p.id === item.productId);
                return '<div class="item-row">' + thumb(product) +
                    '<div class="item-main"><div class="item-name">' + U.esc(item.name) + '</div>' +
                    (item.variant ? '<div class="item-opt"><span>' + U.esc(item.variant) + '</span><b>' + U.price(item.unitPrice) + ' تومان</b></div>' : '') +
                    item.addOns.map(option => '<div class="item-opt"><span>افزودنی: ' + U.esc(option.name) + '</span><b>' + (option.price ? '+' + U.price(option.price) + ' تومان' : 'رایگان') + '</b></div>').join('') +
                    '<div class="item-qty">' + U.faDigits(item.qty) + ' عدد' + (item.qty > 1 ? ' × ' + U.price(item.unitPrice) + ' تومان' : '') + '</div>' +
                    '</div><div class="item-total">' + U.price(item.total) + '</div></div>';
            }).join('');

            const itemsCard =
                '<section class="card order-1"><div class="card-h"><h2 class="card-title">' + I('bag') + 'اقلام سفارش</h2>' +
                '<span class="card-sub">' + U.faDigits(facts.count) + ' عدد در ' + U.faDigits(facts.variety) + ' قلم</span></div>' +
                '<div class="card-b pb-0">' + itemRows + '</div>' +
                '<div class="card-b">' +
                '<div class="sum-rows">' +
                money('مبلغ کل محصولات', order.subtotal) +
                (order.discount > 0 ? money('تخفیف', order.discount, true) : '') +
                '<div class="sum-row"><span>هزینه‌ی ارسال</span><b>' + (order.deliveryFee > 0 ? U.price(order.deliveryFee) + ' تومان' : (delivery ? 'رایگان' : '—')) + '</b></div>' +
                '<div class="sum-row sum-total"><span>مبلغ نهایی قابل پرداخت</span><b>' + U.price(order.total) + ' تومان</b></div>' +
                '</div></div></section>';

            /* مشتری */
            const copyButton = (text, label) =>
                '<button type="button" class="btn btn-ghost btn-sm btn-icon shrink-0" data-action="copy" data-copy="' + U.esc(text) + '" aria-label="' + label + '" title="' + label + '">' + I('copy') + '</button>';
            const customerCard =
                '<section class="card order-3"><div class="card-h"><h2 class="card-title">' + I('user') + 'اطلاعات مشتری</h2></div>' +
                '<div class="card-b">' +
                '<div class="flex items-center gap-3">' + ui.avatar(order.customerName, 'lg') +
                '<div class="min-w-0 flex-1"><div class="font-bold">' + U.esc(order.customerName) + '</div>' +
                '<a class="text-sm muted" href="' + U.telHref(order.customerPhone) + '" dir="ltr">' + U.esc(order.customerPhone) + '</a></div>' +
                '<div class="flex gap-1 shrink-0">' + copyButton(order.customerPhone, 'کپی شماره تماس') +
                '<a class="btn btn-secondary btn-sm" href="' + U.telHref(order.customerPhone) + '">' + I('phone') + '<span class="hidden sm:inline">تماس</span></a></div>' +
                '</div>' +
                (delivery
                    ? '<div class="mt-4"><div class="text-xs faint mb-1">' + I('pin') + ' آدرس ارسال</div>' +
                      '<div class="flex items-start justify-between gap-3"><p class="text-sm leading-7">' + U.esc(order.address || 'آدرسی ثبت نشده') + '</p>' + copyButton(order.address || '', 'کپی آدرس') + '</div></div>'
                    : '<div class="mt-4 alert alert-info">' + I('bag') + '<div>دریافت حضوری از ' + U.esc(branchName) + '</div></div>') +
                (order.note ? '<div class="note-box mt-3"><b>توضیحات مشتری:</b> ' + U.esc(order.note) + '</div>' : '') +
                '</div></section>';

            /* تاریخچه */
            const events = order.timeline.slice().reverse();
            const timelineCard =
                '<section class="card order-5"><div class="card-h"><h2 class="card-title">' + I('clock') + 'تاریخچه‌ی وضعیت</h2><span class="card-sub">' + U.faDigits(events.length) + ' مرحله</span></div>' +
                '<div class="card-b"><ul class="timeline">' +
                events.map((event, i) => {
                    const last = i === 0;
                    const cls = last ? (S.isFinal(event.status) ? (event.status === 'rejected' ? 'rejected' : 'done') : 'current') : 'done';
                    return '<li class="tl-item ' + cls + '"><span class="tl-dot" aria-hidden="true"></span>' +
                        '<div class="tl-title">' + S.label(event.status, order.type) + (last && !S.isFinal(event.status) ? ' <span class="badge badge-primary no-dot">وضعیت فعلی</span>' : '') + '</div>' +
                        '<div class="tl-meta">' + U.fmtDateTime(event.at) + (event.by ? ' — ' + U.esc(event.by) : '') + '</div>' +
                        (event.note ? '<div class="tl-note">' + U.esc(event.note) + '</div>' : '') +
                        '</li>';
                }).join('') +
                '</ul></div></section>';

            /* جزئیات */
            const factsCard =
                '<section class="card order-4"><div class="card-h"><h2 class="card-title">' + I('doc') + 'جزئیات سفارش</h2></div><div class="card-b">' +
                '<dl class="kv">' +
                '<dt>شعبه ثبت‌کننده</dt><dd>' + U.esc(branchName) + '</dd>' +
                '<dt>نوع سفارش</dt><dd>' + S.TYPE[order.type].long + '</dd>' +
                '<dt>روش پرداخت</dt><dd>' + S.PAYMENT[order.payment].label + '</dd>' +
                '<dt>وضعیت پرداخت</dt><dd>' + ui.paymentBadge(order.paymentStatus) + '</dd>' +
                '<dt>تعداد محصولات</dt><dd>' + U.faDigits(facts.count) + ' عدد</dd>' +
                '<dt>تنوع محصولات</dt><dd>' + U.faDigits(facts.variety) + ' قلم</dd>' +
                '<dt>زمان ثبت</dt><dd>' + U.fmtDateTime(order.createdAt) + '</dd>' +
                '</dl>' +
                '<hr class="divider">' +
                '<div class="sum-rows">' +
                (order.discount > 0 ? money('تخفیف', order.discount, true) : '') +
                '<div class="sum-row"><span>هزینه‌ی ارسال</span><b>' + (order.deliveryFee > 0 ? U.price(order.deliveryFee) + ' تومان' : (delivery ? 'رایگان' : '—')) + '</b></div>' +
                '<div class="sum-row sum-total"><span>مبلغ نهایی</span><b>' + U.price(order.total) + ' تومان</b></div>' +
                '</div></div></section>';

            /* مدیریت وضعیت */
            const statusCard =
                '<section class="card order-2"><div class="card-h"><h2 class="card-title">' + I('refresh') + 'مدیریت وضعیت</h2>' + ui.statusBadge(order) + '</div>' +
                '<div class="card-b flex flex-col gap-2">' +
                (rejected
                    ? '<p class="text-sm muted">این سفارش در ' + U.fmtDateTime(order.timeline[order.timeline.length - 1].at) + ' رد شده و دیگر قابل تغییر نیست.</p>'
                    : delivered
                        ? '<div class="alert alert-success">' + I('check') + '<div>این سفارش تحویل داده شده و تکمیل شده است.</div></div>'
                        : '<p class="text-sm muted mb-1">' + hintFor(order) + '</p>' + MA.orderActions.buttons(order, { block: true })) +
                '</div></section>';

            /* نوار چسبان تبلت و موبایل */
            const primary = actions.find(action => action.kind !== 'danger');
            const printAttrs = 'data-action="print-receipt" data-id="' + U.esc(order.id) + '"';
            const sticky =
                '<div class="sticky-bar">' +
                (primary
                    ? '<button type="button" class="btn btn-primary flex-1" data-action="' + primary.act + '" data-id="' + U.esc(order.id) + '">' + I(ACTION_ICON[primary.act] || 'check') + '<span>' + primary.label + '</span></button>' +
                      '<button type="button" class="btn btn-secondary btn-icon" ' + printAttrs + ' aria-label="چاپ فیش مشتری" title="چاپ فیش مشتری">' + I('print') + '</button>'
                    : '<button type="button" class="btn btn-primary flex-1" ' + printAttrs + '>' + I('print') + '<span>چاپ فیش مشتری</span></button>') +
                '</div>';

            box.innerHTML =
                '<a class="link text-sm inline-flex items-center gap-1 mb-2" href="#/orders">' + I('chevron-right') + 'بازگشت به سفارش‌ها</a>' +
                ui.pageHead({
                    title: 'جزئیات سفارش ' + U.ltr('#' + U.faDigits(order.code)),
                    desc: 'ثبت‌شده در ' + U.fmtLong(order.createdAt) + ' (' + U.ago(order.createdAt) + ')',
                    actions: ui.typeChip(order.type) +
                        '<button type="button" class="btn btn-primary" ' + printAttrs + '>' + I('print') + '<span>چاپ فیش مشتری</span></button>',
                }) +
                '<div class="card mb-4"><div class="card-b py-3">' + stepper + '</div></div>' +
                '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4">' +
                '<div class="contents lg:flex lg:flex-col lg:gap-4 lg:col-span-2">' + itemsCard + customerCard + timelineCard + '</div>' +
                '<div class="contents lg:flex lg:flex-col lg:gap-4">' + statusCard + factsCard + '</div>' +
                '</div>' +
                sticky;
        }

        function mount(root, params) {
            orderId = params && params.id;
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            render();
            return MA.store.subscribe(render);
        }

        return {
            id: 'order-detail',
            title: title,
            nav: 'orders',
            mount: mount,
            actions: MA.orderActions.pageActions(),
        };
    })();
})();
