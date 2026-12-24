/* ==========================================================================
   پنل مدیریت فروشگاه — ویرایشگرهای مشترک
   --------------------------------------------------------------------------
   فرم‌های Modal/Drawer که در چند صفحه استفاده می‌شوند:
   دسته‌بندی، گروه افزودنی، پرسنل و شعبه؛ به‌اضافه‌ی ابزار تصویر (کوچک‌سازی قبل از ذخیره).
   هر ویرایشگر یک شیء { root, close } برمی‌گرداند و بعد از ذخیره onClose صدا زده می‌شود.
   ========================================================================== */
(function () {
    'use strict';
    MA.editors = (function () {
        const U = MA.U;
        const F = MA.form;
        const ui = MA.ui;
        const I = (name, cls) => MA.icons.icon(name, cls);

        const EMOJIS = ['🍢', '🍛', '🥗', '🍱', '🥤', '🍮', '🍕', '🍔', '🍲', '🥪', '🍝', '🍰', '☕', '🍚', '🥘', '🧁'];

        /* ---------- ابزار تصویر ---------- */

        /** خواندن فایل تصویر و کوچک‌سازی آن به dataURL JPEG (برای ذخیره در localStorage) */
        function fileToImage(file, maxSide, quality) {
            return new Promise((resolve, reject) => {
                if (!file || !/^image\//.test(file.type)) {
                    reject(new Error('فایل انتخاب‌شده تصویر نیست'));
                    return;
                }
                if (file.size > 8 * 1024 * 1024) {
                    reject(new Error('حجم تصویر بیشتر از ۸ مگابایت است'));
                    return;
                }
                const url = URL.createObjectURL(file);
                const image = new Image();
                image.onload = () => {
                    const scale = Math.min(1, (maxSide || 480) / Math.max(image.width, image.height));
                    const width = Math.max(1, Math.round(image.width * scale));
                    const height = Math.max(1, Math.round(image.height * scale));
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    canvas.getContext('2d').drawImage(image, 0, 0, width, height);
                    URL.revokeObjectURL(url);
                    resolve(canvas.toDataURL('image/jpeg', quality || 0.82));
                };
                image.onerror = () => {
                    URL.revokeObjectURL(url);
                    reject(new Error('خواندن تصویر ممکن نشد'));
                };
                image.src = url;
            });
        }

        /** اعتبارسنجی شماره تماس: موبایل یا شهری (کد شهر سه‌رقمی) */
        function anyPhone(message) {
            return function (value) {
                const digits = U.enDigits(value).replace(/\D/g, '');
                return /^09\d{9}$/.test(digits) || /^9\d{9}$/.test(digits) || /^0\d{10}$/.test(digits) ? '' : message;
            };
        }

        /** قالب‌بندی شماره برای نمایش: موبایل ۰۹xxxxxxxxx یا شهری ۰xx-xxxxxxx */
        function formatPhone(value) {
            const digits = U.normPhone(value);
            return /^0\d{10}$/.test(digits) && !/^09/.test(digits) ? digits.slice(0, 3) + '-' + digits.slice(3) : digits;
        }

        /* ---------- ابزار فرم ---------- */

        function foot(labels) {
            return '<button type="button" class="btn btn-ghost" data-cancel>انصراف</button>' +
                '<button type="button" class="btn btn-primary" data-save>' + labels + '</button>';
        }

        function bindCommon(handle, onSave) {
            handle.root.querySelector('[data-cancel]').addEventListener('click', () => handle.close('cancel'));
            handle.root.querySelectorAll('form').forEach(form => form.addEventListener('submit', event => event.preventDefault()));
            const save = () => onSave(handle);
            handle.root.querySelector('[data-save]').addEventListener('click', save);
            handle.root.addEventListener('keydown', event => {
                // ذخیره با Ctrl/Cmd + Enter
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); save(); }
            });
        }

        /** ویرایشگر ردیفی (نام + قیمت) برای تنوع‌ها و گزینه‌های افزودنی */
        function rowEditorHtml(rows, namePlaceholder, priceLabel) {
            const list = rows && rows.length ? rows : [{ name: '', price: '' }];
            return '<div class="editor-rows" data-rows>' +
                '<div class="editor-row editor-row-head"><span>نام</span><span>' + priceLabel + '</span><span></span></div>' +
                list.map(row =>
                    '<div class="editor-row">' +
                    '<input type="text" class="input input-sm" data-row="name" value="' + U.esc(row.name || '') + '" placeholder="' + namePlaceholder + '" aria-label="نام">' +
                    '<input type="text" class="input input-sm" data-row="price" inputmode="numeric" value="' + (row.price === '' || row.price === undefined ? '' : U.price(row.price)) + '" placeholder="۰" aria-label="' + priceLabel + '">' +
                    '<button type="button" class="btn btn-ghost btn-sm btn-icon" data-remove aria-label="حذف ردیف" title="حذف ردیف">' + I('trash') + '</button>' +
                    '</div>'
                ).join('') +
                '</div>' +
                '<button type="button" class="btn btn-secondary btn-sm mt-2" data-add>' + I('plus') + 'افزودن ردیف</button>';
        }

        function bindRowEditor(scope, blankRow) {
            const rows = scope.querySelector('[data-rows]');
            const add = () => {
                const row = U.el('<div class="editor-row">' +
                    '<input type="text" class="input input-sm" data-row="name" placeholder="' + (blankRow && blankRow.placeholder ? blankRow.placeholder : '') + '" aria-label="نام">' +
                    '<input type="text" class="input input-sm" data-row="price" inputmode="numeric" placeholder="۰" aria-label="قیمت">' +
                    '<button type="button" class="btn btn-ghost btn-sm btn-icon" data-remove aria-label="حذف ردیف" title="حذف ردیف">' + I('trash') + '</button></div>');
                rows.appendChild(row);
                row.querySelector('[data-row="name"]').focus();
            };
            scope.querySelector('[data-add]').addEventListener('click', add);
            rows.addEventListener('click', event => {
                const remove = event.target.closest('[data-remove]');
                if (!remove) return;
                const all = rows.querySelectorAll('.editor-row:not(.editor-row-head)');
                if (all.length <= 1) { ui.toast('حداقل یک ردیف لازم است', 'info', { duration: 1800 }); return; }
                remove.closest('.editor-row').remove();
            });
        }

        /** خواندن ردیف‌ها؛ خروجی: { rows, error } */
        function readRows(scope) {
            const rows = [];
            for (const row of Array.from(scope.querySelectorAll('[data-rows] .editor-row:not(.editor-row-head)'))) {
                const name = row.querySelector('[data-row="name"]').value.trim();
                const price = U.num(row.querySelector('[data-row="price"]').value);
                if (!name && row.querySelector('[data-row="price"]').value.trim() === '') continue; // ردیف کاملاً خالی نادیده گرفته می‌شود
                if (!name) return { rows: [], error: 'نام همه‌ی ردیف‌ها را وارد کنید' };
                if (price === null || price < 0) return { rows: [], error: 'قیمت «' + name + '» را درست وارد کنید' };
                rows.push({ name: name, price: price });
            }
            return { rows: rows, error: '' };
        }

        /* ---------- دسته‌بندی ---------- */

        /** opts: { category, onSave(values) } */
        function category(opts) {
            const category = Object.assign({ name: '', emoji: '🍲', isActive: true }, opts.category || {});
            const handle = ui.layer({
                kind: 'modal', size: 'sm',
                title: opts.category ? 'ویرایش دسته‌بندی' : 'دسته‌بندی جدید',
                body: '<form class="form-grid" novalidate>' +
                    F.field({ name: 'name', label: 'نام دسته‌بندی', value: category.name, required: true, maxlength: 40, placeholder: 'مثلاً کباب و چلو', autofocus: true }) +
                    F.choices({ label: 'آیکون', name: 'emoji', options: EMOJIS.map(e => ({ value: e, label: e })), selected: category.emoji }) +
                    F.switchField({ name: 'isActive', label: 'دسته‌بندی فعال باشد', checked: category.isActive, desc: 'دسته‌بندی غیرفعال در منوی مشتری نمایش داده نمی‌شود.' }) +
                    '</form>',
                footer: foot(opts.category ? 'ذخیره‌ی تغییرات' : 'ایجاد دسته‌بندی'),
            });
            bindCommon(handle, h => {
                const result = F.validate(h.root, { name: [F.required('نام دسته‌بندی را وارد کنید'), F.maxLen(40, 'نام دسته‌بندی حداکثر ۴۰ کاراکتر است')], emoji: [F.required('یک آیکون انتخاب کنید')] });
                if (!result.ok) return;
                const values = { name: String(result.values.name).trim(), emoji: result.values.emoji, isActive: Boolean(result.values.isActive) };
                h.close('save');
                opts.onSave(values);
            });
            return handle;
        }

        /* ---------- گروه افزودنی ---------- */

        /** opts: { group, onSave(values) } */
        function addonGroup(opts) {
            const group = Object.assign({ name: '', required: false, min: 0, max: 0, options: [] }, opts.group || {});
            const handle = ui.layer({
                kind: 'modal', size: 'md',
                title: opts.group ? 'ویرایش گروه افزودنی' : 'گروه افزودنی جدید',
                body: '<form class="form-grid" novalidate>' +
                    F.field({ name: 'name', label: 'نام گروه', value: group.name, required: true, maxlength: 40, placeholder: 'مثلاً افزودنی‌های کباب', autofocus: true }) +
                    '<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">' +
                    F.switchField({ name: 'required', label: 'انتخاب اجباری', checked: group.required, desc: 'مشتری باید حداقل یک گزینه انتخاب کند.' }) +
                    F.field({ name: 'min', label: 'حداقل تعداد انتخاب', value: group.min, inputmode: 'numeric', className: 'input-sm' }) +
                    F.field({ name: 'max', label: 'حداکثر تعداد (۰ = بدون محدودیت)', value: group.max, inputmode: 'numeric', className: 'input-sm' }) +
                    '</div>' +
                    '<div class="field"><span class="field-label">گزینه‌های قابل انتخاب</span>' +
                    rowEditorHtml(group.options, 'نام گزینه', 'قیمت اضافه (تومان)') +
                    '<p class="field-error" data-rows-error hidden></p></div>' +
                    '</form>',
                footer: foot(opts.group ? 'ذخیره‌ی تغییرات' : 'ایجاد گروه'),
            });
            bindRowEditor(handle.root, { placeholder: 'نام گزینه' });
            // در گروه اجباری، حداقل انتخاب به‌طور خودکار ۱ می‌شود
            handle.root.querySelector('[name="required"]').addEventListener('change', event => {
                const min = handle.root.querySelector('[name="min"]');
                if (event.target.checked && !(Number(U.num(min.value)) > 0)) min.value = '۱';
            });
            bindCommon(handle, h => {
                const result = F.validate(h.root, {
                    name: [F.required('نام گروه را وارد کنید'), F.maxLen(40, 'نام گروه حداکثر ۴۰ کاراکتر است')],
                    min: [F.integer('عدد وارد کنید'), F.custom(v => Number(U.num(v)) < 0 ? 'عدد منفی مجاز نیست' : '')],
                    max: [F.integer('عدد وارد کنید'), F.custom(v => Number(U.num(v)) < 0 ? 'عدد منفی مجاز نیست' : '')],
                });
                const rows = readRows(h.root);
                const rowsError = h.root.querySelector('[data-rows-error]');
                if (rows.error || !rows.rows.length) { rowsError.textContent = rows.error || 'حداقل یک گزینه تعریف کنید'; rowsError.hidden = false; } else rowsError.hidden = true;
                if (!result.ok || rows.error || !rows.rows.length) return;
                const min = Number(U.num(result.values.min));
                const max = Number(U.num(result.values.max));
                const problems = [];
                if (max > 0 && max < min) problems.push(['max', 'حداکثر انتخاب نمی‌تواند کمتر از حداقل باشد']);
                if (max > rows.rows.length) problems.push(['max', 'حداکثر انتخاب بیشتر از تعداد گزینه‌ها است']);
                if (problems.length) {
                    problems.forEach(pair => F.showError(h.root.querySelector('[name="' + pair[0] + '"]'), pair[1]));
                    return;
                }
                const values = {
                    name: String(result.values.name).trim(),
                    required: Boolean(result.values.required),
                    min: result.values.required ? Math.max(1, min) : 0,
                    max: max,
                    options: rows.rows.map((row, index) => ({ id: (group.options[index] && group.options[index].id) || U.uid('o'), name: row.name, price: row.price })),
                };
                h.close('save');
                opts.onSave(values);
            });
            return handle;
        }

        /* ---------- پرسنل ---------- */

        /** opts: { member, branches, onSave(values) } */
        function staff(opts) {
            const member = Object.assign({ firstName: '', lastName: '', phone: '', role: 'operator', branchIds: [], isActive: true }, opts.member || {});
            const roles = MA.catalog.ROLES;
            const branches = (opts.branches || []).filter(b => !b.archived);
            const handle = ui.layer({
                kind: 'modal', size: 'md',
                title: opts.member ? 'ویرایش پرسنل' : 'افزودن پرسنل',
                body: '<form class="form-grid" novalidate>' +
                    '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                    F.field({ name: 'firstName', label: 'نام', value: member.firstName, required: true, maxlength: 30, autofocus: true }) +
                    F.field({ name: 'lastName', label: 'نام خانوادگی', value: member.lastName, required: true, maxlength: 30 }) +
                    '</div>' +
                    F.field({ name: 'phone', label: 'شماره تماس', value: member.phone, required: true, dir: 'ltr', inputmode: 'tel', placeholder: '۰۹۱۲۱۲۳۴۵۶۷' }) +
                    '<div class="field"><span class="field-label">نقش</span>' +
                    Object.keys(roles).map(key =>
                        '<label class="role-card"><input type="radio" name="role" value="' + key + '"' + (member.role === key ? ' checked' : '') + '>' +
                        '<b>' + roles[key].label + '</b><small>' + roles[key].description + '</small></label>'
                    ).join('') +
                    '<p class="field-error" id="f-role-error" hidden></p></div>' +
                    F.choices({ label: 'شعبه‌های محل خدمت', name: 'branchIds', multiple: true, hint: 'مدیر فروشگاه به همه‌ی شعب دسترسی دارد.', options: branches.map(b => ({ value: b.id, label: b.name })), selected: member.branchIds }) +
                    F.switchField({ name: 'isActive', label: 'عضو فعال است', checked: member.isActive }) +
                    '</form>',
                footer: foot(opts.member ? 'ذخیره‌ی تغییرات' : 'افزودن پرسنل'),
            });
            bindCommon(handle, h => {
                const result = F.validate(h.root, {
                    firstName: [F.required('نام را وارد کنید'), F.maxLen(30, 'نام حداکثر ۳۰ کاراکتر است')],
                    lastName: [F.required('نام خانوادگی را وارد کنید'), F.maxLen(30, 'نام خانوادگی حداکثر ۳۰ کاراکتر است')],
                    phone: [F.required('شماره تماس را وارد کنید'), F.phoneRequired('شماره موبایل را درست وارد کنید (مثل ۰۹۱۲۱۲۳۴۵۶۷)')],
                    role: [F.required('نقش را انتخاب کنید')],
                    branchIds: [F.custom(values => {
                        const picked = h.root.querySelector('[name="role"]:checked');
                        return (!Array.isArray(values) || !values.length) && picked && picked.value !== 'manager' ? 'حداقل یک شعبه انتخاب کنید' : '';
                    })],
                });
                if (!result.ok) return;
                const role = result.values.role || 'manager';
                const branchIds = role === 'manager' ? branches.map(b => b.id) : result.values.branchIds;
                const values = {
                    firstName: String(result.values.firstName).trim(),
                    lastName: String(result.values.lastName).trim(),
                    phone: U.normPhone(result.values.phone),
                    role: role,
                    branchIds: branchIds,
                    isActive: Boolean(result.values.isActive),
                };
                h.close('save');
                opts.onSave(values);
            });
            return handle;
        }

        /* ---------- شعبه ---------- */

        /** opts: { branch, delivery, onSave(values) } */
        function branch(opts) {
            const branch = Object.assign({ name: '', phone: '', address: '', isActive: true, isMain: false }, opts.branch || {});
            const delivery = opts.delivery || { minOrder: 0, prepTime: 30 };
            const handle = ui.layer({
                kind: 'modal', size: 'md',
                title: opts.branch ? 'ویرایش شعبه' : 'شعبه جدید',
                body: '<form class="form-grid" novalidate>' +
                    F.field({ name: 'name', label: 'نام شعبه', value: branch.name, required: true, maxlength: 40, placeholder: 'مثلاً شعبه مرکزی', autofocus: true }) +
                    '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                    F.field({ name: 'phone', label: 'شماره تماس شعبه', value: branch.phone, required: true, dir: 'ltr', inputmode: 'tel', placeholder: '۰۳۱-۵۵۴۴۱۲۳۴' }) +
                    F.field({ name: 'prepTime', label: 'زمان تقریبی آماده‌سازی (دقیقه)', value: delivery.prepTime, required: true, inputmode: 'numeric' }) +
                    '</div>' +
                    F.field({ name: 'address', label: 'آدرس کامل', value: branch.address, required: true, maxlength: 120, placeholder: 'خیابان، کوچه، پلاک…' }) +
                    F.field({ name: 'minOrder', label: 'حداقل مبلغ سفارش (تومان)', value: delivery.minOrder, required: true, inputmode: 'numeric' }) +
                    F.switchField({ name: 'isActive', label: 'شعبه فعال است', checked: branch.isActive, desc: 'شعبه‌ی غیرفعال سفارش نمی‌گیرد.' }) +
                    F.switchField({ name: 'isMain', label: 'شعبه اصلی', checked: branch.isMain, desc: 'آدرس و تماس شعبه‌ی اصلی در پروفایل فروشگاه نمایش داده می‌شود.' }) +
                    '</form>',
                footer: foot(opts.branch ? 'ذخیره‌ی تغییرات' : 'ایجاد شعبه'),
            });
            bindCommon(handle, h => {
                const result = F.validate(h.root, {
                    name: [F.required('نام شعبه را وارد کنید'), F.maxLen(40, 'نام شعبه حداکثر ۴۰ کاراکتر است')],
                    phone: [F.required('شماره تماس را وارد کنید'), anyPhone('شماره تماس را درست وارد کنید (مثل ۰۳۱-۵۵۴۴۱۲۳۴)')],
                    address: [F.required('آدرس را وارد کنید'), F.maxLen(120, 'آدرس حداکثر ۱۲۰ کاراکتر است')],
                    minOrder: [F.required('حداقل مبلغ سفارش را وارد کنید'), F.integer('مبلغ را به عدد وارد کنید'), F.min(0, 'مبلغ نمی‌تواند منفی باشد')],
                    prepTime: [F.required('زمان آماده‌سازی را وارد کنید'), F.integer('زمان را به دقیقه وارد کنید'), F.min(1, 'زمان آماده‌سازی باید دست‌کم ۱ دقیقه باشد')],
                });
                if (!result.ok) return;
                const values = {
                    name: String(result.values.name).trim(),
                    phone: formatPhone(result.values.phone),
                    address: String(result.values.address).trim(),
                    isActive: Boolean(result.values.isActive),
                    isMain: Boolean(result.values.isMain),
                    minOrder: Number(U.num(result.values.minOrder)),
                    prepTime: Number(U.num(result.values.prepTime)),
                };
                h.close('save');
                opts.onSave(values);
            });
            return handle;
        }

        return { EMOJIS: EMOJIS, fileToImage: fileToImage, rowEditorHtml: rowEditorHtml, bindRowEditor: bindRowEditor, readRows: readRows, category: category, addonGroup: addonGroup, staff: staff, branch: branch };
    })();
})();
