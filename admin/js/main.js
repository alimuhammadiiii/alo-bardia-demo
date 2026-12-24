/* ==========================================================================
   پنل مدیریت فروشگاه — شروع برنامه
   --------------------------------------------------------------------------
   ترتیب راه‌اندازی: رابط کاربری ← داده (localStorage) ← پوسته ← مسیرها ← مسیریاب
   ========================================================================== */
(function () {
    'use strict';

    /** ثبت مسیرها؛ الگوی ':name' پارامتر مسیر است */
    function registerRoutes() {
        const P = MA.pages;
        const table = [
            ['', 'dashboard'],
            ['dashboard', 'dashboard'],
            ['orders', 'orders'],
            ['orders/:id', 'orderDetail'],
            ['menu', 'menu'],
            ['menu/categories', 'menu'],
            ['menu/addons', 'menu'],
            ['menu/products/new', 'productEdit'],
            ['menu/products/:id/edit', 'productEdit'],
            ['branches', 'branches'],
            ['hours', 'hours'],
            ['delivery', 'delivery'],
            ['reviews', 'reviews'],
            ['reports', 'reports'],
            ['staff', 'staff'],
            ['profile', 'profile'],
            ['print-settings', 'printSettings'],
        ];
        table.forEach(entry => { if (P[entry[1]]) MA.router.add(entry[0], P[entry[1]]); });
    }

    function boot() {
        MA.ui.init();
        MA.store.load();
        MA.layout.init();
        registerRoutes();
        MA.router.start();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();
