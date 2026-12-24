/* ==========================================================================
   پنل مدیریت فروشگاه — تنظیمات چاپ فیش مشتری
   --------------------------------------------------------------------------
   عرض کاغذ (۵۸ یا ۸۰ میلی‌متر)، پیش‌نمایش قبل از چاپ، روش چاپ (پنجره‌ی چاپ مرورگر)
   و چاپ آزمایشی با اطلاعات نمونه. تنظیمات در LocalStorage ذخیره می‌شود.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.printSettings = (function () {
        const U = MA.U;
        const F = MA.form;
        const ui = MA.ui;
        const I = (name, cls) => MA.icons.icon(name, cls);

        let box = null;

        function render() {
            if (!box) return;
            const print = MA.store.state.settings.print;
            const width = print.paperWidth === 58 ? 58 : 80;
            box.innerHTML = ui.pageHead({
                title: 'چاپ فیش مشتری',
                desc: 'فیش سفارش برای مشتری، آماده برای چاپگرهای حرارتی. از صفحه‌ی جزئیات هر سفارش، دکمه‌ی «چاپ فیش مشتری» را بزنید.',
            }) +
                '<div class="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">' +
                '<div class="flex flex-col gap-4">' +
                '<section class="card"><div class="card-h"><h2 class="card-title">' + I('print') + 'تنظیمات چاپ</h2></div><div class="card-b form-grid">' +
                '<div class="field"><span class="field-label">عرض کاغذ فیش</span>' +
                '<div class="grid grid-cols-2 gap-3">' +
                '<button type="button" class="paper-opt" data-action="paper-width" data-width="58" aria-pressed="' + (width === 58) + '"><span class="paper-shape paper-shape--58"><i></i><i></i><i></i></span><b>۵۸ میلی‌متر</b><span>فیش‌پرینترهای باریک</span></button>' +
                '<button type="button" class="paper-opt" data-action="paper-width" data-width="80" aria-pressed="' + (width === 80) + '"><span class="paper-shape paper-shape--80"><i></i><i></i><i></i></span><b>۸۰ میلی‌متر</b><span>استاندارد رستوران</span></button>' +
                '</div></div>' +
                F.switchField({ name: 'previewBeforePrint', label: 'نمایش پیش‌نمایش قبل از چاپ', checked: print.previewBeforePrint, desc: 'در صورت خاموش بودن، با زدن دکمه‌ی چاپ مستقیم پنجره‌ی چاپ مرورگر باز می‌شود.' }) +
                '</div></section>' +
                '<section class="card"><div class="card-h"><h2 class="card-title">' + I('doc') + 'روش چاپ</h2></div><div class="card-b">' +
                '<label class="role-card" style="cursor:default"><b>پنجره‌ی چاپ مرورگر (Google Chrome / Edge)</b>' +
                '<small>تنها روش این نسخه؛ فیش با window.print() به پنجره‌ی چاپ مرورگر فرستاده می‌شود و شما چاپگر حرارتی یا «ذخیره به‌صورت PDF» را انتخاب می‌کنید.</small></label>' +
                '<div class="alert alert-info mt-3">' + I('info') + '<div><b>در این نسخه‌ی نمایشی اتصال مستقیم به چاپگر وجود ندارد.</b><br>' +
                'عرض ۵۸ یا ۸۰ میلی‌متر در پنجره‌ی چاپ به‌صورت خودکار اعمال می‌شود. اگر چاپگر حرارتی در فهرست نبود، خروجی PDF با همان عرض ساخته می‌شود.</div></div>' +
                '<div class="mt-4"><button type="button" class="btn btn-primary btn-block" data-action="test-print">' + I('print') + '<span>چاپ آزمایشی با اطلاعات نمونه</span></button></div>' +
                '</div></section>' +
                '</div>' +
                '<section class="card lg:sticky lg:top-20"><div class="card-h"><h2 class="card-title">' + I('eye') + 'پیش‌نمایش با اطلاعات نمونه</h2><span class="card-sub">عرض ' + U.faDigits(width) + ' میلی‌متر</span></div>' +
                '<div class="card-b"><div class="paper-wrap"><div class="paper paper--' + width + '" data-paper></div></div>' +
                '<p class="text-xs faint text-center">فیش بالا یک سفارش نمونه است؛ فیش واقعی هر سفارش از صفحه‌ی جزئیات همان سفارش چاپ می‌شود.</p>' +
                '</div></section>' +
                '</div>';
            box.querySelector('[data-paper]').replaceChildren(MA.receipt.build(MA.receipt.sampleOrder()));
            box.querySelector('[name="previewBeforePrint"]').addEventListener('change', event => {
                MA.store.commit(state => { state.settings.print.previewBeforePrint = event.target.checked; });
                ui.toast(event.target.checked ? 'پیش‌نمایش قبل از چاپ روشن شد' : 'پیش‌نمایش قبل از چاپ خاموش شد', 'info', { duration: 2200 });
            });
        }

        const actions = {
            'paper-width': trigger => {
                MA.store.commit(state => { state.settings.print.paperWidth = Number(trigger.dataset.width) === 58 ? 58 : 80; });
                ui.toast('عرض کاغذ فیش روی ' + U.faDigits(MA.store.state.settings.print.paperWidth) + ' میلی‌متر تنظیم شد', 'success', { duration: 2200 });
            },
        };

        function mount(root) {
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            render();
            return MA.store.subscribe(render);
        }

        return { id: 'print-settings', title: 'چاپ فیش مشتری', nav: 'print-settings', mount: mount, actions: actions };
    })();
})();
