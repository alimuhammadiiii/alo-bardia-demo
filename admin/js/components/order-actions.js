/* ==========================================================================
   پنل مدیریت فروشگاه — اقدام‌های وضعیت سفارش (مشترک بین صفحات)
   --------------------------------------------------------------------------
   تأیید، شروع آماده‌سازی، آماده شدن، ارسال و تحویل از هر صفحه‌ای (داشبورد،
   لیست سفارش‌ها، جزئیات، اعلان‌ها) با همین توابع انجام می‌شود؛ رد سفارش با دلیل اجباری است.
   ========================================================================== */
(function () {
    'use strict';
    MA.orderActions = (function () {
        const U = MA.U;
        const S = MA.orderStatus;

        const TOASTS = {
            confirmed: 'سفارش #{code} تأیید شد',
            preparing: 'آماده‌سازی سفارش #{code} شروع شد',
            ready: 'سفارش #{code} آماده شد',
            out_for_delivery: 'سفارش #{code} برای ارسال تحویل پیک شد',
            delivered: 'سفارش #{code} تحویل داده شد',
        };

        function actor() {
            return MA.config.demoAccount.name;
        }

        /** بردن سفارش به وضعیت بعدیِ مجاز */
        function advance(orderId, to) {
            let moved = null;
            MA.store.commit(state => {
                const order = MA.metrics.findOrder(state, orderId);
                if (!order) return;
                if (!S.actions(order).some(action => action.to === to)) return;
                order.status = to;
                order.timeline.push({ status: to, at: Date.now(), by: actor() });
                if (to === 'delivered' && order.paymentStatus === 'unpaid') order.paymentStatus = 'paid';
                moved = order;
            });
            if (moved) MA.ui.toast(U.faDigits(TOASTS[to].replace('{code}', U.faDigits(moved.code))), 'success');
            return Boolean(moved);
        }

        /** پنجره‌ی رد سفارش با دلیل اجباری */
        function reject(orderId) {
            const order = MA.metrics.findOrder(MA.store.state, orderId);
            if (!order) return;
            const chips = S.REJECT_REASONS.map(reason => '<button type="button" class="chip" data-reason="' + U.esc(reason) + '">' + U.esc(reason) + '</button>').join('');
            const handle = MA.ui.layer({
                kind: 'modal',
                size: 'sm',
                title: 'رد سفارش #' + U.faDigits(order.code),
                icon: 'danger',
                body:
                    '<p class="layer-message">دلیل رد سفارش برای مشتری و در تاریخچه‌ی سفارش ثبت می‌شود.</p>' +
                    '<div class="mt-4">' + MA.form.textarea({ name: 'reason', label: 'دلیل رد سفارش', required: true, rows: 3, autofocus: true, maxlength: 200, placeholder: 'دلیل را بنویسید…' }) + '</div>' +
                    '<div class="choices mt-3">' + chips + '</div>',
                footer:
                    '<button type="button" class="btn btn-ghost" data-cancel>انصراف</button>' +
                    '<button type="button" class="btn btn-danger" data-submit>رد سفارش</button>',
            });
            const root = handle.root;
            const input = root.querySelector('[name="reason"]');
            root.querySelectorAll('[data-reason]').forEach(chip => {
                chip.addEventListener('click', () => {
                    input.value = chip.dataset.reason;
                    MA.form.clearError(input);
                    input.focus();
                });
            });
            root.querySelector('[data-cancel]').addEventListener('click', () => handle.close('cancel'));
            root.querySelector('[data-submit]').addEventListener('click', () => {
                const result = MA.form.validate(root, {
                    reason: [MA.form.required('دلیل رد سفارش را بنویسید'), MA.form.custom(value => String(value || '').trim().length < 3 ? 'دلیل رد سفارش را کامل‌تر بنویسید' : '')],
                });
                if (!result.ok) return;
                const reason = String(result.values.reason).trim();
                MA.store.commit(state => {
                    const target = MA.metrics.findOrder(state, orderId);
                    if (!target) return;
                    target.status = 'rejected';
                    target.rejectReason = reason;
                    target.timeline.push({ status: 'rejected', at: Date.now(), by: actor(), note: reason });
                    if (target.payment === 'online') target.paymentStatus = 'refunded';
                });
                handle.close('ok');
                MA.ui.toast('سفارش #' + U.faDigits(order.code) + ' رد شد', 'warning');
            });
        }

        const ACTION_ICON = { confirm: 'check', reject: 'close', prepare: 'hours', ready: 'check', ship: 'delivery', deliver: 'check' };
        const ACTION_STATUS = { confirm: 'confirmed', prepare: 'preparing', ready: 'ready', ship: 'out_for_delivery', deliver: 'delivered' };

        /** دکمه‌های اقدام برای وضعیت فعلی یک سفارش */
        function buttons(order, opts) {
            opts = opts || {};
            return S.actions(order).map(action =>
                '<button type="button" class="btn ' + (action.kind === 'danger' ? 'btn-danger-ghost' : 'btn-primary') + (opts.small ? ' btn-sm' : '') + (opts.block ? ' btn-block' : '') + '" ' +
                'data-action="' + action.act + '" data-id="' + U.esc(order.id) + '">' +
                MA.icons.icon(ACTION_ICON[action.act] || 'check') +
                '<span>' + action.label + '</span></button>'
            ).join('');
        }

        /**
         * اکشن‌های مشترک صفحات برای دکمه‌های وضعیت سفارش:
         * data-action="confirm|reject|prepare|ready|ship|deliver" و data-id
         */
        function pageActions() {
            const map = {
                reject: trigger => reject(trigger.dataset.id),
                open: trigger => MA.router.go('#/orders/' + trigger.dataset.id),
            };
            Object.keys(ACTION_STATUS).forEach(act => {
                map[act] = trigger => advance(trigger.dataset.id, ACTION_STATUS[act]);
            });
            return map;
        }

        return { advance: advance, reject: reject, buttons: buttons, pageActions: pageActions };
    })();
})();
