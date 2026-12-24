/* ==========================================================================
   پنل مدیریت فروشگاه — مدیریت شعب
   --------------------------------------------------------------------------
   کارت هر شعبه با وضعیت لحظه‌ای (باز/بسته/تعطیلی موقت)، افزودن و ویرایش در Modal،
   فعال/غیرفعال کردن و حذف نرم (سفارش‌ها و گزارش‌های قبلی حفظ می‌شوند).
   حداقل مبلغ سفارش و زمان آماده‌سازی در همین فرم ویرایش می‌شوند و همان مقادیر در
   تنظیمات ارسال شعبه ذخیره می‌شوند (یک منبع واحد).
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.branches = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const ui = MA.ui;
        const E = MA.editors;
        const I = (name, cls) => MA.icons.icon(name, cls);

        let box = null;

        function statusTone(status) {
            return status.open ? 'success' : (status.code === 'temporary' ? 'warning' : 'neutral');
        }

        function defaultWeek() {
            return U.WEEK_DAYS.map((name, day) => ({ day: day, enabled: true, ranges: [{ open: '11:00', close: '23:00' }] }));
        }

        function cardHtml(branch) {
            const state = MA.store.state;
            const now = Date.now();
            const status = M.branchStatus(state, branch, now);
            const delivery = state.delivery[branch.id] || {};
            return '<article class="card flex flex-col">' +
                '<div class="card-b pb-0">' +
                '<div class="flex items-start justify-between gap-3">' +
                '<div class="flex items-center gap-3 min-w-0"><span class="thumb thumb-lg img-tile" aria-hidden="true">' + I('branches') + '</span>' +
                '<div class="min-w-0"><h2 class="font-bold text-[15px] leading-6 flex items-center gap-2 flex-wrap">' + U.esc(branch.name) +
                (branch.isMain ? ' ' + ui.badge('شعبه اصلی', 'primary', 'no-dot') : '') + '</h2>' +
                '<div class="text-xs faint leading-6">' + U.esc(branch.address) + '</div></div></div>' +
                ui.badge(U.esc(status.label), statusTone(status), 'shrink-0') +
                '</div>' +
                '<dl class="kv mt-4">' +
                '<dt>شماره تماس</dt><dd>' + U.ltr(branch.phone) + '</dd>' +
                '<dt>حداقل مبلغ سفارش</dt><dd>' + U.toman(delivery.minOrder || 0) + '</dd>' +
                '<dt>زمان آماده‌سازی</dt><dd>' + U.faDigits(delivery.prepTime || 0) + ' دقیقه</dd>' +
                '<dt>ساعات امروز</dt><dd>' + U.esc(M.todayText(state, branch, now)) + '</dd>' +
                '</dl>' +
                (status.code === 'temporary' && status.reason ? '<div class="note-box mt-3">دلیل تعطیلی: ' + U.esc(status.reason) + '</div>' : '') +
                '<div class="text-xs faint mt-3 leading-6">' + U.esc(status.detail) + '</div>' +
                '</div>' +
                '<div class="card-b mt-auto pt-3 flex items-center justify-between gap-2 flex-wrap">' +
                '<div class="flex gap-2 flex-wrap">' +
                '<a class="btn btn-secondary btn-sm" href="#/hours?branch=' + U.esc(branch.id) + '">' + I('hours') + 'ساعات کاری</a>' +
                '<a class="btn btn-secondary btn-sm" href="#/delivery?branch=' + U.esc(branch.id) + '">' + I('delivery') + 'ارسال و تحویل</a>' +
                '</div>' +
                '<button type="button" class="icon-btn" data-action="branch-menu" data-id="' + U.esc(branch.id) + '" aria-label="گزینه‌های ' + U.esc(branch.name) + '" aria-haspopup="menu" aria-expanded="false">' + I('more') + '</button>' +
                '</div></article>';
        }

        function render() {
            if (!box) return;
            const state = MA.store.state;
            const list = M.activeBranches(state);
            box.innerHTML = ui.pageHead({
                title: 'مدیریت شعب',
                desc: 'شعبه‌های فروشگاه را مدیریت کنید. ساعات کاری و تنظیمات ارسال برای هر شعبه جداگانه تنظیم می‌شود.',
                actions: '<button type="button" class="btn btn-primary" data-action="branch-new">' + I('plus') + '<span>شعبه جدید</span></button>',
            }) +
                (list.length
                    ? '<div class="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-4">' + list.map(cardHtml).join('') + '</div>'
                    : '<div class="card">' + ui.empty({ icon: 'branches', title: 'شعبه‌ای وجود ندارد', text: 'اولین شعبه‌ی فروشگاه را اضافه کنید.', action: '<button type="button" class="btn btn-primary mt-2" data-action="branch-new">افزودن شعبه</button>' }) + '</div>');
        }

        function openMenu(trigger) {
            const branch = MA.store.state.branches.find(b => b.id === trigger.dataset.id);
            if (!branch) return;
            MA.ui.pop(trigger,
                '<div class="pop-head">' + U.esc(branch.name) + '</div><div class="pop-sep"></div>' +
                '<button type="button" class="pop-item" data-action="branch-edit" data-id="' + U.esc(branch.id) + '">' + I('edit') + 'ویرایش اطلاعات</button>' +
                '<button type="button" class="pop-item" data-action="branch-toggle" data-id="' + U.esc(branch.id) + '">' + I(branch.isActive ? 'pause' : 'play') + (branch.isActive ? 'غیرفعال کردن شعبه' : 'فعال کردن شعبه') + '</button>' +
                '<div class="pop-sep"></div>' +
                '<button type="button" class="pop-item danger" data-action="branch-delete" data-id="' + U.esc(branch.id) + '">' + I('trash') + 'حذف شعبه</button>');
        }

        function openEditor(id) {
            const state = MA.store.state;
            const branch = id ? state.branches.find(b => b.id === id) : null;
            const template = state.delivery[(M.activeBranches(state)[0] || {}).id] || {};
            E.branch({
                branch: branch,
                delivery: branch ? state.delivery[branch.id] : template,
                onSave: values => saveBranch(values, id),
            });
        }

        function saveBranch(values, id) {
            let created = '';
            MA.store.commit(state => {
                if (values.isMain) state.branches.forEach(other => { if (other.id !== id) other.isMain = false; });
                if (id) {
                    const branch = state.branches.find(b => b.id === id);
                    if (!branch) return;
                    Object.assign(branch, { name: values.name, phone: values.phone, address: values.address, isActive: values.isActive, isMain: values.isMain });
                    if (!state.delivery[id]) state.delivery[id] = { deliveryEnabled: true, pickupEnabled: true, deliveryFee: 0, freeDeliveryEnabled: false, freeDeliveryMin: 0 };
                    state.delivery[id].minOrder = values.minOrder;
                    state.delivery[id].prepTime = values.prepTime;
                    return;
                }
                created = U.uid('br');
                state.branches.push({ id: created, name: values.name, phone: values.phone, address: values.address, isActive: values.isActive, isMain: values.isMain, archived: false });
                const first = Object.keys(state.delivery).map(key => state.delivery[key])[0];
                state.delivery[created] = Object.assign({}, first || { deliveryEnabled: true, pickupEnabled: true, deliveryFee: 30000, freeDeliveryEnabled: false, freeDeliveryMin: 0 }, { minOrder: values.minOrder, prepTime: values.prepTime, deliveryEnabled: true, pickupEnabled: true });
                state.workingHours[created] = defaultWeek();
            });
            if (created) {
                ui.toast('شعبه «' + values.name + '» ساخته شد', 'success', {
                    duration: 7000,
                    action: { label: 'تنظیم ساعات کاری', onClick: () => MA.router.go('#/hours?branch=' + created) },
                });
            } else {
                ui.toast('اطلاعات شعبه به‌روز شد', 'success');
            }
        }

        function toggle(id) {
            const state = MA.store.state;
            const branch = state.branches.find(b => b.id === id);
            if (!branch) return;
            const activeCount = state.branches.filter(b => !b.archived && b.isActive).length;
            if (branch.isActive && activeCount <= 1) {
                ui.toast('حداقل یک شعبه باید فعال بماند', 'warning');
                return;
            }
            MA.store.commit(s => { s.branches.find(b => b.id === id).isActive = !branch.isActive; });
            ui.toast(branch.isActive ? 'شعبه «' + branch.name + '» غیرفعال شد' : 'شعبه «' + branch.name + '» فعال شد', 'info');
        }

        function remove(id) {
            const state = MA.store.state;
            const branch = state.branches.find(b => b.id === id);
            if (!branch) return;
            if (M.activeBranches(state).length <= 1) {
                ui.toast('آخرین شعبه را نمی‌توان حذف کرد', 'warning');
                return;
            }
            ui.confirm({
                title: 'حذف شعبه',
                message: 'شعبه‌ی «' + branch.name + '» از لیست شعب حذف می‌شود و دیگر سفارش نمی‌گیرد. سفارش‌ها و گزارش‌های قبلی این شعبه دست‌نخورده می‌مانند.',
                confirmText: 'حذف شعبه',
                danger: true,
            }).then(ok => {
                if (!ok) return;
                MA.store.commit(s => {
                    branch.archived = true;
                    branch.isActive = false;
                    if (branch.isMain) {
                        branch.isMain = false;
                        const next = M.activeBranches(s)[0];
                        if (next) next.isMain = true;
                    }
                });
                ui.toast('شعبه حذف شد', 'success');
            });
        }

        const actions = {
            'branch-new': () => openEditor(''),
            'branch-menu': trigger => openMenu(trigger),
            'branch-edit': trigger => openEditor(trigger.dataset.id),
            'branch-toggle': trigger => toggle(trigger.dataset.id),
            'branch-delete': trigger => remove(trigger.dataset.id),
        };

        function mount(root, params) {
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            render();
            if (params && params.new) openEditor('');
            return MA.store.subscribe(render);
        }

        return { id: 'branches', title: 'مدیریت شعب', nav: 'branches', mount: mount, actions: actions };
    })();
})();
