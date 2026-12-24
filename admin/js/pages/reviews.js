/* ==========================================================================
   پنل مدیریت فروشگاه — نظرات مشتریان
   --------------------------------------------------------------------------
   میانگین امتیاز و توزیع ستاره‌ها، فیلتر امتیاز/شعبه/بدون پاسخ، جست‌وجو،
   پاسخ عمومی به هر نظر (حداکثر ۵۰۰ کاراکتر) با امکان ویرایش و حذف پاسخ.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.reviews = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const F = MA.form;
        const ui = MA.ui;
        const I = (name, cls) => MA.icons.icon(name, cls);

        const MAX = MA.config.replyMaxLength;
        let box = null;
        let filters = { rating: 'all', branchId: 'all', q: '', unanswered: false };
        let editing = null;
        let drafts = {};

        function summaryHtml(summary) {
            return '<aside class="flex flex-col gap-4">' +
                '<section class="card"><div class="card-b">' +
                '<div class="flex items-end justify-between gap-3">' +
                '<div><div class="rating-big">' + U.faDigits(summary.avg) + '</div>' + ui.stars(Math.round(summary.avg)) +
                '<div class="text-xs faint mt-1">از ' + U.faDigits(MA.config.reviewScale) + '</div></div>' +
                '<div class="text-end"><div class="text-2xl font-extrabold tnum leading-none">' + U.faDigits(summary.count) + '</div><div class="text-xs faint mt-1">نظر ثبت‌شده</div></div>' +
                '</div>' +
                '<div class="dist mt-4">' + summary.dist.map(row =>
                    '<div class="dist-row"><span class="flex items-center gap-1"><span>' + U.faDigits(row.stars) + '</span>' + I('star') + '</span>' +
                    '<div class="dist-track"><div class="dist-fill" style="width:' + row.pct.toFixed(1) + '%"></div></div>' +
                    '<b class="tnum text-end">' + U.faDigits(row.count) + '</b></div>'
                ).join('') + '</div>' +
                '<hr class="divider">' +
                '<div class="flex justify-between text-sm"><span class="muted">پاسخ‌داده‌شده</span><b class="tnum">' + U.faDigits(summary.answered) + ' از ' + U.faDigits(summary.count) + '</b></div>' +
                '</div></section>' +
                '<div class="alert alert-info">' + I('info') + '<div>پاسخ شما به‌صورت عمومی زیر نظر مشتری نمایش داده می‌شود. حداکثر ' + U.faDigits(MAX) + ' کاراکتر.</div></div>' +
                '</aside>';
        }

        function ratingTabs(state) {
            const summary = M.ratingSummary(state.reviews);
            const tabs = [{ key: 'all', label: 'همه', count: summary.count }].concat(summary.dist.map(row => ({ key: String(row.stars), label: U.faDigits(row.stars) + ' ستاره', count: row.count })));
            return '<div class="tabs" role="group" aria-label="فیلتر امتیاز">' + tabs.map(tab =>
                '<button type="button" class="tab" data-action="rating" data-rating="' + tab.key + '" aria-pressed="' + (filters.rating === tab.key) + '">' + tab.label +
                ' <span class="tab-count">' + U.faDigits(tab.count) + '</span></button>'
            ).join('') + '</div>';
        }

        function filtersHtml() {
            const state = MA.store.state;
            return '<div class="toolbar-row">' +
                '<div class="search grow">' + I('search') + '<input type="search" id="review-q" class="input" placeholder="جست‌وجو در متن نظر یا نام مشتری…" aria-label="جست‌وجوی نظرات" autocomplete="off"></div>' +
                F.select({ name: 'branchId', value: filters.branchId, className: 'w-auto', ariaLabel: 'فیلتر شعبه', options: [{ value: 'all', label: 'همه‌ی شعب' }].concat(state.branches.map(b => ({ value: b.id, label: b.name }))) }) +
                '<label class="check whitespace-nowrap"><input type="checkbox" id="review-unanswered"' + (filters.unanswered ? ' checked' : '') + '>فقط بدون پاسخ</label>' +
                '</div>';
        }

        function replyBlock(review) {
            if (editing === review.id) {
                const text = drafts[review.id] !== undefined ? drafts[review.id] : (review.reply ? review.reply.text : '');
                return '<div class="mt-2" data-reply-form="' + U.esc(review.id) + '">' +
                    '<label class="field-label" for="reply-' + U.esc(review.id) + '">پاسخ عمومی فروشگاه</label>' +
                    '<textarea id="reply-' + U.esc(review.id) + '" class="textarea mt-2" data-reply-text="' + U.esc(review.id) + '" rows="3" maxlength="' + MAX + '" placeholder="از نظر مشتری تشکر کنید و توضیح دهید…">' + U.esc(text) + '</textarea>' +
                    '<div class="flex items-center justify-between gap-2 mt-2 flex-wrap">' +
                    '<span class="char-count"><span data-reply-count>' + U.faDigits(text.length) + '</span> / ' + U.faDigits(MAX) + '</span>' +
                    '<div class="flex gap-2">' +
                    '<button type="button" class="btn btn-ghost btn-sm" data-action="reply-cancel" data-id="' + U.esc(review.id) + '">انصراف</button>' +
                    '<button type="button" class="btn btn-primary btn-sm" data-action="reply-save" data-id="' + U.esc(review.id) + '">' + I('check') + 'ثبت پاسخ</button>' +
                    '</div></div></div>';
            }
            if (review.reply && review.reply.text) {
                return '<div class="reply-box mt-2"><div class="reply-label">' + I('check') + 'پاسخ فروشگاه<span class="faint font-normal"> — ' + U.fmtDateYear(review.reply.updatedAt) + '</span></div>' +
                    '<div class="reply-text">' + U.esc(review.reply.text) + '</div>' +
                    '<div class="flex gap-1 mt-2 justify-end">' +
                    '<button type="button" class="btn btn-ghost btn-sm" data-action="reply-edit" data-id="' + U.esc(review.id) + '">' + I('edit') + 'ویرایش پاسخ</button>' +
                    '<button type="button" class="btn btn-danger-ghost btn-sm btn-icon" data-action="reply-delete" data-id="' + U.esc(review.id) + '" aria-label="حذف پاسخ" title="حذف پاسخ">' + I('trash') + '</button>' +
                    '</div></div>';
            }
            return '<div class="mt-2"><button type="button" class="btn btn-secondary btn-sm" data-action="reply-edit" data-id="' + U.esc(review.id) + '">' + I('plus') + 'افزودن پاسخ عمومی</button></div>';
        }

        function reviewHtml(review) {
            const state = MA.store.state;
            const branch = state.branches.find(b => b.id === review.branchId);
            const order = review.orderId ? M.findOrder(state, review.orderId) : null;
            return '<article class="card mb-3"><div class="card-b review">' +
                '<div class="review-head">' + ui.avatar(review.customerName) +
                '<div class="min-w-0"><div class="font-bold text-sm">' + U.esc(review.customerName) + '</div><div class="text-xs faint">' + U.fmtDateYear(review.createdAt) + '</div></div>' +
                '<div class="ms-auto">' + ui.stars(review.rating) + '<div class="text-xs faint text-end mt-0.5">' + U.faDigits(review.rating) + ' از ۵</div></div>' +
                '</div>' +
                '<div class="flex flex-wrap items-center gap-2">' +
                (branch ? '<span class="chip">' + I('branches') + U.esc(branch.name) + '</span>' : '') +
                (order ? '<a class="card-link" href="#/orders/' + U.esc(order.id) + '">سفارش <bdi>#' + U.faDigits(order.code) + '</bdi>' + I('chevron-left') + '</a>' : '') +
                '</div>' +
                '<p class="review-text">' + U.esc(review.text) + '</p>' +
                replyBlock(review) +
                '</div></article>';
        }

        function renderResults() {
            const state = MA.store.state;
            const list = M.filterReviews(state, filters);
            const results = box.querySelector('[data-results]');
            box.querySelector('[data-rating-tabs]').innerHTML = ratingTabs(state);
            if (!state.reviews.length) {
                results.innerHTML = '<div class="card">' + ui.empty({ icon: 'reviews', title: 'هنوز نظری ثبت نشده', text: 'نظر مشتریان بعد از تحویل سفارش در این بخش نمایش داده می‌شود.' }) + '</div>';
                return;
            }
            if (!list.length) {
                results.innerHTML = '<div class="card">' + ui.empty({
                    icon: 'search', title: 'نظری با این فیلترها پیدا نشد', text: 'فیلتر امتیاز، شعبه یا عبارت جست‌وجو را تغییر دهید.',
                    action: '<button type="button" class="btn btn-secondary mt-2" data-action="clear-filters">نمایش همه‌ی نظرات</button>',
                }) + '</div>';
                return;
            }
            const unanswered = list.filter(r => !r.reply || !r.reply.text).length;
            results.innerHTML =
                '<p class="text-sm muted mb-3">' + U.faDigits(list.length) + ' نظر' + (unanswered !== list.length ? ' — ' + U.faDigits(unanswered) + ' مورد بدون پاسخ' : '') + '</p>' +
                list.map(reviewHtml).join('');
        }

        /** فوکوس روی ویرایشگر پاسخ باز‌شده و انتقال مکان‌نما به انتهای متن */
        function focusEditor() {
            const area = box.querySelector('[data-reply-text]');
            if (!area) return;
            area.focus();
            area.setSelectionRange(area.value.length, area.value.length);
        }

        function render() {
            if (!box) return;
            const state = MA.store.state;
            const summary = M.ratingSummary(state.reviews);
            box.innerHTML = ui.pageHead({
                title: 'نظرات مشتریان',
                desc: 'نظر مشتریان را بخوانید و به‌صورت عمومی پاسخ دهید. امتیاز و توزیع ستاره‌ها از همین نظرات محاسبه می‌شود.',
            }) +
                '<div class="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">' +
                summaryHtml(summary) +
                '<section class="lg:col-span-2 min-w-0">' +
                '<div class="toolbar card p-3 md:p-4 mb-4">' +
                '<div data-rating-tabs class="mb-3">' + ratingTabs(state) + '</div>' + filtersHtml() +
                '</div>' +
                '<div data-results></div>' +
                '</section></div>';
            const search = box.querySelector('#review-q');
            search.value = filters.q;
            search.addEventListener('input', U.debounce(() => { filters.q = search.value.trim(); renderResults(); }, 220));
            box.querySelector('select[name="branchId"]').addEventListener('change', event => { filters.branchId = event.target.value; renderResults(); });
            box.querySelector('#review-unanswered').addEventListener('change', event => { filters.unanswered = event.target.checked; renderResults(); });
            box.addEventListener('input', event => {
                const area = event.target.closest('[data-reply-text]');
                if (!area) return;
                drafts[area.dataset.replyText] = area.value;
                const count = box.querySelector('[data-reply-count]');
                if (count) count.textContent = U.faDigits(area.value.length);
            });
            renderResults();
            focusEditor();
        }

        /* ---------- پاسخ‌ها ---------- */

        function saveReply(id) {
            const area = box.querySelector('[data-reply-text="' + id + '"]');
            if (!area) return;
            const text = String(area.value || '').trim();
            if (!text) {
                F.showError(area, 'متن پاسخ را بنویسید');
                area.focus();
                return;
            }
            if (text.length < 3) {
                F.showError(area, 'پاسخ را کامل‌تر بنویسید');
                area.focus();
                return;
            }
            if (text.length > MAX) {
                F.showError(area, 'پاسخ حداکثر ' + U.faDigits(MAX) + ' کاراکتر است (' + U.faDigits(text.length - MAX) + ' کاراکتر بیشتر است)');
                area.focus();
                return;
            }
            MA.store.commit(state => {
                const review = state.reviews.find(r => r.id === id);
                if (review) review.reply = { text: text, updatedAt: Date.now() };
            });
            editing = null;
            delete drafts[id];
            renderResults();
            ui.toast('پاسخ عمومی ثبت شد', 'success');
        }

        function deleteReply(id) {
            ui.confirm({ title: 'حذف پاسخ', message: 'پاسخ فروشگاه زیر این نظر حذف می‌شود.', confirmText: 'حذف پاسخ', danger: true }).then(ok => {
                if (!ok) return;
                MA.store.commit(state => { const review = state.reviews.find(r => r.id === id); if (review) review.reply = null; });
                if (editing === id) editing = null;
                renderResults();
                ui.toast('پاسخ حذف شد', 'success');
            });
        }

        const actions = {
            rating: trigger => { filters.rating = trigger.dataset.rating; renderResults(); },
            'clear-filters': () => {
                filters = { rating: 'all', branchId: 'all', q: '', unanswered: false };
                editing = null;
                render();
            },
            'reply-edit': trigger => { editing = trigger.dataset.id; renderResults(); focusEditor(); },
            'reply-cancel': trigger => { editing = null; delete drafts[trigger.dataset.id]; renderResults(); },
            'reply-save': trigger => saveReply(trigger.dataset.id),
            'reply-delete': trigger => deleteReply(trigger.dataset.id),
        };

        function mount(root, params) {
            filters = { rating: 'all', branchId: 'all', q: '', unanswered: Boolean(params && params.unanswered) };
            editing = null;
            drafts = {};
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            render();
            return MA.store.subscribe(() => { if (!editing) render(); });
        }

        return { id: 'reviews', title: 'نظرات مشتریان', nav: 'reviews', mount: mount, actions: actions };
    })();
})();
