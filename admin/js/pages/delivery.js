/* ==========================================================================
   پنل مدیریت فروشگاه — تنظیمات ارسال و تحویل
   --------------------------------------------------------------------------
   به ازای هر شعبه: فعال/غیرفعال کردن ارسال و دریافت حضوری، حداقل مبلغ سفارش،
   زمان تقریبی آماده‌سازی، هزینه ارسال، ارسال رایگان و حداقل مبلغ آن.
   با پیش‌نمایشِ متنی که مشتری در کارت فروشگاه می‌بیند.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.delivery = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const F = MA.form;
        const ui = MA.ui;
        const I = (name, cls) => MA.icons.icon(name, cls);

        let box = null;
        let branchId = null;
        let draft = null;

        function branches() {
            return M.activeBranches(MA.store.state);
        }

        function pickBranch(params) {
            const list = branches();
            if (params && params.branch && list.some(b => b.id === params.branch)) return params.branch;
            if (branchId && list.some(b => b.id === branchId)) return branchId;
            const main = list.find(b => b.isMain) || list[0];
            return main ? main.id : null;
        }

        function loadDraft() {
            draft = Object.assign({ deliveryEnabled: true, pickupEnabled: true, minOrder: 0, deliveryFee: 0, freeDeliveryEnabled: false, freeDeliveryMin: 0, prepTime: 30 }, MA.store.state.delivery[branchId] || {});
        }

        /** متنی که مشتری در کارت فروشگاه می‌بیند */
        function summaryLine(d) {
            const parts = [];
            if (d.deliveryEnabled) {
                parts.push(d.deliveryFee > 0 ? 'هزینه‌ی ارسال ' + U.price(d.deliveryFee) + ' تومان' : 'ارسال رایگان');
                if (d.freeDeliveryEnabled && d.freeDeliveryMin > 0) parts.push('ارسال رایگان از ' + U.price(d.freeDeliveryMin) + ' تومان');
            }
            if (d.pickupEnabled) parts.push('دریافت حضوری');
            parts.push('آماده‌سازی ' + U.faDigits(d.prepTime) + ' دقیقه');
            return parts.join(' • ');
        }

        function previewHtml() {
            const store = MA.store.state.store;
            const branch = MA.store.state.branches.find(b => b.id === branchId);
            return '<aside class="flex flex-col gap-4">' +
                '<section class="card"><div class="card-h"><h2 class="card-title">' + I('eye') + 'پیش‌نمایش برای مشتری</h2></div><div class="card-b">' +
                '<div class="preview-card"><span class="thumb thumb-lg shrink-0">' + (store.logo ? '<img src="' + store.logo + '" alt="">' : '<span class="thumb thumb-lg img-tile">' + U.esc(store.logoEmoji) + '</span>') + '</span>' +
                '<div class="min-w-0 flex-1"><div class="font-bold">' + U.esc(branch ? branch.name : store.name) + '</div>' +
                '<div class="text-xs font-semibold mt-1 flex items-center gap-1"><span class="w-2 h-2 rounded-full" style="background: var(--primary)"></span>' +
                '<span>حداقل ' + U.toman(draft.minOrder) + '</span></div>' +
                '<div class="text-xs faint mt-0.5 leading-6">' + U.esc(summaryLine(draft)) + '</div></div></div>' +
                '</div></section>' +
                '<div class="alert alert-info">' + I('info') + '<div>حداقل مبلغ سفارش و هزینه‌ی ارسال هنگام ثبت سفارش برای مشتری بررسی می‌شود. اگر سفارش کمتر از حداقل باشد، ثبت نمی‌شود.</div></div>' +
                '</aside>';
        }

        function formHtml() {
            return '<form class="card lg:col-span-2" novalidate>' +
                '<div class="card-h"><h2 class="card-title">' + I('delivery') + 'تنظیمات ارسال و تحویل</h2></div>' +
                '<div class="card-b form-grid">' +
                F.switchRow({ name: 'deliveryEnabled', label: 'ارسال با پیک', desc: 'مشتری می‌تواند سفارش را برای آدرس خود ثبت کند.', checked: draft.deliveryEnabled }) +
                F.switchRow({ name: 'pickupEnabled', label: 'دریافت حضوری', desc: 'مشتری می‌تواند سفارش را از شعبه تحویل بگیرد.', checked: draft.pickupEnabled }) +
                '<hr class="divider">' +
                '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
                F.field({ name: 'minOrder', label: 'حداقل مبلغ سفارش (تومان)', value: draft.minOrder, required: true, inputmode: 'numeric' }) +
                F.field({ name: 'deliveryFee', label: 'هزینه‌ی ارسال (تومان)', value: draft.deliveryFee, required: true, inputmode: 'numeric' }) +
                F.field({ name: 'prepTime', label: 'زمان تقریبی آماده‌سازی (دقیقه)', value: draft.prepTime, required: true, inputmode: 'numeric' }) +
                '</div>' +
                '<hr class="divider">' +
                F.switchRow({ name: 'freeDeliveryEnabled', label: 'ارسال رایگان', desc: 'برای سفارش‌های بالای یک مبلغ، هزینه‌ی ارسال برداشته می‌شود.', checked: draft.freeDeliveryEnabled }) +
                '<div data-free-min' + (draft.freeDeliveryEnabled ? '' : ' hidden') + '>' +
                F.field({ name: 'freeDeliveryMin', label: 'حداقل مبلغ برای ارسال رایگان (تومان)', value: draft.freeDeliveryMin, required: true, inputmode: 'numeric' }) +
                '</div>' +
                '</div></form>';
        }

        function render() {
            if (!box) return;
            if (!branchId) {
                box.innerHTML = ui.pageHead({ title: 'ارسال و تحویل', desc: '' }) + '<div class="card">' + ui.empty({ icon: 'delivery', title: 'شعبه‌ای وجود ندارد', text: 'برای تنظیم ارسال اول یک شعبه بسازید.', action: '<a class="btn btn-primary mt-2" href="#/branches">مدیریت شعب</a>' }) + '</div>';
                return;
            }
            if (!draft) loadDraft();
            box.innerHTML = ui.pageHead({
                title: 'ارسال و تحویل',
                desc: 'روش‌های دریافت سفارش، هزینه‌ی ارسال و زمان آماده‌سازی را برای هر شعبه تنظیم کنید.',
            }) +
                '<div class="seg seg-primary mb-4 max-w-full" role="group" aria-label="انتخاب شعبه">' + branches().map(branch =>
                    '<button type="button" data-action="branch" data-id="' + U.esc(branch.id) + '" aria-pressed="' + (branch.id === branchId) + '">' + U.esc(branch.name) + '</button>'
                ).join('') + '</div>' +
                '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">' + formHtml() + previewHtml() + '</div>' +
                '<div class="sticky-save" data-save-bar hidden>' +
                '<button type="button" class="btn btn-ghost" data-discard>واگذاری تغییرات</button>' +
                '<button type="button" class="btn btn-primary" data-save>' + I('check') + '<span>ذخیره‌ی تنظیمات</span></button>' +
                '</div>';
        }

        function sync(field, value) {
            draft[field] = value;
            box.querySelector('[data-save-bar]').hidden = false;
            const freeMin = box.querySelector('[data-free-min]');
            if (freeMin) freeMin.hidden = !draft.freeDeliveryEnabled;
            const aside = box.querySelector('aside');
            if (aside) aside.outerHTML = previewHtml();
        }

        function save() {
            const form = box.querySelector('form');
            const result = F.validate(form, {
                minOrder: [F.required('حداقل مبلغ سفارش را وارد کنید'), F.integer('مبلغ را به عدد وارد کنید'), F.min(0, 'مبلغ نمی‌تواند منفی باشد')],
                deliveryFee: [F.required('هزینه‌ی ارسال را وارد کنید'), F.integer('مبلغ را به عدد وارد کنید'), F.min(0, 'مبلغ نمی‌تواند منفی باشد')],
                prepTime: [F.required('زمان آماده‌سازی را وارد کنید'), F.integer('زمان را به دقیقه وارد کنید'), F.min(1, 'زمان آماده‌سازی دست‌کم ۱ دقیقه است'), F.max(600, 'زمان بیش از حد بزرگ است')],
                freeDeliveryMin: draft.freeDeliveryEnabled
                    ? [F.required('حداقل مبلغ ارسال رایگان را وارد کنید'), F.integer('مبلغ را به عدد وارد کنید'), F.min(1, 'این مبلغ باید دست‌کم ۱ تومان باشد'), F.custom(v => Number(U.num(v)) < draft.minOrder ? 'برای ارسال رایگان، این مبلغ نباید کمتر از حداقل سفارش باشد' : '')]
                    : [],
            });
            if (!result.ok) return;
            const values = result.values;
            if (!values.deliveryEnabled && !values.pickupEnabled) {
                ui.toast('حداقل یکی از روش‌های «ارسال» یا «دریافت حضوری» باید فعال باشد', 'warning');
                return;
            }
            const next = {
                deliveryEnabled: Boolean(values.deliveryEnabled),
                pickupEnabled: Boolean(values.pickupEnabled),
                minOrder: Number(U.num(values.minOrder)),
                deliveryFee: Number(U.num(values.deliveryFee)),
                prepTime: Number(U.num(values.prepTime)),
                freeDeliveryEnabled: Boolean(values.freeDeliveryEnabled),
                freeDeliveryMin: values.freeDeliveryEnabled ? Number(U.num(values.freeDeliveryMin)) : 0,
            };
            MA.store.commit(state => { state.delivery[branchId] = next; });
            draft = null;
            render();
            const branch = MA.store.state.branches.find(b => b.id === branchId);
            ui.toast('تنظیمات ارسال «' + branch.name + '» ذخیره شد', 'success');
        }

        /** اتصال یک‌باره‌ی رویدادها به ظرف صفحه؛ فرم با هر رندر عوض می‌شود اما ظرف ثابت است */
        function bind() {
            box.addEventListener('input', event => {
                const field = event.target;
                if (!field.name || field.type === 'checkbox') return;
                sync(field.name, U.num(field.value) === null ? field.value : U.num(field.value));
            });
            box.addEventListener('change', event => {
                const field = event.target;
                if (field.type === 'checkbox' && field.name) sync(field.name, field.checked);
            });
            box.addEventListener('click', event => {
                if (event.target.closest('[data-save]')) save();
                else if (event.target.closest('[data-discard]')) { draft = null; render(); ui.toast('تغییرات واگذارته شد', 'info', { duration: 1800 }); }
            });
            box.addEventListener('submit', event => { event.preventDefault(); save(); });
        }

        const actions = {
            branch: trigger => {
                if (trigger.dataset.id === branchId) return;
                branchId = trigger.dataset.id;
                draft = null;
                render();
            },
        };

        function mount(root, params) {
            branchId = pickBranch(params);
            draft = null;
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            render();
            bind();
            return MA.store.subscribe(() => { if (!box.querySelector('[data-save-bar]') || box.querySelector('[data-save-bar]').hidden) { draft = null; render(); } });
        }

        return { id: 'delivery', title: 'ارسال و تحویل', nav: 'delivery', mount: mount, actions: actions };
    })();
})();
