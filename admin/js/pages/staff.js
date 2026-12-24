/* ==========================================================================
   پنل مدیریت فروشگاه — مدیریت پرسنل
   --------------------------------------------------------------------------
   اعضای تیم با نقش‌های نمایشی (مدیر، اپراتور سفارش‌ها، مسئول شعبه)، اختصاص به شعب،
   فعال/غیرفعال کردن، ویرایش و حذف. در این نسخه احراز هویت و سطح دسترسی واقعی
   وجود ندارد؛ ساختار رابط کاربری برای نمایش این قابلیت آماده است.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.staff = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const ui = MA.ui;
        const E = MA.editors;
        const I = (name, cls) => MA.icons.icon(name, cls);

        let box = null;

        function fullName(member) {
            return member.firstName + ' ' + member.lastName;
        }

        function branchChips(member) {
            const state = MA.store.state;
            if (member.role === 'manager') return '<span class="chip chip-soft">همه‌ی شعب</span>';
            const names = member.branchIds
                .map(id => state.branches.find(b => b.id === id))
                .filter(Boolean)
                .map(b => U.esc(b.name));
            return names.length ? names.map(name => '<span class="chip chip-soft">' + name + '</span>').join(' ') : '<span class="cell-sub">بدون شعبه</span>';
        }

        function render() {
            if (!box) return;
            const state = MA.store.state;
            const roles = MA.catalog.ROLES;
            const list = state.staff.slice();
            const active = list.filter(m => m.isActive).length;

            const rows = list.map(member => ({
                attrs: 'data-staff="' + U.esc(member.id) + '"',
                cells: [
                    '<span class="cell-prod">' + ui.avatar(fullName(member), '', !member.isActive) + '<div><span class="cell-main">' + U.esc(fullName(member)) + '</span><span class="cell-sub">' + U.ltr(member.phone) + '</span></div></span>',
                    '<span class="chip">' + U.esc(roles[member.role].label) + '</span>',
                    '<div class="flex flex-wrap gap-1">' + branchChips(member) + '</div>',
                    '<div class="flex items-center gap-2"><label class="switch"><input type="checkbox" data-staff-toggle="' + U.esc(member.id) + '"' + (member.isActive ? ' checked' : '') + ' aria-label="فعال بودن ' + U.esc(fullName(member)) + '"><span class="switch-track"><span class="switch-thumb"></span></span></label>' +
                    '<span class="text-xs faint hidden xl:inline">' + (member.isActive ? 'فعال' : 'غیرفعال') + '</span></div>',
                    '<div class="row-actions">' +
                    '<button type="button" class="btn btn-ghost btn-sm btn-icon" data-action="staff-edit" data-id="' + U.esc(member.id) + '" aria-label="ویرایش" title="ویرایش">' + I('edit') + '</button>' +
                    '<button type="button" class="btn btn-danger-ghost btn-sm btn-icon" data-action="staff-delete" data-id="' + U.esc(member.id) + '" aria-label="حذف" title="حذف">' + I('trash') + '</button>' +
                    '</div>',
                ],
                card:
                    '<div class="dl-card static">' +
                    '<div class="dl-card-head"><div class="flex items-center gap-3">' + ui.avatar(fullName(member)) + '<div><span class="dl-card-title">' + U.esc(fullName(member)) + '</span><div class="cell-sub">' + U.ltr(member.phone) + '</div></div></div>' +
                    '<label class="switch"><input type="checkbox" data-staff-toggle="' + U.esc(member.id) + '"' + (member.isActive ? ' checked' : '') + ' aria-label="فعال بودن"><span class="switch-track"><span class="switch-thumb"></span></span></label></div>' +
                    '<div class="dl-card-row"><span>نقش</span><b>' + U.esc(roles[member.role].label) + '</b></div>' +
                    '<div class="dl-card-row"><span>شعبه</span><span class="flex flex-wrap gap-1 justify-end">' + branchChips(member) + '</span></div>' +
                    '<div class="dl-card-foot"><span class="text-xs faint">' + (member.isActive ? 'عضو فعال' : 'غیرفعال') + '</span>' +
                    '<div class="row-actions"><button type="button" class="btn btn-ghost btn-sm btn-icon" data-action="staff-edit" data-id="' + U.esc(member.id) + '" aria-label="ویرایش">' + I('edit') + '</button>' +
                    '<button type="button" class="btn btn-danger-ghost btn-sm btn-icon" data-action="staff-delete" data-id="' + U.esc(member.id) + '" aria-label="حذف">' + I('trash') + '</button></div></div>' +
                    '</div>',
            }));

            box.innerHTML = ui.pageHead({
                title: 'مدیریت پرسنل',
                desc: 'اعضای تیم فروشگاه و نقش هر نفر. در این نسخه‌ی نمایشی سطح دسترسی واقعی اعمال نمی‌شود و ساختار آماده‌ی نمایش است.',
                actions: '<button type="button" class="btn btn-primary" data-action="staff-new">' + I('plus') + '<span>افزودن پرسنل</span></button>',
            }) +
                '<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">' +
                ui.kpi({ label: 'همه‌ی اعضا', value: U.faDigits(list.length), icon: 'staff', tone: 'primary' }) +
                ui.kpi({ label: 'اعضای فعال', value: U.faDigits(active), icon: 'check', tone: 'success' }) +
                ui.kpi({ label: 'اپراتورهای سفارش', value: U.faDigits(list.filter(m => m.role === 'operator').length), icon: 'orders', tone: 'info' }) +
                ui.kpi({ label: 'مسئولان شعبه', value: U.faDigits(list.filter(m => m.role === 'branch_manager').length), icon: 'branches', tone: 'violet' }) +
                '</div>' +
                MA.list.table({
                    columns: [{ label: 'نام و نام خانوادگی' }, { label: 'نقش' }, { label: 'شعبه', className: 'col-lg' }, { label: 'وضعیت' }, { label: 'عملیات' }],
                    rows: rows,
                    className: 'table-compact',
                    empty: ui.empty({ icon: 'staff', title: 'پرسنلی ثبت نشده', text: 'اولین عضو تیم را اضافه کنید.', action: '<button type="button" class="btn btn-primary mt-2" data-action="staff-new">افزودن پرسنل</button>' }),
                }) +
                '<div class="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">' +
                Object.keys(roles).map(key => '<div class="alert alert-info">' + I('shield') + '<div><b>' + roles[key].label + '</b><br>' + roles[key].description + '</div></div>').join('') +
                '</div>';
        }

        /* ---------- قاعده‌ی آخرین مدیر ---------- */

        function isLastManager(state, member) {
            return member.role === 'manager' && member.isActive && state.staff.filter(m => m.role === 'manager' && m.isActive).length <= 1;
        }

        function openEditor(id) {
            const state = MA.store.state;
            const member = id ? state.staff.find(m => m.id === id) : null;
            E.staff({
                member: member,
                branches: state.branches,
                onSave: values => {
                    if (member && isLastManager(state, member) && (values.role !== 'manager' || !values.isActive)) {
                        ui.toast('«' + fullName(member) + '» تنها مدیر فعال فروشگاه است؛ نقش یا فعالیتش را نمی‌توان تغییر داد', 'warning', { duration: 5000 });
                        return;
                    }
                    MA.store.commit(s => {
                        if (member) Object.assign(s.staff.find(m => m.id === id), values);
                        else s.staff.push(Object.assign({ id: U.uid('st') }, values));
                    });
                    ui.toast(member ? 'اطلاعات «' + values.firstName + ' ' + values.lastName + '» به‌روز شد' : '«' + values.firstName + ' ' + values.lastName + '» به تیم اضافه شد', 'success');
                },
            });
        }

        function toggle(id, checked) {
            const state = MA.store.state;
            const member = state.staff.find(m => m.id === id);
            if (!member) return;
            if (!checked && isLastManager(state, member)) {
                render();
                ui.toast('تنها مدیر فعال فروشگاه را نمی‌توان غیرفعال کرد', 'warning');
                return;
            }
            MA.store.commit(s => { s.staff.find(m => m.id === id).isActive = checked; });
            ui.toast(checked ? '«' + fullName(member) + '» فعال شد' : '«' + fullName(member) + '» غیرفعال شد', 'info', { duration: 2200 });
        }

        function remove(id) {
            const state = MA.store.state;
            const member = state.staff.find(m => m.id === id);
            if (!member) return;
            if (isLastManager(state, member)) {
                ui.toast('تنها مدیر فعال فروشگاه را نمی‌توان حذف کرد', 'warning');
                return;
            }
            ui.confirm({ title: 'حذف پرسنل', message: '«' + fullName(member) + '» از تیم فروشگاه حذف می‌شود. این عمل قابل بازگشت نیست.', confirmText: 'حذف عضو', danger: true })
                .then(ok => {
                    if (!ok) return;
                    MA.store.commit(s => { s.staff = s.staff.filter(m => m.id !== id); });
                    ui.toast('عضو تیم حذف شد', 'success');
                });
        }

        const actions = {
            'staff-new': () => openEditor(''),
            'staff-edit': trigger => openEditor(trigger.dataset.id),
            'staff-delete': trigger => remove(trigger.dataset.id),
        };

        function mount(root, params) {
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            render();
            box.addEventListener('change', event => {
                const input = event.target.closest('[data-staff-toggle]');
                if (input) toggle(input.dataset.staffToggle, input.checked);
            });
            if (params && params.new) openEditor('');
            return MA.store.subscribe(render);
        }

        return { id: 'staff', title: 'مدیریت پرسنل', nav: 'staff', mount: mount, actions: actions };
    })();
})();
