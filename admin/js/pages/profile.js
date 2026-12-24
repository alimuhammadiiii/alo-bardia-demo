/* ==========================================================================
   پنل مدیریت فروشگاه — پروفایل فروشگاه
   --------------------------------------------------------------------------
   مشاهده و ویرایش اطلاعات اصلی فروشگاه: نام، شعار، توضیحات، لوگو، تصویر اصلی،
   اطلاعات تماس و آدرس؛ با پیش‌نمایش زنده‌ی کارت فروشگاه همان‌طور که مشتری می‌بیند.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.profile = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const F = MA.form;
        const ui = MA.ui;
        const E = MA.editors;
        const I = (name, cls) => MA.icons.icon(name, cls);

        let box = null;
        let logo = '';
        let cover = '';
        let baseline = '';

        function logoHtml() {
            const store = MA.store.state.store;
            return '<div class="flex items-center gap-4 flex-wrap">' +
                '<span class="avatar avatar-xl" style="width:72px;height:72px;border-radius:18px;font-size:32px">' + (logo ? '<img src="' + logo + '" alt="لوگوی فروشگاه">' : U.esc(store.logoEmoji)) + '</span>' +
                '<div class="flex flex-col gap-2">' +
                '<label class="btn btn-secondary btn-sm" style="cursor:pointer">' + I('image') + 'بارگذاری لوگو<input type="file" accept="image/*" data-upload="logo" hidden></label>' +
                (logo ? '<button type="button" class="btn btn-ghost btn-sm" data-remove-image="logo">' + I('close') + 'بازگشت به لوگوی پیش‌فرض</button>' : '') +
                '<span class="text-xs faint">تصویر مربع؛ قبل از ذخیره کوچک می‌شود</span>' +
                '</div></div>';
        }

        function coverHtml() {
            return '<div class="flex flex-col gap-2">' +
                '<div class="rounded-xl border overflow-hidden" style="height:132px;background:' + (cover ? 'url(' + cover + ') center/cover no-repeat' : 'linear-gradient(135deg, var(--primary-light) 0%, var(--primary-border) 100%)') + '">' +
                (cover ? '' : '<div class="h-full grid place-items-center faint text-sm">بدون تصویر اصلی</div>') + '</div>' +
                '<div class="flex gap-2 flex-wrap">' +
                '<label class="btn btn-secondary btn-sm" style="cursor:pointer">' + I('image') + 'بارگذاری تصویر اصلی<input type="file" accept="image/*" data-upload="cover" hidden></label>' +
                (cover ? '<button type="button" class="btn btn-ghost btn-sm" data-remove-image="cover">' + I('close') + 'حذف تصویر</button>' : '') +
                '</div></div>';
        }

        function previewHtml() {
            const state = MA.store.state;
            const form = box.querySelector('form');
            const value = name => (form.querySelector('[name="' + name + '"]') ? form.querySelector('[name="' + name + '"]').value.trim() : '');
            const summary = M.ratingSummary(state.reviews);
            const main = M.activeBranches(state).find(b => b.isMain) || M.activeBranches(state)[0];
            const delivery = main ? state.delivery[main.id] : {};
            const parts = [];
            if (!delivery || delivery.deliveryEnabled !== false) {
                if (delivery.freeDeliveryEnabled && delivery.freeDeliveryMin) parts.push('ارسال رایگان از ' + U.price(delivery.freeDeliveryMin));
                else parts.push(delivery.deliveryFee ? 'ارسال ' + U.price(delivery.deliveryFee) : 'ارسال رایگان');
            }
            parts.push((delivery.prepTime || 30) + ' دقیقه');
            return '<section class="card"><div class="card-h"><h2 class="card-title">' + I('eye') + 'پیش‌نمایش کارت فروشگاه</h2><span class="card-sub">همان‌طور که مشتری می‌بیند</span></div>' +
                '<div class="card-b">' +
                '<div class="rounded-2xl border overflow-hidden bg-white">' +
                '<div style="height:96px;background:' + (cover ? 'url(' + cover + ') center/cover no-repeat' : 'linear-gradient(135deg, var(--primary-light) 0%, var(--primary-border) 100%)') + '"></div>' +
                '<div class="px-4 pb-4" style="margin-top:-24px">' +
                '<div class="w-12 h-12 rounded-xl border-2 border-white shadow-sm grid place-items-center text-xl" style="background:var(--primary-light)">' + (logo ? '<img src="' + logo + '" alt="" class="w-full h-full rounded-xl object-cover">' : U.esc(state.store.logoEmoji)) + '</div>' +
                '<div class="font-extrabold text-[15px] mt-2 leading-6">' + U.esc(value('name') || 'نام فروشگاه') + '</div>' +
                (value('tagline') ? '<div class="text-xs faint">' + U.esc(value('tagline')) + '</div>' : '') +
                '<div class="flex items-center gap-1 text-sm mt-1"><span class="text-[#f59e0b]">★</span><b>' + U.faDigits(summary.avg) + '</b><span class="faint text-xs">(' + U.faDigits(summary.count) + ' نظر)</span></div>' +
                '<div class="flex items-center gap-2 text-xs mt-1"><span class="w-2 h-2 rounded-full" style="background:var(--primary)"></span><span class="font-semibold">حداقل ' + U.toman(delivery.minOrder || 0) + '</span></div>' +
                '<div class="flex items-center gap-1 text-xs faint mt-1">' + I('hours') + '<span>' + U.esc(parts.join(' • ')) + '</span></div>' +
                '</div></div></div></section>';
        }

        function formHtml() {
            const store = MA.store.state.store;
            return '<form class="contents xl:flex xl:flex-col xl:gap-4 xl:col-span-2" novalidate>' +
                '<section class="card"><div class="card-h"><h2 class="card-title">' + I('image') + 'لوگو و تصویر اصلی</h2></div><div class="card-b form-grid">' +
                '<div class="field"><span class="field-label">لوگوی فروشگاه</span><div data-logo>' + logoHtml() + '</div></div>' +
                '<div class="field"><span class="field-label">تصویر اصلی (کاور) فروشگاه</span><div data-cover>' + coverHtml() + '</div>' +
                '<p class="field-error" data-image-error hidden></p></div>' +
                '</div></section>' +
                '<section class="card"><div class="card-h"><h2 class="card-title">' + I('profile') + 'اطلاعات اصلی</h2></div><div class="card-b form-grid">' +
                F.field({ name: 'name', label: 'نام فروشگاه', value: store.name, required: true, maxlength: 40, autofocus: true }) +
                F.field({ name: 'tagline', label: 'شعار کوتاه', value: store.tagline, maxlength: 40, placeholder: 'مثلاً غذای اصیل ایرانی' }) +
                F.textarea({ name: 'description', label: 'توضیحات فروشگاه', value: store.description, rows: 4, maxlength: 220 }) +
                F.field({ name: 'address', label: 'آدرس اصلی', value: store.address, required: true, maxlength: 120 }) +
                '</div></section>' +
                '<section class="card"><div class="card-h"><h2 class="card-title">' + I('phone') + 'اطلاعات تماس</h2></div><div class="card-b form-grid">' +
                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                F.field({ name: 'phone', label: 'شماره تماس فروشگاه', value: store.phone, required: true, dir: 'ltr', inputmode: 'tel' }) +
                F.field({ name: 'email', label: 'ایمیل', value: store.email, dir: 'ltr', inputmode: 'email', autocomplete: 'email' }) +
                '</div>' +
                '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                F.field({ name: 'instagram', label: 'اینستاگرام (شناسه)', value: store.instagram, dir: 'ltr' }) +
                F.field({ name: 'website', label: 'وب‌سایت', value: store.website, dir: 'ltr', inputmode: 'url' }) +
                '</div></div></section>' +
                '</form>' +
                '<aside class="flex flex-col gap-4 xl:sticky xl:top-20">' +
                '<div data-preview></div>' +
                '<div class="alert alert-info">' + I('info') + '<div>نام و لوگو در سایدبار پنل، فیش مشتری و کارت فروشگاه به‌روز می‌شوند. آدرس و شماره تماس شعبه‌ی اصلی در «مدیریت شعب» جداگانه ویرایش می‌شود.</div></div>' +
                '</aside>';
        }

        function snapshot() {
            const form = box.querySelector('form');
            return JSON.stringify({ values: F.values(form), logo: logo, cover: cover });
        }

        function isDirty() {
            return snapshot() !== baseline;
        }

        function syncDirty() {
            const hint = box.querySelector('[data-dirty]');
            if (hint) hint.hidden = !isDirty();
        }

        function save() {
            const form = box.querySelector('form');
            const result = F.validate(form, {
                name: [F.required('نام فروشگاه را وارد کنید'), F.maxLen(40, 'نام فروشگاه حداکثر ۴۰ کاراکتر است')],
                tagline: [F.maxLen(40, 'شعار حداکثر ۴۰ کاراکتر است')],
                description: [F.maxLen(220, 'توضیحات حداکثر ۲۲۰ کاراکتر است')],
                address: [F.required('آدرس فروشگاه را وارد کنید'), F.maxLen(120, 'آدرس حداکثر ۱۲۰ کاراکتر است')],
                phone: [F.required('شماره تماس را وارد کنید'), F.custom(v => /^0\d{10}$|^\+?\d{9,14}$/.test(U.enDigits(v).replace(/[^\d+]/g, '')) ? '' : 'شماره تماس را درست وارد کنید')],
                email: [F.email('ایمیل معتبر وارد کنید')],
                website: [F.url('آدرس وب‌سایت معتبر وارد کنید')],
            });
            if (!result.ok) return;
            const values = result.values;
            MA.store.commit(state => {
                Object.assign(state.store, {
                    name: String(values.name).trim(),
                    tagline: String(values.tagline || '').trim(),
                    description: String(values.description || '').trim(),
                    address: String(values.address).trim(),
                    phone: String(values.phone).trim(),
                    email: String(values.email || '').trim(),
                    instagram: String(values.instagram || '').trim(),
                    website: String(values.website || '').trim(),
                    logo: logo,
                    cover: cover,
                });
            });
            baseline = snapshot();
            syncDirty();
            MA.layout.refresh();
            ui.toast('پروفایل فروشگاه ذخیره شد', 'success');
        }

        function bind() {
            const form = box.querySelector('form');
            form.addEventListener('submit', event => { event.preventDefault(); save(); });
            form.addEventListener('input', U.debounce(() => { box.querySelector('[data-preview]').innerHTML = previewHtml(); syncDirty(); }, 180));
            box.addEventListener('change', event => {
                const input = event.target.closest('[data-upload]');
                if (!input || !input.files || !input.files[0]) return;
                const kind = input.dataset.upload;
                const file = input.files[0];
                E.fileToImage(file, kind === 'logo' ? 128 : 900, kind === 'logo' ? 0.85 : 0.78).then(dataUrl => {
                    if (kind === 'logo') { logo = dataUrl; box.querySelector('[data-logo]').innerHTML = logoHtml(); }
                    else { cover = dataUrl; box.querySelector('[data-cover]').innerHTML = coverHtml(); }
                    box.querySelector('[data-image-error]').hidden = true;
                    box.querySelector('[data-preview]').innerHTML = previewHtml();
                    syncDirty();
                    ui.toast(kind === 'logo' ? 'لوگو بارگذاری شد؛ با ذخیره‌ی پروفایل ثابت می‌شود' : 'تصویر اصلی بارگذاری شد؛ با ذخیره‌ی پروفایل ثابت می‌شود', 'info', { duration: 2500 });
                }, error => {
                    const node = box.querySelector('[data-image-error]');
                    node.textContent = error.message || 'بارگذاری تصویر ممکن نشد';
                    node.hidden = false;
                });
            });
            box.addEventListener('click', event => {
                const remove = event.target.closest('[data-remove-image]');
                if (remove) {
                    if (remove.dataset.removeImage === 'logo') { logo = ''; box.querySelector('[data-logo]').innerHTML = logoHtml(); }
                    else { cover = ''; box.querySelector('[data-cover]').innerHTML = coverHtml(); }
                    box.querySelector('[data-preview]').innerHTML = previewHtml();
                    syncDirty();
                    return;
                }
                if (event.target.closest('[data-save]')) save();
                else if (event.target.closest('[data-cancel]')) MA.router.go('#/dashboard');
            });
            box.addEventListener('keydown', event => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); save(); }
            });
        }

        function mount(root) {
            const store = MA.store.state.store;
            logo = store.logo || '';
            cover = store.cover || '';
            root.innerHTML = '<div class="page">' +
                ui.pageHead({ title: 'پروفایل فروشگاه', desc: 'این اطلاعات در کارت فروشگاه در اپلیکیشن مشتری، فیش و سایدبار پنل استفاده می‌شود.' }) +
                '<div class="grid grid-cols-1 xl:grid-cols-3 gap-4 items-start">' + formHtml() + '</div>' +
                '<div class="sticky-save">' +
                '<span class="text-xs faint hidden sm:inline" data-dirty hidden>تغییرات ذخیره نشده</span>' +
                '<button type="button" class="btn btn-ghost" data-cancel>انصراف</button>' +
                '<button type="button" class="btn btn-primary" data-save>' + I('check') + '<span>ذخیره‌ی پروفایل</span></button>' +
                '</div></div>';
            box = root.querySelector('.page');
            bind();
            box.querySelector('[data-preview]').innerHTML = previewHtml();
            baseline = snapshot();
        }

        return {
            id: 'profile',
            title: 'پروفایل فروشگاه',
            nav: 'profile',
            mount: mount,
            actions: {},
            beforeLeave: function () {
                if (!box || !isDirty()) return true;
                return MA.ui.confirm({ title: 'تغییرات ذخیره نشده', message: 'تغییرات پروفایل فروشگاه ذخیره نشده است. اگر خارج شوید، از بین می‌روند.', confirmText: 'خروج بدون ذخیره', cancelText: 'ماندن در صفحه', danger: true });
            },
        };
    })();
})();
