/* ==========================================================================
   سفارش غذا — Demo تعاملی (Vanilla JavaScript)
   --------------------------------------------------------------------------
   فهرست:
     ۱) ثابت‌ها و Mock Data
     ۲) ابزارهای کمکی
     ۳) State مرکزی و ذخیره‌سازی
     ۴) دسترسی به DOM و قالب‌ها (Template)
     ۵) Toast
     ۶) توابع رندر (State → UI)
     ۷) ناوبری بین صفحات
     ۸) باتم‌شیت آدرس
     ۹) اکشن‌ها و اتصال رویدادها
     ۱۰) شروع برنامه
   ========================================================================== */
(function () {
    'use strict';

    /* ---------- ۱) ثابت‌ها و Mock Data ---------- */

    const STORAGE_KEY = 'food-app-demo:v1';
    const PLACEHOLDER_IMG = 'assets/img/placeholder.svg';
    const PAGE_EXIT_MS = 120; // مدت انیمیشن خروج صفحه

    const THEMES = ['emerald', 'mint', 'olive', 'forest', 'lime', 'jade'];
    const PAGES = ['home', 'orders', 'account', 'userinfo'];

    const CATEGORIES = [
        { id: 'pizza', label: 'پیتزا' },
        { id: 'kebab', label: 'کباب' },
        { id: 'fastfood', label: 'فست‌فود' },
        { id: 'iranian', label: 'ایرانی' },
    ];

    const RESTAURANTS = [
        { id: 'dig-dolbar', name: 'کترینگ دیگ و دلبر', category: 'iranian', closed: true, rating: 4, ratingCount: 1600, minOrder: 42800, deliveryTime: 30, image: 'assets/img/dig-dolbar.jpg' },
        { id: 'faib', name: 'فایب رژیدجس', category: 'iranian', closed: false, rating: 4, ratingCount: 1600, minOrder: 42800, deliveryTime: 30, image: 'assets/img/faib.jpg' },
        { id: 'kebab-haj-reza', name: 'کباب سرای حاج رضا', category: 'kebab', closed: false, rating: 4.8, ratingCount: 3240, minOrder: 120000, deliveryTime: 45, image: 'assets/img/kebab-haj-reza.jpg' },
        { id: 'chelo-kebab-bistoon', name: 'چلو کباب بیستون', category: 'kebab', closed: false, rating: 4.5, ratingCount: 1980, minOrder: 110000, deliveryTime: 40, image: 'assets/img/chelo-kebab-bistoon.jpg' },
        { id: 'pizza-napoli', name: 'پیتزا ناپولی', category: 'pizza', closed: false, rating: 4.6, ratingCount: 2110, minOrder: 98000, deliveryTime: 40, image: 'assets/img/pizza-napoli.jpg' },
        { id: 'pizza-padshah', name: 'پیتزا پادشاه', category: 'pizza', closed: false, rating: 4.2, ratingCount: 740, minOrder: 89000, deliveryTime: 35, image: 'assets/img/pizza-padshah.jpg' },
        { id: 'burgertoon', name: 'برگرتون', category: 'fastfood', closed: false, rating: 4.3, ratingCount: 875, minOrder: 85000, deliveryTime: 35, image: 'assets/img/burgertoon.jpg' },
        { id: 'safari-traditional', name: 'غذاخوری سنتی صفاری', category: 'iranian', closed: false, rating: 4.7, ratingCount: 1430, minOrder: 65000, deliveryTime: 50, image: 'assets/img/safari-traditional.jpg' },
    ];

    const ORDER_STEPS = [
        { full: 'ثبت سفارش', short: 'ثبت' },
        { full: 'تأیید رستوران', short: 'تأیید' },
        { full: 'در حال آماده‌سازی', short: 'آماده‌سازی' },
        { full: 'ارسال سفارش', short: 'ارسال' },
        { full: 'تحویل داده شده', short: 'تحویل' },
    ];

    const ACTIVE_ORDER = {
        code: 48201,
        restaurantId: 'dig-dolbar',
        restaurantName: 'کترینگ دیگ و دلبر',
        status: 'در حال آماده‌سازی',
        currentStep: 3, // شماره مرحله فعلی از ORDER_STEPS
        etaMin: 25,
        etaMax: 35,
        deliveryFee: 0,
        items: [
            { qty: 1, name: 'چلو کباب کوبیده ویژه', price: 185000 },
            { qty: 1, name: 'دوغ محلی سنتی', price: 25000 },
        ],
    };

    const DEFAULT_STATE = {
        theme: 'emerald',
        user: { firstName: 'علی', lastName: 'محمدی', phone: '09919772023' },
        addresses: {
            currentId: 'home',
            list: [
                { id: 'home', title: 'صفاری', icon: '📍', detail: 'کاشان، زیدی، استاندارد، شهید اکرامی قبل از میدان' },
                { id: 'work', title: 'محل کار', icon: '🏢', detail: 'کاشان، خیابان رجایی، مجتمع تجاری پارس، طبقه ۳' },
            ],
        },
    };

    /* کلاس‌های حالت‌ها (عیناً از پروتوتایپ) */
    const CLASS = {
        chipActive: 'theme-chip flex items-center gap-1 px-2 py-1 rounded-full theme-bg text-white font-semibold transition',
        chipIdle: 'theme-chip flex items-center gap-1 px-2 py-1 rounded-full bg-gray-800 text-gray-300 hover:bg-gray-700 transition',
        navActive: 'flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-full transition theme-bg-light theme-text relative',
        navIdle: 'flex-1 flex flex-col items-center justify-center py-1.5 px-2 rounded-full transition text-gray-500 hover:text-gray-800 relative',
        saveEnabled: 'w-full mt-4 py-3.5 rounded-full text-base font-bold theme-bg text-white hover:opacity-90 cursor-pointer transition card-tap shadow-md',
        saveDisabled: 'w-full mt-4 py-3.5 rounded-full text-base font-semibold bg-gray-100 text-gray-400 cursor-not-allowed transition card-tap',
    };

    /* ---------- ۲) ابزارهای کمکی ---------- */

    const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
    const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';

    /** تبدیل ارقام انگلیسی به فارسی */
    function toFaDigits(value) {
        return String(value).replace(/\d/g, digit => FA_DIGITS[Number(digit)]);
    }

    /** تبدیل ارقام فارسی و عربی به انگلیسی */
    function toEnDigits(value) {
        return String(value)
            .replace(/[۰-۹]/g, digit => FA_DIGITS.indexOf(digit))
            .replace(/[٠-٩]/g, digit => AR_DIGITS.indexOf(digit));
    }

    /** قیمت با جداکننده هزارگان و ارقام فارسی، مثل ۴۲,۸۰۰ */
    function formatPrice(value) {
        return toFaDigits(Number(value).toLocaleString('en-US'));
    }

    /** نرمال‌سازی متن فارسی برای جست‌وجو (ی/ک عربی، نیم‌فاصله، ارقام) */
    function normalizeFa(value) {
        return toEnDigits(value)
            .toLowerCase()
            .replace(/[يى]/g, 'ی')
            .replace(/ك/g, 'ک')
            .replace(/[\u064B-\u065F]/g, '') // اعراب
            .replace(/\u200c/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    /** شناسه یکتا برای آدرس جدید */
    function uid(prefix) {
        const random = window.crypto && typeof window.crypto.randomUUID === 'function'
            ? window.crypto.randomUUID()
            : Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
        return prefix + '-' + random;
    }

    function prefersReducedMotion() {
        return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    /* ---------- ۳) State مرکزی و ذخیره‌سازی ---------- */

    const state = {
        page: 'home',                                                     // صفحه فعلی (فقط جلسه)
        theme: DEFAULT_STATE.theme,                                       // تم انتخاب‌شده (ذخیره می‌شود)
        user: { ...DEFAULT_STATE.user },                                  // اطلاعات کاربر (ذخیره می‌شود)
        addresses: {                                                      // آدرس‌ها (ذخیره می‌شود)
            currentId: DEFAULT_STATE.addresses.currentId,
            list: DEFAULT_STATE.addresses.list.map(address => ({ ...address })),
        },
        ui: { category: null, query: '', sheetOpen: false },              // وضعیت رابط کاربری (فقط جلسه)
        restaurants: RESTAURANTS,                                         // Mock Data
        activeOrder: ACTIVE_ORDER,                                        // Mock Data
    };

    /** خواندن اطلاعات ذخیره‌شده؛ در صورت نبود یا خرابی، مقادیر پیش‌فرض باقی می‌مانند */
    function loadPersisted() {
        let saved = null;
        try {
            saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        } catch (error) {
            saved = null;
        }
        if (!saved || typeof saved !== 'object') return;

        if (THEMES.includes(saved.theme)) state.theme = saved.theme;

        if (saved.user && typeof saved.user === 'object') {
            ['firstName', 'lastName', 'phone'].forEach(key => {
                if (typeof saved.user[key] === 'string' && saved.user[key].trim()) {
                    state.user[key] = saved.user[key].trim();
                }
            });
        }

        const addresses = saved.addresses;
        if (addresses && Array.isArray(addresses.list)) {
            const list = addresses.list
                .filter(address => address && typeof address.title === 'string' && typeof address.detail === 'string')
                .map((address, index) => ({
                    id: typeof address.id === 'string' && address.id ? address.id : uid('addr-' + index),
                    title: address.title,
                    detail: address.detail,
                    icon: typeof address.icon === 'string' && address.icon ? address.icon : '📍',
                }));
            if (list.length) {
                state.addresses.list = list;
                state.addresses.currentId = list.some(address => address.id === addresses.currentId)
                    ? addresses.currentId
                    : list[0].id;
            }
        }
    }

    /** ذخیره اطلاعات دائمی در localStorage */
    function persist() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                theme: state.theme,
                user: state.user,
                addresses: state.addresses,
            }));
        } catch (error) {
            /* حافظه مرورگر در دسترس نیست؛ برنامه در همین جلسه کار می‌کند */
        }
    }

    function currentAddress() {
        return state.addresses.list.find(address => address.id === state.addresses.currentId) || state.addresses.list[0];
    }

    function fullName() {
        return (state.user.firstName + ' ' + state.user.lastName).trim();
    }

    function categoryLabel(id) {
        const category = CATEGORIES.find(item => item.id === id);
        return category ? category.label : '';
    }

    /* ---------- ۴) دسترسی به DOM و قالب‌ها ---------- */

    const el = {};
    const tpl = {};

    function cacheDom() {
        const byId = id => document.getElementById(id);
        const all = selector => Array.from(document.querySelectorAll(selector));

        el.viewport = byId('app-viewport');
        el.themeChips = all('[data-action="theme"]');
        el.themeChipsWrap = document.querySelector('.theme-chips');
        el.categoryButtons = all('[data-action="category"]');

        el.screen = {
            home: byId('screen-home'),
            orders: byId('screen-orders'),
            account: byId('screen-account'),
            userinfo: byId('screen-userinfo'),
        };
        el.nav = { home: byId('nav-home'), orders: byId('nav-orders'), account: byId('nav-account') };
        el.bottomNav = byId('bottom-nav');
        el.navOrdersDot = byId('nav-orders-dot');

        el.addressSelector = byId('address-selector');
        el.headerAddressTitle = byId('header-address-title');
        el.headerAddressDetail = byId('header-address-detail');
        el.search = byId('search-input');
        el.restaurantList = byId('restaurant-list');
        el.restaurantEmpty = byId('restaurant-empty');
        el.restaurantEmptyHint = byId('restaurant-empty-hint');

        el.ordersBadge = byId('orders-active-count');
        el.ordersCard = byId('active-order-card');
        el.orderImage = byId('order-image');
        el.orderSteps = all('#order-steps [data-step]');
        el.orderProgress = byId('order-progress');
        el.orderItems = byId('order-items');

        el.profileName = byId('profile-display-name');
        el.profilePhone = byId('profile-phone');
        el.userInfoForm = byId('user-info-form');
        el.firstName = byId('input-firstname');
        el.lastName = byId('input-lastname');
        el.phone = byId('input-phone');
        el.btnSave = byId('btn-save');

        el.addressSheet = byId('address-sheet');
        el.sheetPanel = byId('address-sheet-panel');
        el.addressList = byId('saved-addresses-list');
        el.addressForm = byId('address-form');
        el.newAddrTitle = byId('new-addr-title');
        el.newAddrDetail = byId('new-addr-detail');

        el.toast = byId('toast');
        el.deviceTime = byId('device-time');
    }

    /**
     * نمونه‌های اولیه در HTML به‌عنوان قالب برداشته می‌شوند؛
     * هر آیتم لیست با cloneNode از همین قالب‌ها ساخته می‌شود.
     */
    function captureTemplates() {
        tpl.restaurantOpen = document.querySelector('[data-tpl="restaurant-open"]');
        tpl.restaurantClosed = document.querySelector('[data-tpl="restaurant-closed"]');
        tpl.addressSelected = document.querySelector('[data-tpl="address-selected"]');
        tpl.addressUnselected = document.querySelector('[data-tpl="address-unselected"]');
        tpl.orderItem = document.querySelector('[data-tpl="order-item"]');
        Object.values(tpl).forEach(node => node.remove());
    }

    /** مقداردهی یک فیلد متنی داخل قالب (data-f) */
    function fillText(root, key, value) {
        const node = root.querySelector('[data-f="' + key + '"]');
        if (node) node.textContent = value;
    }

    /* ---------- ۵) Toast ---------- */

    let toastTimer = null;

    /** نمایش اعلان کوتاه (جایگزین alert) */
    function showToast(message) {
        el.toast.textContent = message;
        el.toast.style.opacity = '1';
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { el.toast.style.opacity = '0'; }, 2000);
    }

    /* ---------- ۶) توابع رندر (State → UI) ---------- */

    /* --- تم --- */
    function setTheme(name, silent) {
        if (!THEMES.includes(name)) return;
        state.theme = name;
        document.body.setAttribute('data-theme', name);
        persist();
        renderThemeChips();
        if (!silent) showToast('تم رنگی برنامه تغییر کرد');
    }

    function renderThemeChips() {
        el.themeChips.forEach(chip => {
            const active = chip.dataset.themeName === state.theme;
            chip.className = active ? CLASS.chipActive : CLASS.chipIdle;
            chip.setAttribute('aria-pressed', String(active));
            if (active) revealChip(chip);
        });
    }

    /** چیپ فعال را در ردیف اسکرول‌شونده داخل دید نگه می‌دارد */
    function revealChip(chip) {
        const wrap = el.themeChipsWrap;
        const chipRect = chip.getBoundingClientRect();
        const wrapRect = wrap.getBoundingClientRect();
        const isVisible = chipRect.left >= wrapRect.left - 1 && chipRect.right <= wrapRect.right + 1;
        if (!isVisible) chip.scrollIntoView({ block: 'nearest', inline: 'center' });
    }

    /* --- خانه: آدرس، دسته‌بندی، جست‌وجو و لیست رستوران‌ها --- */
    function renderHeaderAddress() {
        const address = currentAddress();
        el.headerAddressTitle.textContent = address.title;
        el.headerAddressDetail.textContent = address.detail;
    }

    function renderCategories() {
        el.categoryButtons.forEach(button => {
            const active = button.dataset.category === state.ui.category;
            const box = button.querySelector('[data-hook="box"]');
            const label = button.querySelector('[data-hook="label"]');
            button.setAttribute('aria-pressed', String(active));
            box.classList.toggle('theme-bg-light', active);
            box.classList.toggle('theme-border', active);
            box.classList.toggle('bg-gray-50', !active);
            box.classList.toggle('border-gray-100', !active);
            label.classList.toggle('theme-text', active);
        });
    }

    function getFilteredRestaurants() {
        const query = normalizeFa(state.ui.query);
        return state.restaurants.filter(restaurant => {
            const inCategory = !state.ui.category || restaurant.category === state.ui.category;
            const haystack = normalizeFa(restaurant.name + ' ' + categoryLabel(restaurant.category));
            return inCategory && (!query || haystack.includes(query));
        });
    }

    function buildRestaurantCard(restaurant, index) {
        const card = (restaurant.closed ? tpl.restaurantClosed : tpl.restaurantOpen).cloneNode(true);
        card.dataset.id = restaurant.id;
        fillText(card, 'name', restaurant.closed ? restaurant.name + ' ...' : restaurant.name);
        fillText(card, 'rating', toFaDigits(restaurant.rating));
        fillText(card, 'count', '(+' + formatPrice(restaurant.ratingCount) + ')');
        fillText(card, 'price', formatPrice(restaurant.minOrder) + ' تومان');
        fillText(card, 'time', toFaDigits(restaurant.deliveryTime) + ' دقیقه • ارسال رایگان');

        const image = card.querySelector('[data-f="img"]');
        image.src = restaurant.image;
        image.alt = restaurant.name;
        image.loading = index < 2 ? 'eager' : 'lazy';
        return card;
    }

    function renderRestaurants() {
        const restaurants = getFilteredRestaurants();
        const fragment = document.createDocumentFragment();
        restaurants.forEach((restaurant, index) => fragment.appendChild(buildRestaurantCard(restaurant, index)));
        el.restaurantList.replaceChildren(fragment);

        const hasResult = restaurants.length > 0;
        el.restaurantEmpty.classList.toggle('hidden', hasResult);
        if (!hasResult) el.restaurantEmptyHint.textContent = buildEmptyHint();
    }

    function buildEmptyHint() {
        const query = state.ui.query.trim();
        const category = categoryLabel(state.ui.category);
        if (query && category) return 'نتیجه‌ای برای «' + query + '» در دسته «' + category + '» پیدا نشد.';
        if (query) return 'نتیجه‌ای برای «' + query + '» پیدا نشد؛ عبارت دیگری را امتحان کنید.';
        return 'در دسته «' + category + '» رستورانی پیدا نشد.';
    }

    /* --- سفارش‌ها --- */
    function renderOrders() {
        const order = state.activeOrder;
        const hasOrder = Boolean(order);

        el.ordersBadge.textContent = toFaDigits(1) + ' سفارش فعال';
        el.ordersBadge.classList.toggle('hidden', !hasOrder);
        el.navOrdersDot.classList.toggle('hidden', !hasOrder);
        el.ordersCard.classList.toggle('hidden', !hasOrder);
        if (!hasOrder) return;

        const restaurant = state.restaurants.find(item => item.id === order.restaurantId);
        const card = el.ordersCard;

        fillText(card, 'restaurantName', order.restaurantName);
        fillText(card, 'code', '#' + toFaDigits(order.code));
        fillText(card, 'status', order.status);
        fillText(card, 'eta', toFaDigits(order.etaMin) + ' تا ' + toFaDigits(order.etaMax) + ' دقیقه دیگر');
        el.orderImage.src = restaurant ? restaurant.image : PLACEHOLDER_IMG;
        el.orderImage.alt = order.restaurantName;

        // اقلام سفارش
        const fragment = document.createDocumentFragment();
        order.items.forEach(item => {
            const row = tpl.orderItem.cloneNode(true);
            fillText(row, 'name', toFaDigits(item.qty) + '× ' + item.name);
            fillText(row, 'price', formatPrice(item.price) + ' تومان');
            fragment.appendChild(row);
        });
        el.orderItems.replaceChildren(fragment);

        // مبلغ کل
        const total = order.items.reduce((sum, item) => sum + item.price, 0) + order.deliveryFee;
        fillText(card, 'totalLabel', order.deliveryFee === 0
            ? 'مبلغ کل (ارسال رایگان)'
            : 'مبلغ کل (ارسال ' + formatPrice(order.deliveryFee) + ' تومان)');
        fillText(card, 'total', formatPrice(total) + ' تومان');

        // مراحل سفارش
        const current = order.currentStep;
        el.orderSteps.forEach(step => {
            const number = Number(step.dataset.step);
            const reached = number <= current;
            step.classList.toggle('theme-text', reached);
            step.classList.toggle('font-bold', reached);
            if (number === current) step.setAttribute('aria-current', 'step');
            else step.removeAttribute('aria-current');
        });
        el.orderProgress.style.width = (current / el.orderSteps.length) * 100 + '%';
    }

    /* --- حساب من و اطلاعات کاربری --- */
    function renderAccount() {
        el.profileName.textContent = fullName();
        el.profilePhone.textContent = toFaDigits(state.user.phone);
    }

    function renderUserInfoForm() {
        el.firstName.value = state.user.firstName;
        el.lastName.value = state.user.lastName;
        el.phone.value = toFaDigits(state.user.phone);
        syncSaveButton();
    }

    /** دکمه ذخیره فقط وقتی نام یا نام خانوادگی (غیرخالی) تغییر کرده باشد فعال است */
    function syncSaveButton() {
        const firstName = el.firstName.value.trim();
        const lastName = el.lastName.value.trim();
        const enabled = firstName.length > 0 && lastName.length > 0
            && (firstName !== state.user.firstName || lastName !== state.user.lastName);
        el.btnSave.disabled = !enabled;
        el.btnSave.className = enabled ? CLASS.saveEnabled : CLASS.saveDisabled;
    }

    function saveUserInfo() {
        syncSaveButton();
        if (el.btnSave.disabled) return;
        state.user.firstName = el.firstName.value.trim();
        state.user.lastName = el.lastName.value.trim();
        persist();
        renderAccount();
        syncSaveButton();
        showToast('اطلاعات کاربری با موفقیت ذخیره شد');
        setTimeout(() => navigateTo('account'), 600);
    }

    /* --- باتم‌شیت: لیست آدرس‌ها --- */
    function renderAddressSheet() {
        const fragment = document.createDocumentFragment();
        state.addresses.list.forEach(address => {
            const selected = address.id === state.addresses.currentId;
            const row = (selected ? tpl.addressSelected : tpl.addressUnselected).cloneNode(true);
            row.dataset.id = address.id;
            fillText(row, 'icon', address.icon);
            fillText(row, 'title', address.title);
            fillText(row, 'detail', address.detail);
            row.querySelector('[data-action="delete-address"]').setAttribute('aria-label', 'حذف آدرس «' + address.title + '»');
            row.querySelector('[data-action="select-address"]').setAttribute('aria-pressed', String(selected));
            fragment.appendChild(row);
        });
        el.addressList.replaceChildren(fragment);
    }

    /* ---------- ۷) ناوبری بین صفحات ---------- */

    let pendingSwap = null;
    let transitionTimer = null;

    function flushPendingSwap() {
        clearTimeout(transitionTimer);
        if (!pendingSwap) return;
        const swap = pendingSwap;
        pendingSwap = null;
        swap();
    }

    function scrollToTop() {
        window.scrollTo(0, 0);
        el.viewport.scrollTo(0, 0);
    }

    /**
     * رفتن به یک صفحه: صفحه فعلی با انیمیشن کوتاه خارج و صفحه جدید با fadeIn وارد می‌شود.
     * instant=true برای حالت بدون انیمیشن (مثل بارگذاری اولیه).
     */
    function navigateTo(page, instant) {
        if (!PAGES.includes(page)) return;
        flushPendingSwap(); // اگر انتقال قبلی نیمه‌کاره مانده، کاملش کن

        const current = document.querySelector('.screen.active');
        const target = el.screen[page];
        state.page = page;
        if (page === 'userinfo') renderUserInfoForm();

        const swap = () => {
            pendingSwap = null;
            if (current && current !== target) current.classList.remove('active', 'leaving');
            target.classList.add('active');
            scrollToTop();
        };

        if (current && current !== target && !instant && !prefersReducedMotion()) {
            current.classList.add('leaving');
            pendingSwap = swap;
            transitionTimer = setTimeout(flushPendingSwap, PAGE_EXIT_MS);
        } else {
            swap();
        }
        renderNav();
    }

    function renderNav() {
        ['home', 'orders', 'account'].forEach(name => {
            const tab = el.nav[name];
            const active = state.page === name;
            tab.className = active ? CLASS.navActive : CLASS.navIdle;
            tab.querySelector('span:last-child').className = 'text-xs ' + (active ? 'font-bold' : 'font-medium') + ' mt-0.5';
            if (active) tab.setAttribute('aria-current', 'page');
            else tab.removeAttribute('aria-current');
        });
        // مخفی کردن نوار پایین در صفحه اطلاعات کاربری
        el.bottomNav.style.display = state.page === 'userinfo' ? 'none' : 'flex';
    }

    /* ---------- ۸) باتم‌شیت آدرس ---------- */

    let lastFocusedElement = null;

    function openAddressSheet() {
        if (state.ui.sheetOpen) return;
        state.ui.sheetOpen = true;
        renderAddressSheet();
        lastFocusedElement = document.activeElement;
        el.addressSheet.classList.add('open');
        el.addressSelector.setAttribute('aria-expanded', 'true');
        el.sheetPanel.focus({ preventScroll: true });
    }

    function closeAddressSheet() {
        if (!state.ui.sheetOpen) return;
        state.ui.sheetOpen = false;
        el.addressSheet.classList.remove('open');
        el.addressSelector.setAttribute('aria-expanded', 'false');
        if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
            lastFocusedElement.focus({ preventScroll: true });
        }
        lastFocusedElement = null;
    }

    /** فوکوس را داخل باتم‌شیت باز نگه می‌دارد (Tab / Shift+Tab) */
    function trapFocus(event) {
        const focusable = Array.from(el.sheetPanel.querySelectorAll('button, input, [href], [tabindex]:not([tabindex="-1"])'))
            .filter(node => !node.disabled && node.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || active === el.sheetPanel)) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && active === last) {
            event.preventDefault();
            first.focus();
        } else if (!el.sheetPanel.contains(active)) {
            event.preventDefault();
            first.focus();
        }
    }

    /** جلوگیری از اسکرول شدن صفحه پشت باتم‌شیت هنگام اسکرول روی پس‌زمینه */
    function blockBackdropScroll(event) {
        if (event.target === el.addressSheet) event.preventDefault();
    }

    function selectAddress(id) {
        const address = state.addresses.list.find(item => item.id === id);
        if (!address) return;
        state.addresses.currentId = id;
        persist();
        renderAddressSheet();
        renderHeaderAddress();
        closeAddressSheet();
        showToast('آدرس به «' + address.title + '» تغییر یافت');
    }

    function addAddress(event) {
        event.preventDefault();
        const title = el.newAddrTitle.value.trim();
        const detail = el.newAddrDetail.value.trim();
        if (!title || !detail) {
            showToast('لطفاً عنوان و آدرس دقیق را وارد کنید');
            return;
        }
        const address = { id: uid('addr'), title, detail, icon: '📍' };
        state.addresses.list.push(address);
        state.addresses.currentId = address.id;
        persist();
        el.addressForm.reset();
        renderAddressSheet();
        renderHeaderAddress();
        closeAddressSheet();
        showToast('آدرس جدید ذخیره و انتخاب شد');
    }

    function deleteAddress(id) {
        const index = state.addresses.list.findIndex(item => item.id === id);
        if (index === -1) return;
        if (state.addresses.list.length <= 1) {
            showToast('حداقل یک آدرس باید حفظ شود');
            return;
        }
        const removed = state.addresses.list.splice(index, 1)[0];
        if (state.addresses.currentId === id) state.addresses.currentId = state.addresses.list[0].id;
        persist();
        renderAddressSheet();
        renderHeaderAddress();
        showToast('آدرس «' + removed.title + '» حذف شد');
    }

    /* ---------- ۹) اکشن‌ها و اتصال رویدادها ---------- */

    function toggleCategory(id) {
        state.ui.category = state.ui.category === id ? null : id;
        renderCategories();
        renderRestaurants();
    }

    function resetFilters() {
        state.ui.category = null;
        state.ui.query = '';
        el.search.value = '';
        renderCategories();
        renderRestaurants();
    }

    /* نگاشت data-action به تابع مربوطه */
    const actions = {
        nav: trigger => navigateTo(trigger.dataset.page),
        backHome: () => showToast('بازگشت به صفحه قبل'),
        cart: () => showToast('سبد خرید شما خالی است'),
        banner: () => showToast('طرح ارسال رایگان فعال است'),
        openAddressSheet: () => openAddressSheet(),
        closeAddressSheet: () => closeAddressSheet(),
        selectAddress: trigger => selectAddress(trigger.closest('[data-id]').dataset.id),
        deleteAddress: trigger => deleteAddress(trigger.closest('[data-id]').dataset.id),
        category: trigger => toggleCategory(trigger.dataset.category),
        resetFilters: () => resetFilters(),
        restaurant: trigger => {
            const restaurant = state.restaurants.find(item => item.id === trigger.dataset.id);
            if (restaurant) showToast('باز کردن منوی ' + restaurant.name);
        },
        trackOrder: () => showToast('تماس با پشتیبانی سفارش #' + toFaDigits(state.activeOrder.code)),
        viewInvoice: () => showToast('فاکتور سفارش کپی شد'),
        wallet: () => showToast('بخش تراکنش‌ها و کیف پول'),
        support: () => showToast('در حال اتصال به پشتیبانی...'),
        reviews: () => showToast('لیست نظرات ثبت‌شده شما'),
        theme: trigger => setTheme(trigger.dataset.themeName),
    };

    function runAction(name, trigger, event) {
        // مقادیر data-action با خط تیره نوشته می‌شوند (مثل reset-filters) و به کلید camelCase تبدیل می‌شوند
        const handler = actions[name.replace(/-([a-z])/g, (match, letter) => letter.toUpperCase())];
        if (handler) handler(trigger, event);
    }

    function onDocumentClick(event) {
        const trigger = event.target instanceof Element ? event.target.closest('[data-action]') : null;
        if (trigger) runAction(trigger.dataset.action, trigger, event);
    }

    function onKeyDown(event) {
        if (state.ui.sheetOpen) {
            if (event.key === 'Escape') closeAddressSheet();
            else if (event.key === 'Tab') trapFocus(event);
            return;
        }
        // فعال‌سازی عناصر role="button" با کیبورد
        const isActivation = event.key === 'Enter' || event.key === ' ';
        if (isActivation && event.target instanceof Element && event.target.matches('[role="button"][data-action]')) {
            event.preventDefault();
            runAction(event.target.dataset.action, event.target, event);
        }
    }

    function onChipsWheel(event) {
        const wrap = el.themeChipsWrap;
        const canScroll = wrap.scrollWidth > wrap.clientWidth;
        // با موس، چرخ عمودی هم ردیف چیپ‌ها را جابه‌جا می‌کند؛
        // در RTL مقدار scrollLeft از 0 (ابتدای ردیف) به سمت مقادیر منفی حرکت می‌کند
        if (canScroll && Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
            wrap.scrollLeft -= event.deltaY;
            event.preventDefault();
        }
    }

    function onImageError(event) {
        const image = event.target;
        if (!(image instanceof HTMLImageElement) || image.dataset.fallback === '1') return;
        image.dataset.fallback = '1';
        image.src = PLACEHOLDER_IMG;
    }

    function bindEvents() {
        document.addEventListener('click', onDocumentClick);
        document.addEventListener('keydown', onKeyDown);
        document.addEventListener('error', onImageError, true);

        el.addressSheet.addEventListener('click', event => {
            if (event.target === el.addressSheet) closeAddressSheet(); // کلیک بیرون پنل
        });
        el.addressSheet.addEventListener('wheel', blockBackdropScroll, { passive: false });
        el.addressSheet.addEventListener('touchmove', blockBackdropScroll, { passive: false });

        el.addressForm.addEventListener('submit', addAddress);
        el.userInfoForm.addEventListener('submit', event => {
            event.preventDefault();
            saveUserInfo();
        });
        [el.firstName, el.lastName].forEach(input => input.addEventListener('input', syncSaveButton));

        el.search.addEventListener('input', () => {
            state.ui.query = el.search.value;
            renderRestaurants();
        });

        el.themeChipsWrap.addEventListener('wheel', onChipsWheel, { passive: false });
    }

    /* ---------- ۱۰) شروع برنامه ---------- */

    /** ساعت نوار وضعیت قاب دسکتاپ */
    function startClock() {
        const render = () => {
            const now = new Date();
            el.deviceTime.textContent = toFaDigits(now.getHours()) + ':' + toFaDigits(String(now.getMinutes()).padStart(2, '0'));
        };
        render();
        setInterval(render, 15000);
    }

    function init() {
        cacheDom();
        loadPersisted();
        captureTemplates();

        setTheme(state.theme, true); // اعمال تم (ذخیره‌شده یا پیش‌فرض) بدون Toast
        renderHeaderAddress();
        renderCategories();
        renderRestaurants();
        renderOrders();
        renderAccount();
        renderAddressSheet();
        renderUserInfoForm();
        renderNav();
        bindEvents();
        startClock();
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
