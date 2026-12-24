/* ==========================================================================
   پنل مدیریت فروشگاه — منو و محصولات
   --------------------------------------------------------------------------
   سه تب: محصولات (جست‌وجو/فیلتر، فعال‌بودن، موجودی، حذف)، دسته‌بندی‌ها (ایجاد، ویرایش،
   فعال‌بودن، تغییر ترتیب با درگ یا دکمه، حذف با انتقال محصولات) و گروه‌های افزودنی.
   ویرایشگر کامل محصول (تنوع‌ها و افزودنی‌ها) در product-edit.js است.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.menu = (function () {
        const U = MA.U;
        const ui = MA.ui;
        const F = MA.form;
        const E = MA.editors;
        const I = (name, cls) => MA.icons.icon(name, cls);

        const TABS = [['products', 'محصولات'], ['categories', 'دسته‌بندی‌ها'], ['addons', 'افزودنی‌ها']];
        const STATUSES = [['all', 'همه‌ی وضعیت‌ها'], ['active', 'فعال و موجود'], ['inactive', 'غیرفعال'], ['out', 'ناموجود']];

        let box = null;
        let tab = 'products';
        let filters = { q: '', category: 'all', status: 'all' };
        let dragId = null;

        /* ---------- کمکی‌ها ---------- */

        function tabFromPath() {
            const parts = MA.router.path();
            return parts[1] === 'categories' ? 'categories' : (parts[1] === 'addons' ? 'addons' : 'products');
        }

        function title() {
            return tab === 'categories' ? 'دسته‌بندی‌های منو' : (tab === 'addons' ? 'گروه‌های افزودنی' : 'منو و محصولات');
        }

        function categoryOf(id) {
            return MA.store.state.categories.find(c => c.id === id) || null;
        }

        function thumb(product, size) {
            const category = categoryOf(product.categoryId);
            if (product.image) return '<img src="' + U.esc(product.image) + '" alt="" class="thumb ' + (size || '') + '" loading="lazy">';
            return '<span class="thumb ' + (size || '') + ' img-tile">' + (category ? category.emoji : '🍽️') + '</span>';
        }

        function toggle(name, id, checked, label) {
            return '<label class="switch"><input type="checkbox" data-toggle="' + name + '" data-id="' + U.esc(id) + '"' + (checked ? ' checked' : '') + ' aria-label="' + label + '">' +
                '<span class="switch-track"><span class="switch-thumb"></span></span></label>';
        }

        function editLink(href, label) {
            return '<a class="btn btn-ghost btn-sm btn-icon" href="' + href + '" aria-label="' + label + '" title="' + label + '">' + I('edit') + '</a>';
        }

        function removeButton(action, id, label) {
            return '<button type="button" class="btn btn-danger-ghost btn-sm btn-icon" data-action="' + action + '" data-id="' + U.esc(id) + '" aria-label="' + label + '" title="' + label + '">' + I('trash') + '</button>';
        }

        /* ---------- تب محصولات ---------- */

        function statusMatch(product) {
            if (filters.status === 'active') return product.isActive && product.inStock;
            if (filters.status === 'inactive') return !product.isActive;
            if (filters.status === 'out') return product.isActive && !product.inStock;
            return true;
        }

        function productsHtml() {
            const state = MA.store.state;
            const query = U.normalizeFa(filters.q);
            const list = state.products.filter(product =>
                (filters.category === 'all' || product.categoryId === filters.category) &&
                statusMatch(product) &&
                (!query || U.normalizeFa(product.name + ' ' + (categoryOf(product.categoryId) || { name: '' }).name).indexOf(query) !== -1)
            ).sort((a, b) => (categoryOf(a.categoryId) || { sortOrder: 0 }).sortOrder - (categoryOf(b.categoryId) || { sortOrder: 0 }).sortOrder);

            const toolbar =
                '<div class="toolbar-row mb-3">' +
                '<div class="search grow">' + I('search') + '<input type="search" id="product-q" class="input" placeholder="جست‌وجوی نام محصول…" aria-label="جست‌وجوی محصول" autocomplete="off"></div>' +
                F.select({ name: 'category', value: filters.category, className: 'w-auto', ariaLabel: 'فیلتر دسته', options: [{ value: 'all', label: 'همه‌ی دسته‌ها' }].concat(state.categories.map(c => ({ value: c.id, label: c.emoji + ' ' + c.name }))) }) +
                F.select({ name: 'status', value: filters.status, className: 'w-auto', ariaLabel: 'فیلتر وضعیت', options: STATUSES.map(s => ({ value: s[0], label: s[1] })) }) +
                '</div>';

            if (!list.length) {
                return toolbar + '<div class="card">' + ui.empty({
                    icon: state.products.length ? 'search' : 'cube',
                    title: state.products.length ? 'محصولی با این فیلترها پیدا نشد' : 'هنوز محصولی اضافه نشده',
                    text: state.products.length ? 'عبارت جست‌وجو یا فیلترها را تغییر دهید.' : 'اولین محصول منو را اضافه کنید تا در سفارش‌ها قابل انتخاب شود.',
                    action: state.products.length ? '<button type="button" class="btn btn-secondary mt-2" data-action="clear-filters">نمایش همه‌ی محصولات</button>' : '<a class="btn btn-primary mt-2" href="#/menu/products/new">افزودن محصول</a>',
                }) + '</div>';
            }

            const rows = list.map(product => {
                const category = categoryOf(product.categoryId);
                const extras =
                    (product.variants.length ? '<span class="chip chip-soft">' + U.faDigits(product.variants.length) + ' تنوع</span>' : '') +
                    (product.addOnGroupIds.length ? '<span class="chip chip-soft">' + U.faDigits(product.addOnGroupIds.length) + ' افزودنی</span>' : '');
                const name = '<a class="link" href="#/menu/products/' + U.esc(product.id) + '/edit">' + U.esc(product.name) + '</a>';
                const badge = !product.inStock ? '<span class="badge badge-neutral no-dot">ناموجود</span>' : '';
                return {
                    attrs: 'data-row="' + U.esc(product.id) + '"',
                    cells: [
                        '<span class="cell-prod">' + thumb(product) + '<div class="min-w-0">' + name + '<span class="cell-sub">' + U.truncate(product.description, 46) + '</span></div></span>',
                        category ? '<span class="chip">' + category.emoji + ' ' + U.esc(category.name) + '</span>' : '<span class="cell-sub">بدون دسته</span>',
                        '<span class="num font-bold nowrap">' + U.priceLabel(product) + '</span>',
                        '<div class="flex items-center gap-2">' + toggle('active', product.id, product.isActive, 'فعال بودن ' + product.name) + '</div>',
                        '<div class="flex items-center gap-2">' + toggle('stock', product.id, product.inStock, 'موجودی ' + product.name) + badge + '</div>',
                        '<div class="flex flex-wrap gap-1">' + (extras || '<span class="cell-sub">—</span>') + '</div>',
                        '<div class="row-actions">' + editLink('#/menu/products/' + U.esc(product.id) + '/edit', 'ویرایش ' + product.name) + removeButton('delete-product', product.id, 'حذف ' + product.name) + '</div>',
                    ],
                    card:
                        '<div class="dl-card">' +
                        '<div class="flex items-center gap-3"><span class="shrink-0">' + thumb(product, 'thumb-lg') + '</span>' +
                        '<div class="min-w-0 flex-1">' + name + '<div class="cell-sub">' + (category ? category.emoji + ' ' + U.esc(category.name) : '') + '</div>' +
                        '<div class="font-bold mt-0.5">' + U.priceLabel(product) + '</div></div></div>' +
                        '<div class="dl-card-foot">' +
                        '<label class="switch"><input type="checkbox" data-toggle="active" data-id="' + U.esc(product.id) + '"' + (product.isActive ? ' checked' : '') + ' aria-label="فعال بودن"><span class="switch-track"><span class="switch-thumb"></span></span><span class="switch-label text-xs">فروش فعال</span></label>' +
                        '<label class="switch"><input type="checkbox" data-toggle="stock" data-id="' + U.esc(product.id) + '"' + (product.inStock ? ' checked' : '') + ' aria-label="موجودی"><span class="switch-track"><span class="switch-thumb"></span></span><span class="switch-label text-xs">موجود</span></label>' +
                        '</div>' +
                        '<div class="dl-card-foot"><div class="flex flex-wrap gap-1">' + (extras || '<span class="cell-sub">بدون تنوع و افزودنی</span>') + '</div>' +
                        '<div class="row-actions">' + editLink('#/menu/products/' + U.esc(product.id) + '/edit', 'ویرایش') + removeButton('delete-product', product.id, 'حذف') + '</div></div>' +
                        '</div>',
                };
            });

            return toolbar +
                '<p class="text-sm muted mb-3">' + U.faDigits(list.length) + ' محصول' + (filters.status !== 'all' || filters.category !== 'all' || filters.q ? ' — <button type="button" class="link" data-action="clear-filters">پاک کردن فیلترها</button>' : '') + '</p>' +
                MA.list.table({
                    columns: [{ label: 'محصول' }, { label: 'دسته', className: 'col-lg' }, { label: 'قیمت', className: 'num' }, { label: 'فروش', className: 'col-lg' }, { label: 'موجودی' }, { label: 'تنوع / افزودنی', className: 'col-lg' }, { label: 'عملیات' }],
                    rows: rows,
                    className: 'table-compact',
                });
        }

        /* ---------- تب دسته‌بندی‌ها ---------- */

        function categoriesHtml() {
            const state = MA.store.state;
            const categories = state.categories.slice().sort((a, b) => a.sortOrder - b.sortOrder);
            if (!categories.length) {
                return '<div class="card">' + ui.empty({ icon: 'menu', title: 'هنوز دسته‌بندی وجود ندارد', text: 'دسته‌بندی‌ها منو را برای مشتری مرتب می‌کنند.', action: '<button type="button" class="btn btn-primary mt-2" data-action="new-category">ایجاد دسته‌بندی</button>' }) + '</div>';
            }
            const last = categories.length - 1;
            const rows = categories.map((category, index) => {
                const count = state.products.filter(p => p.categoryId === category.id).length;
                const name = '<div class="flex items-center gap-3"><span class="thumb img-tile" aria-hidden="true">' + category.emoji + '</span><div><span class="cell-main">' + U.esc(category.name) + '</span><span class="cell-sub">' + U.faDigits(count) + ' محصول</span></div></div>';
                const order =
                    '<div class="flex items-center gap-1">' +
                    '<button type="button" class="btn btn-ghost btn-sm btn-icon" data-action="cat-up" data-id="' + U.esc(category.id) + '" aria-label="انتقال به بالا" title="انتقال به بالا"' + (index === 0 ? ' disabled' : '') + '>' + I('arrow-up') + '</button>' +
                    '<button type="button" class="btn btn-ghost btn-sm btn-icon" data-action="cat-down" data-id="' + U.esc(category.id) + '" aria-label="انتقال به پایین" title="انتقال به پایین"' + (index === last ? ' disabled' : '') + '>' + I('arrow-down') + '</button>' +
                    '<span class="ico faint hidden md:inline-block" title="با کشیدن هم می‌توانید جابه‌جا کنید">' + I('drag') + '</span></div>';
                const actions = '<div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="cat-edit" data-id="' + U.esc(category.id) + '">' + I('edit') + '<span class="hidden sm:inline">ویرایش</span></button>' + removeButton('cat-delete', category.id, 'حذف دسته‌بندی') + '</div>';
                return {
                    attrs: 'data-cat="' + U.esc(category.id) + '" draggable="true"',
                    cells: [name, '<span class="num">' + U.faDigits(count) + '</span>', toggle('category', category.id, category.isActive, 'فعال بودن دسته‌بندی'), order, actions],
                    card:
                        '<div class="dl-card">' +
                        '<div class="dl-card-head"><div class="flex items-center gap-3"><span class="thumb img-tile" aria-hidden="true">' + category.emoji + '</span><div><span class="dl-card-title">' + U.esc(category.name) + '</span><div class="cell-sub">' + U.faDigits(count) + ' محصول</div></div></div>' + toggle('category', category.id, category.isActive, 'فعال بودن دسته‌بندی') + '</div>' +
                        '<div class="dl-card-foot">' + order + actions + '</div></div>',
                };
            });
            return '<div class="alert alert-info mb-3">' + I('info') + '<div>ترتیب دسته‌بندی‌ها همان ترتیبی است که مشتری در منو می‌بیند. با دکمه‌های بالا/پایین یا کشیدن ردیف جابه‌جا کنید.</div></div>' +
                MA.list.table({ columns: [{ label: 'دسته‌بندی' }, { label: 'محصولات', className: 'num' }, { label: 'وضعیت' }, { label: 'ترتیب', className: 'col-lg' }, { label: 'عملیات' }], rows: rows, className: 'table-compact' });
        }

        /* ---------- تب افزودنی‌ها ---------- */

        function addonsHtml() {
            const state = MA.store.state;
            if (!state.addOnGroups.length) {
                return '<div class="card">' + ui.empty({ icon: 'plus', title: 'هنوز گروه افزودنی وجود ندارد', text: 'گروه افزودنی مجموعه‌ای از گزینه‌های قابل انتخاب برای محصولات است؛ مثل «پنیر اضافه» یا «نوشیدنی همراه».', action: '<button type="button" class="btn btn-primary mt-2" data-action="new-addon">ایجاد گروه افزودنی</button>' }) + '</div>';
            }
            const rows = state.addOnGroups.map(group => {
                const used = state.products.filter(p => p.addOnGroupIds.indexOf(group.id) !== -1).length;
                const type = group.required ? '<span class="badge badge-warning no-dot">اجباری</span>' : '<span class="badge badge-neutral no-dot">اختیاری</span>';
                const limit = group.required ? U.faDigits(group.min) + ' تا ' + (group.max ? U.faDigits(group.max) : 'بدون محدودیت') : 'تا ' + (group.max ? U.faDigits(group.max) : 'بدون محدودیت');
                const options = '<div class="flex flex-wrap gap-1">' + group.options.map(o => '<span class="chip">' + U.esc(o.name) + (o.price ? ' · ' + U.price(o.price) : '') + '</span>').join('') + '</div>';
                const actions = '<div class="row-actions"><button type="button" class="btn btn-ghost btn-sm" data-action="addon-edit" data-id="' + U.esc(group.id) + '">' + I('edit') + '<span class="hidden sm:inline">ویرایش</span></button>' + removeButton('addon-delete', group.id, 'حذف گروه افزودنی') + '</div>';
                const name = '<span class="cell-main">' + U.esc(group.name) + '</span><span class="cell-sub">' + U.faDigits(group.options.length) + ' گزینه · استفاده در ' + U.faDigits(used) + ' محصول</span>';
                return {
                    attrs: 'data-addon="' + U.esc(group.id) + '"',
                    cells: [name, type, '<span class="nowrap">' + limit + '</span>', '<div class="max-w-xs">' + options + '</div>', actions],
                    card:
                        '<div class="dl-card"><div class="dl-card-head"><div><span class="dl-card-title">' + U.esc(group.name) + '</span><div class="cell-sub">' + U.faDigits(group.options.length) + ' گزینه · استفاده در ' + U.faDigits(used) + ' محصول</div></div>' + type + '</div>' +
                        '<div class="mb-2">' + options + '</div>' +
                        '<div class="dl-card-foot"><span class="text-xs muted">انتخاب: ' + limit + '</span>' + actions + '</div></div>',
                };
            });
            return MA.list.table({ columns: [{ label: 'گروه افزودنی' }, { label: 'نوع' }, { label: 'تعداد انتخاب' }, { label: 'گزینه‌ها', className: 'col-lg' }, { label: 'عملیات' }], rows: rows, className: 'table-compact' });
        }

        /* ---------- رندر و اتصال ---------- */

        function render() {
            if (!box) return;
            const state = MA.store.state;
            const counts = { products: state.products.length, categories: state.categories.length, addons: state.addOnGroups.length };
            const tabs = '<div class="tabs" role="tablist" aria-label="بخش‌های منو">' + TABS.map(item =>
                '<a class="tab" role="tab" href="#/menu' + (item[0] === 'products' ? '' : '/' + item[0]) + '" aria-selected="' + (tab === item[0]) + '">' + item[1] +
                ' <span class="tab-count">' + U.faDigits(counts[item[0]]) + '</span></a>'
            ).join('') + '</div>';
            const actions = tab === 'products'
                ? '<a class="btn btn-primary" href="#/menu/products/new">' + I('plus') + '<span>محصول جدید</span></a>'
                : tab === 'categories'
                    ? '<button type="button" class="btn btn-primary" data-action="new-category">' + I('plus') + '<span>دسته‌بندی جدید</span></button>'
                    : '<button type="button" class="btn btn-primary" data-action="new-addon">' + I('plus') + '<span>گروه افزودنی جدید</span></button>';
            const desc = tab === 'products' ? 'محصولات منو را اضافه، ویرایش یا غیرفعال کنید. قیمت، تنوع‌ها و افزودنی‌ها از همین‌جا مدیریت می‌شوند.'
                : tab === 'categories' ? 'دسته‌بندی‌ها، ترتیب آن‌ها و وضعیت نمایش در منو.'
                : 'گروه‌های افزودنی که به محصولات متصل می‌شوند؛ اجباری یا اختیاری، با حداقل و حداکثر انتخاب.';
            box.innerHTML = ui.pageHead({ title: title(), desc: desc, actions: actions }) +
                '<div class="mb-4">' + tabs + '</div>' +
                (tab === 'products' ? productsHtml() : (tab === 'categories' ? categoriesHtml() : addonsHtml()));
            bind();
        }

        function bind() {
            const search = box.querySelector('#product-q');
            if (search) {
                search.value = filters.q;
                search.addEventListener('input', U.debounce(() => { filters.q = search.value.trim(); render(); const q = box.querySelector('#product-q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 220));
            }
            box.querySelectorAll('select[name]').forEach(select => {
                select.addEventListener('change', () => { filters[select.name] = select.value; render(); });
            });

            // جابه‌جایی دسته‌بندی با کشیدن
            const body = box.querySelector('[data-cat]');
            const tableBody = body ? body.parentElement : null;
            if (!tableBody) return;
            tableBody.addEventListener('dragstart', event => {
                const row = event.target.closest('tr[data-cat]');
                if (!row) return;
                dragId = row.dataset.cat;
                row.classList.add('dragging');
                event.dataTransfer.effectAllowed = 'move';
            });
            tableBody.addEventListener('dragover', event => {
                const row = event.target.closest('tr[data-cat]');
                if (!row || !dragId) return;
                event.preventDefault();
                tableBody.querySelectorAll('.drop-target').forEach(node => node.classList.remove('drop-target'));
                row.classList.add('drop-target');
            });
            tableBody.addEventListener('drop', event => {
                const row = event.target.closest('tr[data-cat]');
                if (!row || !dragId) return;
                event.preventDefault();
                moveCategory(dragId, row.dataset.cat);
            });
            tableBody.addEventListener('dragend', () => {
                dragId = null;
                tableBody.querySelectorAll('.dragging, .drop-target').forEach(node => node.classList.remove('dragging', 'drop-target'));
            });
        }

        /* ---------- عملیات دسته‌بندی ---------- */

        function sortedCategories(state) {
            return state.categories.slice().sort((a, b) => a.sortOrder - b.sortOrder);
        }

        function renumber(state, list) {
            list.forEach((category, index) => { category.sortOrder = index + 1; });
        }

        /** جابه‌جایی دسته‌ی source به جای دسته‌ی target */
        function moveCategory(sourceId, targetId) {
            if (!sourceId || !targetId || sourceId === targetId) return;
            MA.store.commit(state => {
                const list = sortedCategories(state);
                const from = list.findIndex(c => c.id === sourceId);
                const to = list.findIndex(c => c.id === targetId);
                if (from === -1 || to === -1) return;
                list.splice(to, 0, list.splice(from, 1)[0]);
                renumber(state, list);
            });
        }

        function shiftCategory(id, offset) {
            MA.store.commit(state => {
                const list = sortedCategories(state);
                const index = list.findIndex(c => c.id === id);
                const target = index + offset;
                if (index === -1 || target < 0 || target >= list.length) return;
                list.splice(target, 0, list.splice(index, 1)[0]);
                renumber(state, list);
            });
        }

        function deleteCategory(id) {
            const state = MA.store.state;
            const category = state.categories.find(c => c.id === id);
            if (!category) return;
            if (state.categories.length <= 1) {
                ui.toast('حداقل یک دسته‌بندی باید باقی بماند', 'warning');
                return;
            }
            const count = state.products.filter(p => p.categoryId === id).length;
            if (!count) {
                ui.confirm({ title: 'حذف دسته‌بندی', message: 'دسته‌بندی «' + category.name + '» حذف می‌شود. این دسته محصولی ندارد.', confirmText: 'حذف', danger: true }).then(ok => {
                    if (!ok) return;
                    MA.store.commit(s => { s.categories = sortedCategories(s).filter(c => c.id !== id); renumber(s, s.categories); });
                    ui.toast('دسته‌بندی حذف شد', 'success');
                });
                return;
            }
            const others = sortedCategories(state).filter(c => c.id !== id);
            const handle = ui.layer({
                kind: 'modal', size: 'sm', title: 'حذف دسته‌بندی', icon: 'warning',
                body: '<p class="layer-message"><b>' + U.faDigits(count) + ' محصول</b> در دسته‌بندی «' + U.esc(category.name) + '» هستند. برای حذف، آن‌ها به یک دسته‌بندی دیگر منتقل کنید.</p>' +
                    '<div class="mt-4">' + F.select({ name: 'moveTo', label: 'انتقال محصولات به', value: others[0].id, options: others.map(c => ({ value: c.id, label: c.emoji + ' ' + c.name })) }) + '</div>',
                footer: '<button type="button" class="btn btn-ghost" data-cancel>انصراف</button><button type="button" class="btn btn-danger" data-submit>انتقال و حذف دسته</button>',
            });
            handle.root.querySelector('[data-cancel]').addEventListener('click', () => handle.close('cancel'));
            handle.root.querySelector('[data-submit]').addEventListener('click', () => {
                const result = F.validate(handle.root, { moveTo: [F.required('دسته‌بندی مقصد را انتخاب کنید')] });
                if (!result.ok) return;
                MA.store.commit(s => {
                    s.products.forEach(p => { if (p.categoryId === id) p.categoryId = result.values.moveTo; });
                    s.categories = sortedCategories(s).filter(c => c.id !== id);
                    renumber(s, s.categories);
                });
                handle.close('ok');
                ui.toast('محصولات منتقل شدند و دسته‌بندی حذف شد', 'success');
            });
        }

        function saveCategory(values, id) {
            MA.store.commit(state => {
                if (id) {
                    const category = state.categories.find(c => c.id === id);
                    if (category) Object.assign(category, values);
                } else {
                    state.categories.push(Object.assign({ id: U.uid('cat'), sortOrder: state.categories.length + 1 }, values));
                }
            });
            ui.toast(id ? 'دسته‌بندی به‌روز شد' : 'دسته‌بندی ایجاد شد', 'success');
        }

        /* ---------- عملیات محصولات و افزودنی‌ها ---------- */

        function deleteProduct(id) {
            const product = MA.store.state.products.find(p => p.id === id);
            if (!product) return;
            ui.confirm({
                title: 'حذف محصول',
                message: '«' + product.name + '» از منو حذف می‌شود. سفارش‌های قبلی که این محصول را دارند دست‌نخورده می‌مانند. این عمل قابل بازگشت نیست.',
                confirmText: 'حذف محصول',
                danger: true,
            }).then(ok => {
                if (!ok) return;
                MA.store.commit(state => { state.products = state.products.filter(p => p.id !== id); });
                ui.toast('محصول حذف شد', 'success');
            });
        }

        function saveGroup(values, id) {
            MA.store.commit(state => {
                if (id) {
                    const group = state.addOnGroups.find(g => g.id === id);
                    if (group) Object.assign(group, values);
                } else {
                    state.addOnGroups.push(Object.assign({ id: U.uid('ag') }, values));
                }
            });
            ui.toast(id ? 'گروه افزودنی به‌روز شد' : 'گروه افزودنی ایجاد شد', 'success');
        }

        function deleteGroup(id) {
            const group = MA.store.state.addOnGroups.find(g => g.id === id);
            if (!group) return;
            const used = MA.store.state.products.filter(p => p.addOnGroupIds.indexOf(id) !== -1).length;
            ui.confirm({
                title: 'حذف گروه افزودنی',
                message: 'گروه «' + group.name + '» حذف می‌شود' + (used ? ' و از ' + U.faDigits(used) + ' محصول برداشته می‌شود' : '') + '.',
                confirmText: 'حذف گروه',
                danger: true,
            }).then(ok => {
                if (!ok) return;
                MA.store.commit(state => {
                    state.addOnGroups = state.addOnGroups.filter(g => g.id !== id);
                    state.products.forEach(p => { p.addOnGroupIds = p.addOnGroupIds.filter(gid => gid !== id); });
                });
                ui.toast('گروه افزودنی حذف شد', 'success');
            });
        }

        const actions = {
            'new-category': () => E.category({ onSave: values => saveCategory(values, '') }),
            'cat-edit': trigger => {
                const category = MA.store.state.categories.find(c => c.id === trigger.dataset.id);
                if (category) E.category({ category: category, onSave: values => saveCategory(values, category.id) });
            },
            'cat-delete': trigger => deleteCategory(trigger.dataset.id),
            'cat-up': trigger => shiftCategory(trigger.dataset.id, -1),
            'cat-down': trigger => shiftCategory(trigger.dataset.id, 1),
            'delete-product': trigger => deleteProduct(trigger.dataset.id),
            'clear-filters': () => { filters = { q: '', category: 'all', status: 'all' }; render(); },
            'new-addon': () => E.addonGroup({ onSave: values => saveGroup(values, '') }),
            'addon-edit': trigger => {
                const group = MA.store.state.addOnGroups.find(g => g.id === trigger.dataset.id);
                if (group) E.addonGroup({ group: group, onSave: values => saveGroup(values, group.id) });
            },
            'addon-delete': trigger => deleteGroup(trigger.dataset.id),
        };

        /** کلیدهای روشن/خاموش جدول و کارت‌ها (یک بار در mount وصل می‌شود) */
        function onToggle(event) {
            const input = event.target.closest('[data-toggle]');
            if (!input) return;
            const id = input.dataset.id;
            const checked = input.checked;
            const name = input.dataset.toggle;
            MA.store.commit(state => {
                if (name === 'category') {
                    const category = state.categories.find(c => c.id === id);
                    if (category) category.isActive = checked;
                } else {
                    const product = state.products.find(p => p.id === id);
                    if (!product) return;
                    if (name === 'active') product.isActive = checked;
                    else product.inStock = checked;
                }
            });
            const product = MA.store.state.products.find(p => p.id === id);
            if (name === 'active' && product) ui.toast(product.isActive ? '«' + product.name + '» برای فروش فعال شد' : '«' + product.name + '» از منو خارج شد', 'info', { duration: 2200 });
            else if (name === 'stock' && product) ui.toast(product.inStock ? '«' + product.name + '» موجود شد' : '«' + product.name + '» ناموجود شد', 'info', { duration: 2200 });
        }

        function mount(root) {
            tab = tabFromPath();
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            render();
            box.addEventListener('change', onToggle);
            return MA.store.subscribe(render);
        }

        return { id: 'menu', title: title, nav: 'menu', mount: mount, actions: actions };
    })();
})();
