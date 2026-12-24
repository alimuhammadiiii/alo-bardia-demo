/* ==========================================================================
   پنل مدیریت فروشگاه — کاتالوگ داده‌های نمایشی
   --------------------------------------------------------------------------
   داده‌های دست‌ساز و ایستا: فروشگاه، شعب، منو (دسته، محصول، تنوع، افزودنی)،
   مشتریان، پرسنل و متن نظرات. سفارش‌ها در seed.js از همین کاتالوگ تولید می‌شوند.
   فروشگاه همان «کترینگ دیگ و دلبر» اپلیکیشن مشتری است.
   ========================================================================== */
(function () {
    'use strict';
    MA.catalog = (function () {
        const DIR = MA.config.productImageDir;

        const STORE = {
            id: 'store-dig-dolbar',
            name: 'کترینگ دیگ و دلبر',
            tagline: 'غذای اصیل ایرانی',
            description: 'کترینگ دیگ و دلبر با بیش از پانزده سال سابقه، غذاهای اصیل ایرانی را با مواد اولیه‌ی تازه و به روش خانگی آماده می‌کند. سفارش آنلاین، ارسال سریع و طعم غذای خانه.',
            phone: '031-55441234',
            email: 'info@dig-dolbar.ir',
            instagram: 'dig_dolbar',
            website: 'www.dig-dolbar.ir',
            address: 'کاشان، خیابان امیرکبیر، نبش کوچه‌ی ۱۲',
            logoEmoji: '🍲',
            logo: '',
            cover: '',
        };

        const BRANCHES = [
            { id: 'br-central', name: 'شعبه مرکزی', isMain: true, isActive: true, archived: false, phone: '031-55441234', address: 'کاشان، خیابان امیرکبیر، نبش کوچه‌ی ۱۲' },
            { id: 'br-zaydi', name: 'شعبه زیدی', isMain: false, isActive: true, archived: false, phone: '031-55556842', address: 'کاشان، بلوار استاندارد، خیابان شهید اکرامی، پلاک ۴۸' },
            { id: 'br-rajaei', name: 'شعبه خیابان رجایی', isMain: false, isActive: true, archived: false, phone: '031-55551290', address: 'کاشان، خیابان رجایی، روبه‌روی مجتمع تجاری پارس' },
        ];

        /* تنظیمات ارسال و تحویل، به ازای هر شعبه */
        const DELIVERY = {
            'br-central': { deliveryEnabled: true, pickupEnabled: true, minOrder: 150000, deliveryFee: 30000, freeDeliveryEnabled: true, freeDeliveryMin: 250000, prepTime: 35 },
            'br-zaydi': { deliveryEnabled: true, pickupEnabled: true, minOrder: 120000, deliveryFee: 25000, freeDeliveryEnabled: true, freeDeliveryMin: 200000, prepTime: 30 },
            'br-rajaei': { deliveryEnabled: true, pickupEnabled: true, minOrder: 100000, deliveryFee: 35000, freeDeliveryEnabled: false, freeDeliveryMin: 0, prepTime: 40 },
        };

        /* تصاویر موجود در پروژه (بدون دانلود) و تصاویر اختصاصی محصولات در پوشه‌ی پنل */
        const IMG = {
            koobideh: '../assets/img/kebab-haj-reza.jpg',
            soltani: '../assets/img/chelo-kebab-bistoon.jpg',
            ghormeh: '../assets/img/dig-dolbar.jpg',
            baghali: '../assets/img/safari-traditional.jpg',
            pack4: '../assets/img/faib.jpg',
            barg: DIR + 'kabab-barg.jpg',
            jujeh: DIR + 'joojeh-kabab.jpg',
            fesenjan: DIR + 'fesenjan.jpg',
            gheimeh: DIR + 'gheimeh.jpg',
            kuku: DIR + 'kuku-sabzi.jpg',
            shirazi: DIR + 'salad-shirazi.jpg',
            mastKhiar: DIR + 'mast-o-khiar.jpg',
            zeytoon: DIR + 'zeytoon-parvardeh.jpg',
            sabzi: DIR + 'sabzi-khordan.jpg',
            doogh: DIR + 'doogh.jpg',
            soda: DIR + 'soda.jpg',
            juice: DIR + 'orange-juice.jpg',
            tea: DIR + 'tea.jpg',
            sholeh: DIR + 'sholeh-zard.jpg',
            fereni: DIR + 'fereni.jpg',
            bastani: DIR + 'bastani.jpg',
            pack10: DIR + 'catering-platter.jpg',
        };

        const CATEGORIES = [
            { id: 'c-kebab', name: 'کباب و چلو', emoji: '🍢', sortOrder: 1, isActive: true },
            { id: 'c-khoresht', name: 'خورشت و پلو', emoji: '🍛', sortOrder: 2, isActive: true },
            { id: 'c-starters', name: 'پیش‌غذا', emoji: '🥗', sortOrder: 3, isActive: true },
            { id: 'c-catering', name: 'پکیج کترینگ', emoji: '🍱', sortOrder: 4, isActive: true },
            { id: 'c-drinks', name: 'نوشیدنی', emoji: '🥤', sortOrder: 5, isActive: true },
            { id: 'c-desserts', name: 'دسر سنتی', emoji: '🍮', sortOrder: 6, isActive: true },
        ];

        const PRODUCTS = [
            {
                id: 'p-koobideh', name: 'چلو کباب کوبیده ویژه', categoryId: 'c-kebab', image: IMG.koobideh, price: 185000, prepTime: 35, inStock: true, isActive: true,
                description: 'کباب کوبیده از گوشت تازه‌ی گوسفندی، با برنج زعفرانی، گوجه‌ی کبابی و کره‌ی محلی.',
                variants: [{ id: 'v-kb-1', name: 'یک سیخ', price: 185000 }, { id: 'v-kb-2', name: 'دو سیخ', price: 320000 }, { id: 'v-kb-3', name: 'سه سیخ', price: 445000 }],
                addOnGroupIds: ['ag-kebab'],
            },
            {
                id: 'p-barg', name: 'چلو کباب برگ', categoryId: 'c-kebab', image: IMG.barg, price: 265000, prepTime: 40, inStock: true, isActive: true,
                description: 'کباب برگ از راسته‌ی گوسفندی، خوابانده‌شده در پیاز و زعفران، همراه با چلو و سبزیجات.',
                variants: [{ id: 'v-bg-1', name: 'یک پرس', price: 265000 }, { id: 'v-bg-2', name: 'دو پرس', price: 490000 }],
                addOnGroupIds: ['ag-kebab'],
            },
            {
                id: 'p-jujeh', name: 'جوجه کباب سنتی', categoryId: 'c-kebab', image: IMG.jujeh, price: 220000, prepTime: 40, inStock: true, isActive: true,
                description: 'مرغ تازه‌ی محلی در марیناد زعفران و ماست، با گوجه‌ی کبابی و چلو.',
                variants: [{ id: 'v-jj-1', name: 'با استخوان', price: 220000 }, { id: 'v-jj-2', name: 'بی‌استخوان', price: 255000 }],
                addOnGroupIds: ['ag-kebab'],
            },
            {
                id: 'p-soltani', name: 'کباب سلطانی', categoryId: 'c-kebab', image: IMG.soltani, price: 345000, prepTime: 45, inStock: true, isActive: true,
                description: 'ترکیب کباب برگ و کوبیده در یک سفره، با چلو زعفرانی و پیاز.',
                variants: [], addOnGroupIds: ['ag-kebab'],
            },
            {
                id: 'p-ghormeh', name: 'قورمه سبزی با گندم', categoryId: 'c-khoresht', image: IMG.ghormeh, price: 195000, prepTime: 25, inStock: true, isActive: true,
                description: 'خورشت قورمه سبزی خانگی با گوشت ماهیچه، لوبیا قرمز و لیمو عمانی، همراه با گندم.',
                variants: [], addOnGroupIds: ['ag-side'],
            },
            {
                id: 'p-baghali', name: 'باقالی پلو با ماهیچه', categoryId: 'c-khoresht', image: IMG.baghali, price: 240000, prepTime: 30, inStock: true, isActive: true,
                description: 'برنج معطر با باقالی تازه و شوید، سرو شده با گوشت ماهیچه‌ی پخته.',
                variants: [], addOnGroupIds: ['ag-side'],
            },
            {
                id: 'p-fesenjan', name: 'خورشت فسنجان', categoryId: 'c-khoresht', image: IMG.fesenjan, price: 210000, prepTime: 30, inStock: true, isActive: true,
                description: 'فسنجان ترش‌وشیرین با گردوی تازه و رب انار خانگی، با گوشت مرغ محلی و چلو.',
                variants: [], addOnGroupIds: ['ag-side'],
            },
            {
                id: 'p-gheimeh', name: 'قیمه‌پلو', categoryId: 'c-khoresht', image: IMG.gheimeh, price: 180000, prepTime: 25, inStock: true, isActive: true,
                description: 'خورشت قیمه با نخود، لیمو عمانی و سیب‌زمینی سرخ‌شده، همراه با چلو.',
                variants: [], addOnGroupIds: ['ag-side'],
            },
            {
                id: 'p-kuku', name: 'کوکو سبزی', categoryId: 'c-starters', image: IMG.kuku, price: 85000, prepTime: 15, inStock: true, isActive: true,
                description: 'کوکو سبزی خانگی با سبزی تازه، گردو و زرشک؛ مناسب برای دو تا سه نفر.',
                variants: [], addOnGroupIds: [],
            },
            {
                id: 'p-shirazi', name: 'سالاد شیرازی', categoryId: 'c-starters', image: IMG.shirazi, price: 45000, prepTime: 5, inStock: true, isActive: true,
                description: 'ترکیب تازه‌ی خیار، گوجه و پیاز با آبغوره‌ی محلی.',
                variants: [], addOnGroupIds: [],
            },
            {
                id: 'p-mastkhiar', name: 'ماست و خیار', categoryId: 'c-starters', image: IMG.mastKhiar, price: 35000, prepTime: 5, inStock: true, isActive: true,
                description: 'ماست چکیده‌ی محلی با خیار تازه، گردو و گل محمدی.',
                variants: [], addOnGroupIds: [],
            },
            {
                id: 'p-zeytoon', name: 'زیتون پرورده', categoryId: 'c-starters', image: IMG.zeytoon, price: 65000, prepTime: 5, inStock: true, isActive: true,
                description: 'زیتون پرورده‌ی خانگی با گردو، رب انار و آویشن.',
                variants: [], addOnGroupIds: [],
            },
            {
                id: 'p-sabzi', name: 'سبزی خوردن با نان سنگک', categoryId: 'c-starters', image: IMG.sabzi, price: 40000, prepTime: 5, inStock: true, isActive: true,
                description: 'سبزی خوردن تازه‌ی صبح، با نان سنگک تازه و پنیر محلی.',
                variants: [], addOnGroupIds: [],
            },
            {
                id: 'p-pack4', name: 'پکیج کترینگ ۴ نفره', categoryId: 'c-catering', image: IMG.pack4, price: 850000, prepTime: 120, inStock: true, isActive: true,
                description: 'سفره‌ی کامل برای چهار نفر: قورمه سبزی با گندم، سالاد شیرازی، ماست و خیار، سبزی خوردن و دوغ.',
                variants: [{ id: 'v-p4-veg', name: 'معمولی', price: 850000 }, { id: 'v-p4-mix', name: 'با کباب کوبیده', price: 1150000 }],
                addOnGroupIds: ['ag-pack-drink'],
            },
            {
                id: 'p-pack10', name: 'پکیج مهمانی ۱۰ نفره', categoryId: 'c-catering', image: IMG.pack10, price: 1950000, prepTime: 180, inStock: true, isActive: true,
                description: 'سفره‌ی مهمانی برای ده نفر با چهار نوع خورشت، پیش‌غذا، سبزی خوردن با نان و نوشیدنی.',
                variants: [], addOnGroupIds: ['ag-pack-drink'],
            },
            {
                id: 'p-doogh', name: 'دوغ محلی سنتی', categoryId: 'c-drinks', image: IMG.doogh, price: 25000, prepTime: 1, inStock: true, isActive: true,
                description: 'دوغ محلی گازدار با عطر نعناع؛ سرد و تازه.',
                variants: [], addOnGroupIds: [],
            },
            {
                id: 'p-soda', name: 'نوشابه‌ی گازدار', categoryId: 'c-drinks', image: IMG.soda, price: 25000, prepTime: 1, inStock: true, isActive: true,
                description: 'نوشابه‌ی گازدار قوطی؛ همیشه سرد سرو می‌شود.',
                variants: [{ id: 'v-sd-cola', name: 'کولا', price: 25000 }, { id: 'v-sd-orange', name: 'پرتقالی', price: 25000 }],
                addOnGroupIds: [],
            },
            {
                id: 'p-juice', name: 'آب‌پرتقال طبیعی', categoryId: 'c-drinks', image: IMG.juice, price: 55000, prepTime: 5, inStock: true, isActive: false,
                description: 'آب‌پرتقال تازه‌گرفته بدون شکر افزوده (یک لیوان)؛ محصول فصلی.',
                variants: [], addOnGroupIds: [],
            },
            {
                id: 'p-tea', name: 'چای سنتی', categoryId: 'c-drinks', image: IMG.tea, price: 20000, prepTime: 5, inStock: true, isActive: true,
                description: 'چای دم‌کشیده‌ی لاهیجان در استکان، با نبات.',
                variants: [], addOnGroupIds: [],
            },
            {
                id: 'p-sholeh', name: 'شله زرد', categoryId: 'c-desserts', image: IMG.sholeh, price: 55000, prepTime: 5, inStock: true, isActive: true,
                description: 'شله زرد زعفرانی با خلال بادام و پسته (یک ظرف).',
                variants: [], addOnGroupIds: ['ag-dessert'],
            },
            {
                id: 'p-fereni', name: 'فرنی زعفرانی', categoryId: 'c-desserts', image: IMG.fereni, price: 45000, prepTime: 5, inStock: true, isActive: true,
                description: 'فرنی سنتی با شیر محلی، زعفران و دارچین (یک ظرف).',
                variants: [], addOnGroupIds: ['ag-dessert'],
            },
            {
                id: 'p-bastani', name: 'بستنی سنتی زعفرانی', categoryId: 'c-desserts', image: IMG.bastani, price: 65000, prepTime: 5, inStock: false, isActive: true,
                description: 'بستنی سنتی با زعفران، گلاب و پسته (یک ظرف).',
                variants: [], addOnGroupIds: [],
            },
        ];

        const ADDON_GROUPS = [
            {
                id: 'ag-kebab', name: 'افزودنی‌های کباب', required: false, min: 0, max: 3,
                options: [{ id: 'o-1', name: 'کره‌ی محلی', price: 15000 }, { id: 'o-2', name: 'گوجه کبابی', price: 20000 }, { id: 'o-3', name: 'پیاز و سبزی', price: 5000 }, { id: 'o-4', name: 'نان سنگک اضافه', price: 10000 }],
            },
            {
                id: 'ag-side', name: 'ترشی و زیتون', required: false, min: 0, max: 2,
                options: [{ id: 'o-5', name: 'ترشی مخلوط خانگی', price: 20000 }, { id: 'o-6', name: 'زیتون پرورده (۱۰۰ گرم)', price: 25000 }, { id: 'o-7', name: 'سالاد شیرازی اضافه', price: 45000 }],
            },
            {
                id: 'ag-pack-drink', name: 'نوشیدنی همراه پکیج', required: true, min: 1, max: 1,
                options: [{ id: 'o-8', name: 'دوغ محلی', price: 15000 }, { id: 'o-9', name: 'نوشابه', price: 15000 }, { id: 'o-10', name: 'آب‌پرتقال', price: 30000 }],
            },
            {
                id: 'ag-dessert', name: 'افزودنی دسر', required: false, min: 0, max: 1,
                options: [{ id: 'o-11', name: 'خلال پسته‌ی اضافه', price: 20000 }, { id: 'o-12', name: 'بستنی زعفرانی', price: 35000 }],
            },
        ];

        const CUSTOMERS = [
            { id: 'cu-ali', firstName: 'علی', lastName: 'محمدی', phone: '09919772023', addresses: [{ title: 'صفاری', detail: 'کاشان، زیدی، استاندارد، شهید اکرامی قبل از میدان' }, { title: 'محل کار', detail: 'کاشان، خیابان رجایی، مجتمع تجاری پارس، طبقه ۳' }] },
            { id: 'cu-sara', firstName: 'سارا', lastName: 'احمدی', phone: '09131234567', addresses: [{ title: 'خانه', detail: 'کاشان، خیابان امیرکبیر، کوچه‌ی ۸، پلاک ۱۴' }] },
            { id: 'cu-reza', firstName: 'رضا', lastName: 'کریمی', phone: '09356482190', addresses: [{ title: 'خانه', detail: 'کاشان، بلوار استاندارد، خیابان شهید اکرامی، کوچه‌ی ۵' }] },
            { id: 'cu-maryam', firstName: 'مریم', lastName: 'حسینی', phone: '09198765432', addresses: [{ title: 'خانه', detail: 'کاشان، محله‌ی طاهر و منصور، خیابان معلم، پلاک ۲۲' }] },
            { id: 'cu-hossein', firstName: 'حسین', lastName: 'موسوی', phone: '09381112233', addresses: [{ title: 'خانه', detail: 'کاشان، خیابان رجایی، کوچه‌ی ۱۲، واحد ۲' }] },
            { id: 'cu-negar', firstName: 'نگار', lastName: 'رضایی', phone: '09034567891', addresses: [{ title: 'خانه', detail: 'کاشان، چهارراه فردوسی، ساختمان رضا، طبقه‌ی ۴' }] },
            { id: 'cu-amir', firstName: 'امیر', lastName: 'شریفی', phone: '09127778899', addresses: [{ title: 'خانه', detail: 'کاشان، خیابان فاضل نطنزی، کوچه‌ی ۹' }] },
            { id: 'cu-fatemeh', firstName: 'فاطمه', lastName: 'نوری', phone: '09213334455', addresses: [{ title: 'خانه', detail: 'کاشان، خیابان بابا افضل، پلاک ۳۱' }] },
            { id: 'cu-mohammad', firstName: 'محمد', lastName: 'صادقی', phone: '09156667788', addresses: [{ title: 'خانه', detail: 'کاشان، بلوار استاندارد، نبش کوچه‌ی ۱۰' }] },
            { id: 'cu-zahra', firstName: 'زهرا', lastName: 'کاظمی', phone: '09398889900', addresses: [{ title: 'خانه', detail: 'کاشان، خیابان رجایی، مجتمع آفتاب، بلوک ب، واحد ۷' }] },
        ];

        const STAFF = [
            { id: 'st-1', firstName: 'محمود', lastName: 'رضایی', phone: '09131112233', role: 'manager', branchIds: ['br-central', 'br-zaydi', 'br-rajaei'], isActive: true },
            { id: 'st-2', firstName: 'نیلوفر', lastName: 'احمدی', phone: '09134445566', role: 'manager', branchIds: ['br-central', 'br-zaydi', 'br-rajaei'], isActive: true },
            { id: 'st-3', firstName: 'علی', lastName: 'توکلی', phone: '09357778899', role: 'operator', branchIds: ['br-central', 'br-zaydi'], isActive: true },
            { id: 'st-4', firstName: 'سمیرا', lastName: 'یوسفی', phone: '09361112233', role: 'operator', branchIds: ['br-central', 'br-zaydi', 'br-rajaei'], isActive: true },
            { id: 'st-5', firstName: 'کیان', lastName: 'مرادی', phone: '09193334455', role: 'branch_manager', branchIds: ['br-central'], isActive: true },
            { id: 'st-6', firstName: 'هلیا', lastName: 'نوروزی', phone: '09025556677', role: 'branch_manager', branchIds: ['br-zaydi'], isActive: true },
            { id: 'st-7', firstName: 'آرش', lastName: 'صالحی', phone: '09386667788', role: 'branch_manager', branchIds: ['br-rajaei'], isActive: false },
        ];

        const ROLES = {
            manager: { label: 'مدیر', description: 'دسترسی کامل به سفارش‌ها، منو، گزارش‌ها، پرسنل و تنظیمات فروشگاه.' },
            operator: { label: 'اپراتور سفارش‌ها', description: 'مشاهده و تغییر وضعیت سفارش‌ها، مشاهده منو و نظرات؛ بدون دسترسی به گزارش مالی و پرسنل.' },
            branch_manager: { label: 'مسئول شعبه', description: 'مدیریت سفارش‌ها، ساعات کاری و منوی شعبه‌ی خود؛ مشاهده گزارش‌های همان شعبه.' },
        };

        /* نظرات: تاریخ و سفارش مرتبط بعد از تولید سفارش‌ها مشخص می‌شود */
        const REVIEWS = [
            { id: 'rv-1', customerId: 'cu-maryam', branchId: 'br-central', rating: 5, text: 'قورمه سبزی عالی بود، دقیقاً طعم غذای خانه. ارسال هم خیلی سریع بود.', reply: 'ممنون از نظر گرمتان؛ خوشحالیم که راضی بودید.' },
            { id: 'rv-2', customerId: 'cu-reza', branchId: 'br-zaydi', rating: 5, text: 'کباب کوبیده‌تان بهترین کبابی بود که مدت‌ها خوردم. گرم و تازه رسید.', reply: '' },
            { id: 'rv-3', customerId: 'cu-zahra', branchId: 'br-central', rating: 5, text: 'برای مهمانی پکیج ده نفره گرفتیم؛ همه‌ی مهمان‌ها تعریف کردند. بسته‌بندی تمیز و کامل.', reply: 'سلام زهرا خانم؛ از اعتماد شما سپاسگزاریم. برای مهمانی‌های بعدی هم منتظر شما هستیم.' },
            { id: 'rv-4', customerId: 'cu-hossein', branchId: 'br-rajaei', rating: 5, text: 'چند ماه است هر هفته سفارش می‌دهم و کیفیت ثابت مانده. دوغ محلی‌تان حرف ندارد.', reply: '' },
            { id: 'rv-5', customerId: 'cu-negar', branchId: 'br-zaydi', rating: 5, text: 'جوجه کباب ملایم و خوش‌طعم بود. کره و گوجه‌ی کبابی همراهش خیلی خوب بود.', reply: '' },
            { id: 'rv-6', customerId: 'cu-fatemeh', branchId: 'br-central', rating: 5, text: 'شله زردتان عالی بود؛ نه خیلی شیرین نه بی‌مزه. سر ساعت رسید.', reply: 'ممنون؛ شله زرد هر روز صبح تازه پخته می‌شود.' },
            { id: 'rv-7', customerId: 'cu-sara', branchId: 'br-central', rating: 5, text: 'سالاد شیرازی خیلی تازه بود و سبزی خوردن تمیز. ممنون از تیم خوبتان.', reply: '' },
            { id: 'rv-8', customerId: 'cu-amir', branchId: 'br-rajaei', rating: 5, text: 'ساعت ۱۲ ظهر سفارش دادم و برای ناهار سر وقت رسید. عالی.', reply: '' },
            { id: 'rv-9', customerId: 'cu-mohammad', branchId: 'br-zaydi', rating: 4, text: 'غذا خوب بود ولی کمی دیرتر از زمان تخمینی رسید.', reply: 'سلام؛ بابت تأخیر عذرخواهی می‌کنیم. وضعیت پیک‌ها را با شعبه بررسی کردیم.' },
            { id: 'rv-10', customerId: 'cu-sara', branchId: 'br-rajaei', rating: 4, text: 'فسنجان خوشمزه بود، فقط کاش کمی شیرین‌تر بود. بقیه‌ی چیزها عالی.', reply: '' },
            { id: 'rv-11', customerId: 'cu-reza', branchId: 'br-central', rating: 4, text: 'قیمه‌پلو خوب بود اما سیب‌زمینی‌ها کمی زیاد سرخ شده بودند.', reply: '' },
            { id: 'rv-12', customerId: 'cu-maryam', branchId: 'br-zaydi', rating: 4, text: 'بسته‌بندی خوب بود، فقط نان کمی سرد شده بود.', reply: '' },
            { id: 'rv-13', customerId: 'cu-amir', branchId: 'br-central', rating: 3, text: 'طعم غذا قابل قبول بود ولی مقدارش برای این قیمت کمی کم به نظر رسید.', reply: '' },
            { id: 'rv-14', customerId: 'cu-zahra', branchId: 'br-rajaei', rating: 3, text: 'این بار دوغ همراه سفارش فراموش شده بود؛ بعد از تماس همان روز جبران کردند.', reply: 'حق با شماست؛ سفارش جایگزین همان ساعت ارسال شد. شرمنده از این تجربه.' },
            { id: 'rv-15', customerId: 'cu-mohammad', branchId: 'br-central', rating: 2, text: 'سفارش چهل دقیقه دیرتر رسید و غذا سرد شده بود. امیدوارم بهتر شود.', reply: 'سلام؛ شرمنده از این تجربه. مشکل با پیک بررسی و کامل پیگیری شد و برای سفارش بعدی کد تخفیف برایتان پیامک شد.' },
            { id: 'rv-16', customerId: 'cu-hossein', branchId: 'br-zaydi', rating: 1, text: 'کباب برگ سفارش دادم ولی طعمش شبیه کوبیده بود و خیلی پخته بود. جای بهتر دارد.', reply: '' },
        ];

        /* گالری تصاویر قابل انتخاب برای محصولات */
        const GALLERY = Object.keys(IMG).map(key => ({ src: IMG[key], alt: key }));

        return { STORE: STORE, BRANCHES: BRANCHES, DELIVERY: DELIVERY, CATEGORIES: CATEGORIES, PRODUCTS: PRODUCTS, ADDON_GROUPS: ADDON_GROUPS, CUSTOMERS: CUSTOMERS, STAFF: STAFF, ROLES: ROLES, REVIEWS: REVIEWS, GALLERY: GALLERY };
    })();
})();
