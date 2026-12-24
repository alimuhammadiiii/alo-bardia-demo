/* ==========================================================================
   پنل مدیریت فروشگاه — صفحات ورود و «صفحه پیدا نشد»
   --------------------------------------------------------------------------
   ورود با حساب نمایشی؛ احراز هویت واقعی در این نسخه وجود ندارد و ادعا هم نمی‌شود.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};

    /* ---------- صفحه پیدا نشد ---------- */

    MA.pages.notFound = {
        id: 'not-found',
        title: 'صفحه پیدا نشد',
        mount: function (root) {
            root.innerHTML = '<div class="page">' + MA.ui.empty({
                icon: 'question',
                title: 'صفحه‌ای که می‌خواهید پیدا نشد',
                text: 'آدرس اشتباه است یا این صفحه حذف شده است.',
                action: '<a class="btn btn-primary mt-2" href="#/dashboard">بازگشت به داشبورد</a>',
            }) + '</div>';
        },
    };

    /* ---------- ورود ---------- */

    MA.pages.login = (function () {
        const U = MA.U;
        const F = MA.form;
        const I = (name, cls) => MA.icons.icon(name, cls);

        function mount(root) {
            const store = MA.store.state.store;
            const demo = MA.config.demoAccount;
            root.innerHTML =
                '<div class="auth"><div class="auth-card"><div class="card"><div class="card-b p-6 sm:p-8">' +
                '<div class="brand-logo auth-logo">' + (store.logo ? '<img src="' + store.logo + '" alt="">' : U.esc(store.logoEmoji)) + '</div>' +
                '<h1 class="auth-title">ورود به ' + U.esc(MA.config.appName) + '</h1>' +
                '<p class="auth-sub">' + U.esc(store.name) + '<br>برای مدیریت سفارش‌ها، منو و شعبه‌های خود وارد شوید.</p>' +
                '<form class="form-grid mt-6" novalidate>' +
                F.field({ name: 'phone', label: 'شماره موبایل', type: 'tel', dir: 'ltr', inputmode: 'tel', value: demo.phone, required: true, autocomplete: 'username', autofocus: true }) +
                F.field({ name: 'password', label: 'رمز عبور', type: 'password', dir: 'ltr', value: demo.password, required: true, autocomplete: 'current-password' }) +
                '<button type="submit" class="btn btn-primary btn-lg btn-block mt-2">ورود به پنل</button>' +
                '</form>' +
                '<div class="auth-demo">' + I('info') +
                '<span><b>حساب نمایشی</b> از پیش پر شده است؛ فقط دکمه‌ی ورود را بزنید.<br>موبایل: <bdi>' + U.esc(demo.phone) + '</bdi> — رمز: <bdi>' + U.esc(demo.password) + '</bdi></span></div>' +
                '<p class="auth-foot">این یک نسخه‌ی نمایشی است؛ احراز هویت واقعی و اتصال به سرور وجود ندارد.</p>' +
                '</div></div></div></div>';

            const form = root.querySelector('form');
            form.addEventListener('submit', event => {
                event.preventDefault();
                const result = F.validate(form, {
                    phone: [F.required('شماره موبایل را وارد کنید'), F.phoneRequired('شماره موبایل را درست وارد کنید (مثل ۰۹۱۲۱۲۳۴۵۶۷)')],
                    password: [F.required('رمز عبور را وارد کنید')],
                });
                if (!result.ok) return;
                const phone = U.normPhone(result.values.phone);
                const password = String(result.values.password);
                if (phone !== U.normPhone(demo.phone) || password !== demo.password) {
                    MA.ui.toast('در نسخه‌ی دمو فقط حساب نمایشی فعال است', 'error');
                    return;
                }
                MA.store.session.set();
                MA.ui.toast('خوش آمدید، ' + demo.name, 'success', { duration: 2200 });
                MA.router.run();
            });
        }

        return { id: 'login', title: 'ورود', mount: mount, actions: {} };
    })();
})();
