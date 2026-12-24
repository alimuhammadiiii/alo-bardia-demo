/* ==========================================================================
   پنل مدیریت فروشگاه — چرخه وضعیت سفارش
   --------------------------------------------------------------------------
   وضعیت‌های مجاز، برچسب فارسی (به تفکیک نوع سفارش) و انتقال‌های مجاز.
   منطق خالص: هیچ وابستگی به DOM یا Store ندارد.
   ========================================================================== */
(function () {
    'use strict';
    MA.orderStatus = (function () {
        const ALL = ['pending', 'confirmed', 'rejected', 'preparing', 'ready', 'out_for_delivery', 'delivered'];
        const FINAL = ['delivered', 'rejected'];
        const NEEDS_ACTION = ['pending', 'confirmed'];

        const LABELS = {
            pending: 'در انتظار تأیید',
            confirmed: 'تأیید شده',
            rejected: 'رد شده',
            preparing: 'در حال آماده‌سازی',
            ready: 'آماده تحویل',
            out_for_delivery: 'ارسال شده',
            delivered: 'تحویل داده شده',
        };
        // سفارش حضوری مرحله «ارسال» ندارد و برچسب‌هایش با نوع دریافت هماهنگ است
        const PICKUP_LABELS = { ready: 'آماده دریافت' };

        const BADGE = { pending: 'warning', confirmed: 'info', rejected: 'danger', preparing: 'violet', ready: 'teal', out_for_delivery: 'blue', delivered: 'success' };

        const PAYMENT = {
            online: { label: 'پرداخت آنلاین (کارت بانکی)', short: 'آنلاین' },
            cash: { label: 'پرداخت نقدی در محل', short: 'نقدی' },
        };
        const PAYMENT_STATUS = {
            paid: { label: 'پرداخت شده', badge: 'success' },
            unpaid: { label: 'پرداخت در محل', badge: 'warning' },
            refunded: { label: 'بازگشت وجه', badge: 'neutral' },
            none: { label: 'پرداخت نشد', badge: 'neutral' },
        };

        const TYPE = {
            delivery: { label: 'ارسال', long: 'ارسال با پیک' },
            pickup: { label: 'حضوری', long: 'دریافت حضوری' },
        };

        const REJECT_REASONS = ['رستوران ظرفیت پذیرش سفارش نداشت', 'محصول مورد نظر تمام شده بود', 'آدرس خارج از محدوده ارسال بود', 'مشتری سفارش را لغو کرد'];

        function label(status, type) {
            if (type === 'pickup' && PICKUP_LABELS[status]) return PICKUP_LABELS[status];
            return LABELS[status] || status;
        }

        /** مراحل مجاز یک سفارش بر اساس نوع آن */
        function flow(type) {
            return type === 'pickup'
                ? ['pending', 'confirmed', 'preparing', 'ready', 'delivered']
                : ['pending', 'confirmed', 'preparing', 'ready', 'out_for_delivery', 'delivered'];
        }

        function stepIndex(order) {
            const index = flow(order.type).indexOf(order.status);
            return index;
        }

        function isFinal(status) {
            return FINAL.indexOf(status) !== -1;
        }

        function needsAction(status) {
            return NEEDS_ACTION.indexOf(status) !== -1;
        }

        /**
         * اقدام‌های مجاز برای وضعیت فعلی سفارش.
         * هر اقدام: { to, label, act, kind } — kind: primary | secondary | danger
         */
        function actions(order) {
            const pickup = order.type === 'pickup';
            const confirm = { to: 'confirmed', act: 'confirm', label: 'تأیید سفارش', kind: 'primary' };
            const reject = { to: 'rejected', act: 'reject', label: 'رد سفارش', kind: 'danger' };
            const prepare = { to: 'preparing', act: 'prepare', label: 'شروع آماده‌سازی', kind: 'primary' };
            const ready = pickup
                ? { to: 'ready', act: 'ready', label: 'آماده تحویل به مشتری', kind: 'primary' }
                : { to: 'ready', act: 'ready', label: 'سفارش آماده شد', kind: 'primary' };
            const ship = { to: 'out_for_delivery', act: 'ship', label: 'ارسال با پیک', kind: 'primary' };
            const deliver = { to: 'delivered', act: 'deliver', label: 'تحویل داده شد', kind: 'primary' };

            switch (order.status) {
                case 'pending': return [confirm, reject];
                case 'confirmed': return [prepare, reject];
                case 'preparing': return [ready];
                case 'ready': return [pickup ? deliver : ship];
                case 'out_for_delivery': return [deliver];
                default: return [];
            }
        }

        return {
            ALL: ALL, LABELS: LABELS, BADGE: BADGE, PAYMENT: PAYMENT, PAYMENT_STATUS: PAYMENT_STATUS, TYPE: TYPE, REJECT_REASONS: REJECT_REASONS,
            label: label, flow: flow, stepIndex: stepIndex, isFinal: isFinal, needsAction: needsAction, actions: actions,
        };
    })();
})();
