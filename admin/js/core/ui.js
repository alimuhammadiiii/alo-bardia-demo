/* ==========================================================================
   پنل مدیریت فروشگاه — رابط کاربری مشترک
   --------------------------------------------------------------------------
   ۱) Toast                ۲) لایه‌ها: Modal، Drawer، Sheet (با نگه‌داشتن فوکوس)
   ۳) منوی بازشو (Popover) ۴) اجزای کوچک: Badge، آواتار، ستاره، KPI، حالت خالی
   ========================================================================== */
(function () {
    'use strict';
    MA.ui = (function () {
        const U = MA.U;
        const I = (name, cls) => MA.icons.icon(name, cls);

        let overlayRoot = null;
        let toastRegion = null;

        /* ---------- ۱) Toast ---------- */

        const TOAST_ICON = { success: 'check', error: 'error', warning: 'warning', info: 'info' };

        /**
         * نمایش اعلان کوتاه.
         * @param {string} message متن پیام
         * @param {'success'|'error'|'warning'|'info'} [type]
         * @param {{duration?: number, action?: {label: string, onClick: Function}}} [opts]
         */
        function toast(message, type, opts) {
            type = TOAST_ICON[type] ? type : 'info';
            opts = opts || {};
            const node = U.el(
                '<div class="toast toast-' + type + '" role="status">' +
                I(TOAST_ICON[type]) +
                '<span class="toast-text"></span>' +
                (opts.action ? '<button type="button" class="toast-action"></button>' : '') +
                '<button type="button" class="toast-close" aria-label="بستن پیام">' + I('close') + '</button>' +
                '</div>'
            );
            node.querySelector('.toast-text').textContent = message;
            let timer = null;
            const dismiss = () => {
                clearTimeout(timer);
                node.classList.add('leaving');
                setTimeout(() => node.remove(), 240);
            };
            const action = node.querySelector('.toast-action');
            if (action && opts.action) {
                action.textContent = opts.action.label;
                action.addEventListener('click', () => { dismiss(); opts.action.onClick(); });
            }
            node.querySelector('.toast-close').addEventListener('click', dismiss);
            while (toastRegion.children.length >= 3) toastRegion.firstElementChild.remove();
            toastRegion.appendChild(node);
            timer = setTimeout(dismiss, opts.duration || (type === 'error' ? 5200 : 3400));
            return dismiss;
        }

        function copy(text, message) {
            U.copyText(text).then(
                () => toast(message || 'کپی شد', 'success', { duration: 1800 }),
                () => toast('کپی انجام نشد', 'error')
            );
        }

        /* ---------- ۲) لایه‌ها ---------- */

        const stack = [];
        let lastFocus = null;

        function syncLock() {
            document.documentElement.setAttribute('data-lock', stack.length ? '1' : '0');
        }

        function focusables(panel) {
            return Array.from(panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
                .filter(node => node.offsetParent !== null);
        }

        /**
         * باز کردن یک لایه.
         * opts: { kind: 'modal'|'drawer'|'sheet', size: 'sm'|'md'|'lg'|'xl', title, body, footer,
         *         icon: 'danger'|'warning'|'primary', closable, closeOnBackdrop, onClose }
         * خروجی: { root, close }
         */
        function layer(opts) {
            opts = opts || {};
            const kind = opts.kind || 'modal';
            const wrap = U.el('<div class="layer layer-' + kind + ' layer-' + (opts.size || 'md') + '" role="presentation"></div>');
            const backdrop = U.el('<div class="layer-backdrop" data-action="close-layer" aria-label="بستن"></div>');
            const panel = U.el('<div class="layer-panel" role="dialog" aria-modal="true" tabindex="-1"></div>');
            if (kind === 'sheet') panel.appendChild(U.el('<div class="layer-grab" aria-hidden="true"></div>'));

            if (!stack.length) lastFocus = document.activeElement;
            let titleId = '';
            if (opts.title) {
                titleId = U.uid('lt');
                const head = U.el('<div class="layer-head"><h2 class="layer-title" id="' + titleId + '"></h2></div>');
                head.querySelector('.layer-title').textContent = opts.title;
                if (opts.closable !== false) {
                    const close = U.el('<button type="button" class="icon-btn" data-action="close-layer" aria-label="بستن">' + I('close') + '</button>');
                    head.appendChild(close);
                }
                panel.appendChild(head);
            }
            if (titleId) panel.setAttribute('aria-labelledby', titleId);

            const body = U.el('<div class="layer-body"></div>');
            if (opts.icon) {
                const map = { danger: 'trash', warning: 'warning', primary: 'info' };
                body.appendChild(U.el('<div class="layer-icon ' + opts.icon + '">' + I(map[opts.icon] || 'info') + '</div>'));
            }
            mount(body, opts.body);
            panel.appendChild(body);
            if (opts.footer) {
                const foot = U.el('<div class="layer-foot"></div>');
                mount(foot, opts.footer);
                panel.appendChild(foot);
            }

            let closed = false;
            const entry = {
                wrap: wrap, panel: panel, closable: opts.closable !== false,
                close: function (result) {
                    if (closed) return;
                    closed = true;
                    const index = stack.indexOf(entry);
                    if (index !== -1) stack.splice(index, 1);
                    wrap.classList.remove('open');
                    setTimeout(() => wrap.remove(), 220);
                    syncLock();
                    if (!stack.length && lastFocus && typeof lastFocus.focus === 'function' && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
                    if (typeof opts.onClose === 'function') opts.onClose(result);
                },
            };

            backdrop.addEventListener('click', () => { if (opts.closeOnBackdrop !== false && entry.closable) entry.close('backdrop'); });
            wrap.appendChild(backdrop);
            wrap.appendChild(panel);
            overlayRoot.appendChild(wrap);
            stack.push(entry);
            syncLock();
            // کلاس باز شدن بعد از یک reflow اجباری اعمال می‌شود تا انیمیشن اجرا شود؛
            // بدون requestAnimationFrame تا پنجره در تبِ پس‌زمینه هم بی‌درنگ باز شود
            void wrap.offsetWidth;
            wrap.classList.add('open');
            // فوکوس اولیه روی خودِ پنل (بدون حلقه‌ی فوکوس روی دکمه) مگر فیلدی با autofocus موجود باشد
            const target = panel.querySelector('[autofocus]') || panel;
            target.focus({ preventScroll: true });
            return { root: panel, wrap: wrap, close: entry.close };
        }

        function mount(parent, content) {
            if (content == null) return;
            if (typeof content === 'string') parent.insertAdjacentHTML('beforeend', content);
            else parent.appendChild(content);
        }

        /** بستن فوری همه‌ی لایه‌ها (هنگام تغییر مسیر) */
        function closeLayers() {
            stack.slice().forEach(entry => {
                entry.wrap.classList.remove('open');
                entry.wrap.remove();
            });
            stack.length = 0;
            syncLock();
        }

        function closeTopLayer() {
            for (let i = stack.length - 1; i >= 0; i--) {
                if (stack[i].closable) { stack[i].close('escape'); return true; }
            }
            return false;
        }

        /**
         * پنجره‌ی تأیید برای عملیات حساس.
         * opts: { title, message, confirmText, cancelText, danger }
         */
        function confirm(opts) {
            opts = opts || {};
            return new Promise(resolve => {
                let decided = false;
                const done = value => { decided = true; handle.close(value); resolve(value); };
                const handle = layer({
                    kind: 'modal',
                    size: 'sm',
                    title: opts.title || 'تأیید عملیات',
                    icon: opts.danger ? 'danger' : 'warning',
                    body: '<p class="layer-message"></p>',
                    footer:
                        '<button type="button" class="btn btn-ghost" data-cancel>' + U.esc(opts.cancelText || 'انصراف') + '</button>' +
                        '<button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-ok autofocus>' + U.esc(opts.confirmText || 'تأیید') + '</button>',
                    onClose: value => { if (!decided) resolve(value === 'ok'); },
                });
                handle.root.querySelector('.layer-message').textContent = opts.message || 'آیا از انجام این عملیات مطمئن هستید؟';
                handle.root.querySelector('[data-ok]').addEventListener('click', () => done(true));
                handle.root.querySelector('[data-cancel]').addEventListener('click', () => done(false));
            });
        }

        /* ---------- ۳) منوی بازشو ---------- */

        let openedPop = null;

        function closePops() {
            if (!openedPop) return;
            openedPop.trigger.setAttribute('aria-expanded', 'false');
            openedPop.node.remove();
            document.removeEventListener('pointerdown', onOutsidePointer, true);
            openedPop = null;
        }

        function onOutsidePointer(event) {
            if (!openedPop) return;
            const target = event.target;
            if (openedPop.node.contains(target) || openedPop.trigger.contains(target)) return;
            closePops();
        }

        /**
         * باز کردن منوی بازشوی چسبیده به یک دکمه.
         * @param {Element} trigger دکمه‌ی بازکننده
         * @param {string} html محتوای منو
         * @param {{sticky?: boolean}} [opts] sticky=true: با کلیک روی آیتم بسته نمی‌شود
         */
        function pop(trigger, html, opts) {
            closePops();
            const node = U.el('<div class="pop below" role="menu"></div>');
            node.innerHTML = html;
            document.body.appendChild(node);
            const opened = { trigger: trigger, node: node };
            openedPop = opened;
            trigger.setAttribute('aria-expanded', 'true');

            const place = () => {
                const rect = trigger.getBoundingClientRect();
                const width = node.offsetWidth;
                const height = node.offsetHeight;
                const margin = 8;
                const above = window.innerHeight - rect.bottom < height + 14 && rect.top > window.innerHeight - rect.bottom;
                let top = above ? rect.top - height - 6 : rect.bottom + 6;
                top = U.clamp(top, margin, Math.max(margin, window.innerHeight - height - margin));
                const left = U.clamp(rect.right - width, margin, Math.max(margin, window.innerWidth - width - margin));
                node.style.top = top + 'px';
                node.style.left = left + 'px';
                node.classList.toggle('above', above);
                node.classList.toggle('below', !above);
            };
            place();
            void node.offsetWidth;
            node.classList.add('open');

            if (!(opts && opts.sticky)) {
                node.addEventListener('click', () => closePops());
            }
            setTimeout(() => document.addEventListener('pointerdown', onOutsidePointer, true), 0);
            window.addEventListener('resize', closePops, { once: true });
            document.addEventListener('scroll', closePops, true, { once: true });
            return node;
        }

        /* ---------- رویدادهای سراسری کیبورد ---------- */

        function onKeyDown(event) {
            if (event.key === 'Escape') {
                if (openedPop) { closePops(); event.preventDefault(); return; }
                if (MA.layout && MA.layout.closeNav()) { event.preventDefault(); return; }
                if (stack.length && closeTopLayer()) { event.preventDefault(); }
                return;
            }
            if (event.key === 'Tab' && stack.length) {
                const panel = stack[stack.length - 1].panel;
                const items = focusables(panel);
                if (!items.length) { event.preventDefault(); panel.focus(); return; }
                const first = items[0];
                const last = items[items.length - 1];
                const active = document.activeElement;
                if (event.shiftKey && (active === first || active === panel)) { event.preventDefault(); last.focus(); }
                else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
                else if (!panel.contains(active)) { event.preventDefault(); first.focus(); }
            }
        }

        /* ---------- ۴) اجزای کوچک (رشته HTML) ---------- */

        function badge(text, tone, extra) {
            return '<span class="badge badge-' + tone + (extra ? ' ' + extra : '') + '">' + text + '</span>';
        }

        function statusBadge(order) {
            const S = MA.orderStatus;
            return badge(U.esc(S.label(order.status, order.type)), S.BADGE[order.status] || 'neutral');
        }

        function paymentBadge(status) {
            const info = MA.orderStatus.PAYMENT_STATUS[status] || { label: status, badge: 'neutral' };
            return badge(U.esc(info.label), info.badge, 'no-dot');
        }

        function typeChip(type) {
            const info = MA.orderStatus.TYPE[type] || { label: type, long: type };
            return '<span class="chip">' + I(type === 'delivery' ? 'delivery' : 'bag') + U.esc(info.long) + '</span>';
        }

        function avatar(name, size, neutral) {
            return '<span class="avatar' + (size ? ' avatar-' + size : '') + (neutral ? ' avatar-neutral' : '') + '" aria-hidden="true">' + U.esc(U.initials(name)) + '</span>';
        }

        function stars(rating) {
            let html = '<span class="stars" role="img" aria-label="امتیاز ' + U.faDigits(rating) + ' از ۵">';
            for (let i = 1; i <= 5; i++) html += I('star', i <= rating ? '' : 'off');
            return html + '</span>';
        }

        function pageHead(opts) {
            return '<div class="page-head"><div class="min-w-0">' +
                '<h1 class="page-title">' + opts.title + '</h1>' +
                (opts.desc ? '<p class="page-desc">' + opts.desc + '</p>' : '') +
                '</div>' + (opts.actions ? '<div class="page-actions">' + opts.actions + '</div>' : '') + '</div>';
        }

        function kpi(opts) {
            const text = String(opts.value);
            const long = text.length > 9; // اعداد بلند با اندازه‌ی کوچک‌تر تا در کارت جا شوند
            return '<div class="kpi">' +
                '<div class="kpi-top"><span class="kpi-label">' + opts.label + '</span><span class="kpi-icon ' + (opts.tone || '') + '">' + I(opts.icon || 'info') + '</span></div>' +
                '<div class="kpi-line"><span class="kpi-value' + (long ? ' kpi-value-long' : '') + '">' + text + '</span>' + (opts.unit ? '<span class="kpi-unit">' + opts.unit + '</span>' : '') + '</div>' +
                (opts.foot ? '<div class="kpi-foot">' + opts.foot + '</div>' : '') +
                '</div>';
        }

        /** تغییر نسبت به بازه‌ی قبل: سبز/قرمز/خاکستری */
        function delta(value, invert) {
            if (value === null || value === undefined || !Number.isFinite(value)) return '<span class="delta flat">بدون مقایسه</span>';
            const rounded = Math.round(value * 10) / 10;
            const good = invert ? rounded <= 0 : rounded >= 0;
            if (Math.abs(rounded) < 0.05) return '<span class="delta flat">بدون تغییر</span>';
            return '<span class="delta ' + (good ? 'up' : 'down') + '">' + I(rounded > 0 ? 'arrow-up' : 'arrow-down') + U.signedPct(rounded) + '</span>';
        }

        function empty(opts) {
            return '<div class="empty">' +
                '<div class="empty-icon">' + I(opts.icon || 'inbox') + '</div>' +
                '<div class="empty-title">' + opts.title + '</div>' +
                (opts.text ? '<p class="empty-text">' + opts.text + '</p>' : '') +
                (opts.action || '') +
                '</div>';
        }

        function skeleton(rows) {
            let html = '';
            for (let i = 0; i < (rows || 4); i++) html += '<div class="skel" style="height:44px"></div>';
            return html;
        }

        function init() {
            overlayRoot = U.byId('overlay-root');
            toastRegion = U.byId('toast-region');
            document.addEventListener('keydown', onKeyDown);
            document.addEventListener('error', event => {
                // تصویر ناموجود → کاشی جایگزین، بدون شکستن چیدمان
                const image = event.target;
                if (image instanceof HTMLImageElement && image.dataset.fallback !== '1' && image.closest('.thumb, .gallery-item')) {
                    image.dataset.fallback = '1';
                    image.src = '../assets/img/placeholder.svg';
                }
            }, true);
        }

        return {
            toast: toast, copy: copy,
            layer: layer, confirm: confirm, closeLayers: closeLayers, closePops: closePops,
            pop: pop,
            badge: badge, statusBadge: statusBadge, paymentBadge: paymentBadge, typeChip: typeChip,
            avatar: avatar, stars: stars, pageHead: pageHead, kpi: kpi, delta: delta, empty: empty, skeleton: skeleton,
            init: init,
            actions: {
                'close-layer': trigger => {
                    const wrap = trigger.closest('.layer');
                    const entry = stack.find(item => item.wrap === wrap);
                    if (entry) entry.close('close');
                },
                'close-pop': () => closePops(),
                'copy': trigger => copy(trigger.dataset.copy || trigger.textContent.trim(), trigger.dataset.copyMessage),
            },
        };
    })();
})();
