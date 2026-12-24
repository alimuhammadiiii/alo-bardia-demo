/* ==========================================================================
   پنل مدیریت فروشگاه — ویرایشگر محصول
   --------------------------------------------------------------------------
   مسیرها: #/menu/products/new و #/menu/products/:id/edit
   اطلاعات پایه، تصویر (گالری یا بارگذاری)، تنوع‌ها با قیمت مستقل، افزودنی‌ها،
   وضعیت فروش و موجودی، پیش‌نمایش زنده و گارد خروج برای تغییرات ذخیره‌نشده.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.productEdit = (function () {
        const U = MA.U;
        const F = MA.form;
        const ui = MA.ui;
        const E = MA.editors;
        const I = (name, cls) => MA.icons.icon(name, cls);

        let box = null;
        let productId = null;
        let image = '';
        let addonIds = [];
        let baseline = '';

        function title(params) {
            return params && params.id ? 'ویرایش محصول' : 'محصول جدید';
        }

        function blank() {
            return { name: '', description: '', categoryId: '', image: '', price: '', prepTime: 15, inStock: true, isActive: true, variants: [], addOnGroupIds: [] };
        }

        function current() {
            return productId ? MA.store.state.products.find(p => p.id === productId) : null;
        }

        function hasVariants() {
            const input = box.querySelector('[name="hasVariants"]');
            return Boolean(input && input.checked);
        }

        /* ---------- اجزای فرم ---------- */

        function galleryHtml() {
            const items = MA.catalog.GALLERY.slice();
            if (image && image.indexOf('data:') === 0) items.unshift({ src: image });
            return items.map((item, index) =>
                '<button type="button" class="gallery-item" data-pick="' + U.esc(item.src) + '" aria-pressed="' + (item.src === image) + '" title="انتخاب این تصویر">' +
                (item.src === image ? I('check') : '') +
                '<img src="' + U.esc(item.src) + '" alt="" loading="' + (index < 6 ? 'eager' : 'lazy') + '">' +
                '</button>'
            ).join('') +
                '<label class="gallery-item upload" style="order: 99" title="بارگذاری تصویر جدید">' + I('image') +
                '<input type="file" accept="image/*" data-upload hidden>' +
                '</label>';
        }

        /** ردیف‌های ویرایشگر تنوع بدون اعتبارسنجی (برای بازکشیدن بدون از دست رفتن ردیف‌های خالی) */
        function rawRows(body) {
            return Array.from(body.querySelectorAll('[data-rows] .editor-row:not(.editor-row-head)')).map(row => ({
                name: row.querySelector('[data-row="name"]').value,
                price: row.querySelector('[data-row="price"]').value,
            }));
        }

        function addonListHtml() {
            const state = MA.store.state;
            const list = addonIds.map(id => state.addOnGroups.find(g => g.id === id)).filter(Boolean);
            if (!list.length) return '<p class="text-sm faint py-2">هنوز افزودنی‌ای به این محصول متصل نشده است.</p>';
            return list.map(group =>
                '<div class="mini-item"><div class="grow min-w-0"><span class="cell-main">' + U.esc(group.name) + '</span>' +
                '<span class="cell-sub">' + (group.required ? 'اجباری' : 'اختیاری') + ' · ' + U.faDigits(group.options.length) + ' گزینه</span></div>' +
                '<button type="button" class="btn btn-ghost btn-sm btn-icon" data-addon-remove="' + U.esc(group.id) + '" aria-label="حذف ' + U.esc(group.name) + '" title="برداشتن از این محصول">' + I('close') + '</button></div>'
            ).join('');
        }

        function addonSelectHtml() {
            const state = MA.store.state;
            const options = state.addOnGroups.filter(g => addonIds.indexOf(g.id) === -1);
            const select = options.length
                ? '<select class="select w-auto input-sm" data-addon-select aria-label="انتخاب گروه افزودنی">' +
                  options.map(g => '<option value="' + U.esc(g.id) + '">' + U.esc(g.name) + '</option>').join('') + '</select>' +
                  '<button type="button" class="btn btn-secondary btn-sm" data-addon-add>' + I('plus') + 'افزودن به محصول</button>'
                : '<span class="text-xs faint">' + (state.addOnGroups.length ? 'همه‌ی گروه‌ها به این محصول متصل شده‌اند.' : 'هنوز گروه افزودنی نساخته‌اید.') + '</span>';
            return '<div class="flex items-center gap-2 flex-wrap">' + select +
                '<button type="button" class="btn btn-ghost btn-sm" data-addon-new>' + I('plus') + 'گروه جدید</button></div>';
        }

        function previewHtml() {
            const state = MA.store.state;
            const name = box.querySelector('[name="name"]').value.trim() || 'نام محصول';
            const description = box.querySelector('[name="description"]').value.trim() || 'توضیحات کوتاه محصول برای مشتری این‌جا نمایش داده می‌شود.';
            const categoryId = box.querySelector('[name="categoryId"]').value;
            const category = state.categories.find(c => c.id === categoryId);
            const variants = hasVariants() ? E.readRows(box.querySelector('[data-variants-body]')).rows : [];
            const priceValue = box.querySelector('[name="price"]').value;
            const priceText = hasVariants()
                ? (variants.length ? 'از ' + U.toman(Math.min.apply(null, variants.map(v => v.price))) : 'از … تومان')
                : (U.num(priceValue) !== null ? U.toman(U.num(priceValue)) : '… تومان');
            return '<section class="card"><div class="card-h"><h2 class="card-title">' + I('eye') + 'پیش‌نمایش مشتری</h2></div>' +
                '<div class="card-b"><div class="preview-card">' +
                '<span class="thumb thumb-lg shrink-0">' + (image ? '<img src="' + U.esc(image) + '" alt="" class="thumb thumb-lg">' : '<span class="thumb thumb-lg img-tile">' + (category ? category.emoji : '🍽️') + '</span>') + '</span>' +
                '<div class="min-w-0 flex-1"><div class="font-bold leading-6">' + U.esc(name) + '</div>' +
                '<div class="text-xs faint mt-0.5 leading-6">' + U.esc(U.truncate(description, 70)) + '</div>' +
                '<div class="text-sm font-bold mt-1">' + priceText + '</div></div></div>' +
                '<div class="flex flex-wrap gap-1 mt-3">' +
                (category ? '<span class="chip">' + category.emoji + ' ' + U.esc(category.name) + '</span>' : '<span class="chip">بدون دسته</span>') +
                (hasVariants() ? '<span class="chip chip-soft">' + U.faDigits(variants.length) + ' تنوع</span>' : '') +
                (addonIds.length ? '<span class="chip chip-soft">' + U.faDigits(addonIds.length) + ' افزودنی</span>' : '') +
                '</div></div></section>';
        }

        function formHtml(product) {
            const state = MA.store.state;
            const categories = state.categories;
            const chosenCategory = product.categoryId || (categories[0] ? categories[0].id : '');
            const variantsOn = product.variants.length > 0;
            return '<form id="product-form" class="contents xl:flex xl:flex-col xl:gap-4 xl:col-span-2" novalidate>' +
                '<section class="card"><div class="card-h"><h2 class="card-title">' + I('doc') + 'اطلاعات پایه</h2></div><div class="card-b form-grid">' +
                '<div class="field"><span class="field-label">تصویر محصول</span>' +
                '<div class="gallery" data-gallery>' + galleryHtml() + '</div>' +
                '<p class="field-hint">از تصاویر موجود انتخاب کنید یا تصویر جدیدی بارگذاری کنید (حداکثر ۸ مگابایت؛ قبل از ذخیره کوچک می‌شود).</p>' +
                '<p class="field-error" data-image-error hidden></p></div>' +
                F.field({ name: 'name', label: 'نام محصول', value: product.name, required: true, maxlength: 60, placeholder: 'مثلاً چلو کباب کوبیده', autofocus: true }) +
                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                '<div data-price-field>' + F.field({ name: 'price', label: 'قیمت فروش (تومان)', value: product.price, required: true, inputmode: 'numeric', placeholder: '۱۸۵,۰۰۰' }) + '</div>' +
                F.field({ name: 'prepTime', label: 'زمان آماده‌سازی (دقیقه)', value: product.prepTime, required: true, inputmode: 'numeric' }) +
                '</div>' +
                F.select({ name: 'categoryId', label: 'دسته‌بندی', value: chosenCategory, required: true, options: categories.map(c => ({ value: c.id, label: c.emoji + ' ' + c.name })) }) +
                F.textarea({ name: 'description', label: 'توضیحات', value: product.description, rows: 3, maxlength: 200, placeholder: 'توضیح کوتاهی که مشتری در منو می‌بیند…' }) +
                '</div></section>' +
                '<section class="card"><div class="card-h"><div class="min-w-0"><h2 class="card-title">' + I('sliders') + 'تنوع‌ها (Variants)</h2>' +
                '<span class="card-sub block">مثلاً سایز کوچک، متوسط، بزرگ؛ هر تنوع قیمت خودش را دارد</span></div>' +
                '<label class="switch"><input type="checkbox" name="hasVariants"' + (variantsOn ? ' checked' : '') + '><span class="switch-track"><span class="switch-thumb"></span></span><span class="switch-label">این محصول تنوع دارد</span></label>' +
                '</div><div class="card-b" data-variants-body></div></section>' +
                '<section class="card"><div class="card-h"><div class="min-w-0"><h2 class="card-title">' + I('plus') + 'افزودنی‌ها (Add-ons)</h2>' +
                '<span class="card-sub block">گروه‌های افزودنی که مشتری می‌تواند به این محصول اضافه کند</span></div></div>' +
                '<div class="card-b"><div class="mini-list" data-addon-list></div><div data-addon-tools></div></div></section>' +
                '</form>' +
                '<aside class="contents xl:flex xl:flex-col xl:gap-4 xl:sticky xl:top-20 self-start">' +
                '<section class="card"><div class="card-h"><h2 class="card-title">' + I('check') + 'وضعیت فروش</h2></div><div class="card-b">' +
                F.switchField({ name: 'isActive', label: 'برای فروش فعال باشد', checked: product.isActive, desc: 'محصول غیرفعال در منوی مشتری نمایش داده نمی‌شود.' }) +
                F.switchField({ name: 'inStock', label: 'موجود است', checked: product.inStock, desc: 'محصول ناموجود نمایش داده می‌شود اما قابل سفارش نیست.' }) +
                '</div></section>' +
                '<div data-preview></div>' +
                '</aside>';
        }

        function variantsBodyHtml(rows) {
            if (!hasVariants()) {
                return '<p class="text-sm muted">اگر این محصول چند سایز یا گزینه‌ی قیمت‌دار دارد، کلید «این محصول تنوع دارد» را روشن کنید. قیمت محصول وقتی تنوع دارد از کوچک‌ترین قیمت تنوع‌ها محاسبه می‌شود.</p>';
            }
            return E.rowEditorHtml(rows, 'نام تنوع (مثل متوسط)', 'قیمت این تنوع (تومان)') +
                '<p class="field-error mt-2" data-variants-error hidden></p>';
        }

        function variantsError(message) {
            const node = box.querySelector('[data-variants-error]');
            if (!node) return;
            node.textContent = message || '';
            node.hidden = !message;
        }

        /* ---------- خواندن وضعیت فرم ---------- */

        function snapshot() {
            if (!box) return '';
            return JSON.stringify({ values: F.values(box), image: image, addons: addonIds, variants: E.readRows(box.querySelector('[data-variants-body]')).rows.map(r => [r.name, r.price]), hasVariants: hasVariants() });
        }

        function isDirty() {
            return snapshot() !== baseline;
        }

        function setDirtyHint() {
            const hint = box.querySelector('[data-dirty]');
            if (hint) hint.hidden = !isDirty();
        }

        function repaint() {
            const product = current();
            const body = box.querySelector('[data-variants-body]');
            const rows = body.querySelector('[data-rows]') ? rawRows(body) : ((product && product.variants.length) ? product.variants.slice() : [{ name: '', price: '' }, { name: '', price: '' }]);
            body.innerHTML = variantsBodyHtml(rows);
            if (hasVariants()) E.bindRowEditor(body, { placeholder: 'نام تنوع' });
            box.querySelector('[data-price-field]').hidden = hasVariants();
            box.querySelector('[data-addon-list]').innerHTML = addonListHtml();
            box.querySelector('[data-addon-tools]').innerHTML = addonSelectHtml();
            box.querySelector('[data-preview]').innerHTML = previewHtml();
            setDirtyHint();
        }

        /* ---------- ذخیره ---------- */

        function save() {
            const form = box.querySelector('form');
            const variantsOn = hasVariants();
            const result = F.validate(form, {
                name: [F.required('نام محصول را وارد کنید'), F.maxLen(60, 'نام محصول حداکثر ۶۰ کاراکتر است')],
                categoryId: [F.required('دسته‌بندی محصول را انتخاب کنید')],
                description: [F.maxLen(200, 'توضیحات حداکثر ۲۰۰ کاراکتر است')],
                prepTime: [F.required('زمان آماده‌سازی را وارد کنید'), F.integer('زمان را به دقیقه وارد کنید'), F.min(1, 'زمان آماده‌سازی دست‌کم ۱ دقیقه است'), F.max(600, 'زمان آماده‌سازی بیش از حد بزرگ است')],
                price: variantsOn ? [] : [F.required('قیمت محصول را وارد کنید'), F.number('قیمت را به عدد وارد کنید'), F.min(0, 'قیمت نمی‌تواند منفی باشد')],
            });
            let variants = [];
            if (variantsOn) {
                const read = E.readRows(box.querySelector('[data-variants-body]'));
                const priceError = read.rows.some(row => row.price <= 0) ? 'قیمت هر تنوع باید بیشتر از صفر باشد' : '';
                const message = read.error || priceError || (read.rows.length ? '' : 'حداقل یک تنوع با نام و قیمت تعریف کنید');
                variantsError(message);
                if (message || !result.ok) return;
                const previous = current() ? current().variants : [];
                variants = read.rows.map((row, index) => ({ id: (previous[index] && previous[index].id) || U.uid('v'), name: row.name, price: row.price }));
            } else if (!result.ok) {
                return;
            }
            const values = result.values;
            const product = {
                id: productId || U.uid('p'),
                name: String(values.name).trim(),
                description: String(values.description || '').trim(),
                categoryId: values.categoryId,
                image: image,
                price: variantsOn ? Math.min.apply(null, variants.map(v => v.price)) : Number(U.num(values.price)),
                prepTime: Number(U.num(values.prepTime)),
                // کلیدهای وضعیت فروش بیرون از فرم (در ستون کناری) هستند
                inStock: Boolean(box.querySelector('[name="inStock"]').checked),
                isActive: Boolean(box.querySelector('[name="isActive"]').checked),
                variants: variants,
                addOnGroupIds: addonIds.slice(),
            };
            MA.store.commit(state => {
                const index = state.products.findIndex(p => p.id === product.id);
                if (index === -1) state.products.push(product);
                else state.products[index] = product;
            });
            ui.toast(productId ? '«' + product.name + '» به‌روز شد' : '«' + product.name + '» به منو اضافه شد', 'success');
            baseline = snapshot();
            MA.router.go('#/menu');
        }

        /* ---------- اتصال رویدادها ---------- */

        function bind() {
            const form = box.querySelector('form');
            form.addEventListener('submit', event => { event.preventDefault(); save(); });
            form.addEventListener('input', U.debounce(() => { box.querySelector('[data-preview]').innerHTML = previewHtml(); setDirtyHint(); }, 180));
            form.addEventListener('change', event => {
                const target = event.target;
                if (target.name === 'hasVariants') repaint();
                else if (target.name === 'categoryId' || target.name === 'isActive' || target.name === 'inStock') {
                    box.querySelector('[data-preview]').innerHTML = previewHtml();
                    setDirtyHint();
                }
                if (target.closest('[data-variants-body]')) setDirtyHint();
            });

            // گالری تصاویر
            box.querySelector('[data-gallery]').addEventListener('click', event => {
                const pick = event.target.closest('[data-pick]');
                if (!pick) return;
                image = pick.dataset.pick;
                
                box.querySelector('[data-gallery]').innerHTML = galleryHtml();
                box.querySelector('[data-image-error]').hidden = true;
                box.querySelector('[data-preview]').innerHTML = previewHtml();
                setDirtyHint();
            });
            box.querySelector('[data-gallery]').addEventListener('change', event => {
                const file = event.target.files && event.target.files[0];
                if (!file) return;
                E.fileToImage(file, 480, 0.82).then(dataUrl => {
                    image = dataUrl;
                    box.querySelector('[data-gallery]').innerHTML = galleryHtml();
                    box.querySelector('[data-preview]').innerHTML = previewHtml();
                    setDirtyHint();
                    ui.toast('تصویر بارگذاری شد؛ با ذخیره‌ی محصول ثابت می‌شود', 'info', { duration: 2500 });
                }, error => {
                    const node = box.querySelector('[data-image-error]');
                    node.textContent = error.message || 'بارگذاری تصویر ممکن نشد';
                    node.hidden = false;
                });
            });

            // افزودنی‌ها
            box.querySelector('[data-addon-tools]').addEventListener('click', event => {
                if (event.target.closest('[data-addon-new]')) {
                    E.addonGroup({ onSave: values => {
                        const id = U.uid('ag');
                        MA.store.commit(state => { state.addOnGroups.push(Object.assign({ id: id }, values)); });
                        addonIds.push(id);
                        repaint();
                        ui.toast('گروه افزودنی ساخته و به محصول متصل شد', 'success');
                    } });
                    return;
                }
                const add = event.target.closest('[data-addon-add]');
                const select = box.querySelector('[data-addon-select]');
                if (add && select) {
                    addonIds.push(select.value);
                    repaint();
                }
            });
            box.querySelector('[data-addon-list]').addEventListener('click', event => {
                const remove = event.target.closest('[data-addon-remove]');
                if (!remove) return;
                addonIds = addonIds.filter(id => id !== remove.dataset.addonRemove);
                repaint();
            });

            // نوار ذخیره
            box.querySelector('[data-save]').addEventListener('click', save);
            box.querySelector('[data-cancel]').addEventListener('click', () => MA.router.go('#/menu'));
            box.addEventListener('keydown', event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); save(); }
            });
        }

        function mount(root, params) {
            productId = params && params.id ? params.id : null;
            const product = productId ? current() : null;
            if (productId && !product) {
                root.innerHTML = '<div class="page">' + ui.empty({ icon: 'question', title: 'محصول پیدا نشد', text: 'این محصول حذف شده یا آدرس اشتباه است.', action: '<a class="btn btn-primary mt-2" href="#/menu">بازگشت به منو</a>' }) + '</div>';
                return null;
            }
            const source = product || blank();
            image = source.image || '';
            addonIds = source.addOnGroupIds.slice();
            root.innerHTML = '<div class="page">' +
                '<a class="link text-sm inline-flex items-center gap-1 mb-2" href="#/menu">' + I('chevron-right') + 'بازگشت به منو</a>' +
                ui.pageHead({ title: title(), desc: productId ? 'ویرایش «' + U.esc(source.name) + '»؛ تغییرات بعد از ذخیره در منوی مشتری اعمال می‌شود.' : 'محصول جدید را کامل تعریف کنید؛ تنوع‌ها و افزودنی‌ها اختیاری هستند.' }) +
                '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">' + formHtml(source) + '</div>' +
                '<div class="sticky-save">' +
                '<span class="text-xs faint hidden sm:inline" data-dirty hidden>تغییرات ذخیره نشده</span>' +
                '<button type="button" class="btn btn-ghost" data-cancel>انصراف</button>' +
                '<button type="button" class="btn btn-primary" data-save>' + I('check') + '<span>ذخیره‌ی محصول</span></button>' +
                '</div>' +
                '</div>';
            box = root.querySelector('.page');
            bind();
            repaint();
            baseline = snapshot();
            setDirtyHint();
        }

        return {
            id: 'product-edit',
            title: title,
            nav: 'menu',
            mount: mount,
            actions: {},
            beforeLeave: function () {
                if (!box || !isDirty()) return true;
                return MA.ui.confirm({ title: 'تغییرات ذخیره نشده', message: 'تغییرات این محصول ذخیره نشده است. اگر خارج شوید، از بین می‌روند.', confirmText: 'خروج بدون ذخیره', cancelText: 'ماندن در صفحه', danger: true });
            },
        };
    })();
})();
