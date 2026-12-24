/* ==========================================================================
   پنل مدیریت فروشگاه — ساعات کاری
   --------------------------------------------------------------------------
   به ازای هر شعبه: هفت روز هفته با امکان فعال/غیرفعال کردن روز و تعریف چند بازه‌ی
   کاری، اعمال بازه‌های یک روز روی همه‌ی روزها، و تعطیلی موقت با زمان بازگشایی و دلیل.
   تغییرات روی یک پیش‌نویس اعمال می‌شوند و با «ذخیره» ثبت می‌شوند.
   ========================================================================== */
(function () {
    'use strict';
    MA.pages = MA.pages || {};
    MA.pages.hours = (function () {
        const U = MA.U;
        const M = MA.metrics;
        const F = MA.form;
        const ui = MA.ui;
        const I = (name, cls) => MA.icons.icon(name, cls);

        const MAX_RANGES = 3;
        let box = null;
        let branchId = null;
        let draft = null;
        let dirty = false;

        /* ---------- پیش‌نویس ---------- */

        function branches() {
            return M.activeBranches(MA.store.state);
        }

        function pickBranch(params) {
            const list = branches();
            if (params && params.branch && list.some(b => b.id === params.branch)) return params.branch;
            if (branchId && list.some(b => b.id === branchId)) return branchId;
            const main = list.find(b => b.isMain) || list[0];
            return main ? main.id : null;
        }

        function loadDraft() {
            const state = MA.store.state;
            const saved = state.temporaryClosures[branchId];
            draft = {
                hours: JSON.parse(JSON.stringify(state.workingHours[branchId] || [])),
                closure: Object.assign({ closed: false, until: '', reason: '' }, saved || {}),
            };
            dirty = false;
        }

        function markDirty() {
            dirty = true;
            const bar = box.querySelector('[data-save-bar]');
            if (bar) bar.hidden = false;
        }

        /* ---------- اعتبارسنجی ---------- */

        function validate() {
            const errors = [];
            draft.hours.forEach(rule => {
                const day = rule.day;
                if (!rule.enabled) return;
                if (!rule.ranges.length) {
                    errors.push({ day: day, message: U.WEEK_DAYS[day] + ': حداقل یک بازه‌ی کاری لازم است' });
                    return;
                }
                let broken = false;
                rule.ranges.forEach(range => {
                    if (!range.open || !range.close) { errors.push({ day: day, message: U.WEEK_DAYS[day] + ': ساعت شروع و پایان را کامل وارد کنید' }); broken = true; }
                    else if (M.minutesOf(range.close) <= M.minutesOf(range.open)) { errors.push({ day: day, message: U.WEEK_DAYS[day] + ': ساعت پایان باید بعد از شروع باشد' }); broken = true; }
                });
                if (broken) return;
                const sorted = rule.ranges.map(range => ({ open: M.minutesOf(range.open), close: M.minutesOf(range.close) })).sort((a, b) => a.open - b.open);
                for (let i = 1; i < sorted.length; i++) {
                    if (sorted[i].open < sorted[i - 1].close) { errors.push({ day: day, message: U.WEEK_DAYS[day] + ': بازه‌های کاری نباید روی هم بیفتند' }); return; }
                }
            });
            if (draft.closure.closed && draft.closure.until) {
                const until = new Date(draft.closure.until).getTime();
                if (!Number.isFinite(until) || until <= Date.now()) errors.push({ closure: true, message: 'زمان بازگشایی باید در آینده باشد' });
            }
            return errors;
        }

        function showErrors(errors) {
            box.querySelectorAll('.row-error').forEach(node => node.classList.remove('row-error'));
            const until = box.querySelector('[name="closureUntil"]');
            if (until) F.clearError(until);
            errors.forEach(error => {
                if (error.closure) {
                    if (until) F.showError(until, error.message);
                    else ui.toast(error.message, 'error');
                } else box.querySelectorAll('[data-day-row="' + error.day + '"]').forEach(node => node.classList.add('row-error'));
            });
            if (errors.length) ui.toast(errors[0].message, 'error');
        }

        /* ---------- اجزای صفحه ---------- */

        function rangeHtml(day, index, range, total) {
            return '<div class="range-row">' +
                '<span class="range-inputs">' +
                '<input type="time" class="input input-time" data-range-day="' + day + '" data-range-index="' + index + '" data-range-field="open" value="' + U.esc(range.open) + '" aria-label="ساعت شروع بازه">' +
                '<span class="range-sep">تا</span>' +
                '<input type="time" class="input input-time" data-range-day="' + day + '" data-range-index="' + index + '" data-range-field="close" value="' + U.esc(range.close) + '" aria-label="ساعت پایان بازه">' +
                '</span>' +
                (total > 1 ? '<button type="button" class="btn btn-ghost btn-sm btn-icon" data-remove-range="' + day + '" data-index="' + index + '" aria-label="حذف این بازه" title="حذف این بازه">' + I('close') + '</button>' : '') +
                '</div>';
        }

        function dayRow(rule, now) {
            const day = rule.day;
            const isToday = U.persianDay(new Date(now)) === day;
            const ranges = rule.enabled
                ? rule.ranges.map((range, index) => rangeHtml(day, index, range, rule.ranges.length)).join('') +
                  (rule.ranges.length < MAX_RANGES ? '<button type="button" class="btn btn-ghost btn-sm mt-1" data-add-range="' + day + '">' + I('plus') + 'افزودن بازه</button>' : '')
                : '<span class="hours-closed">این روز تعطیل است</span>';
            const name = '<div class="flex items-center gap-2 flex-wrap"><span class="day-chip">' + U.WEEK_DAYS[day] + '</span>' + (isToday ? ui.badge('امروز', 'primary', 'no-dot') : '') + '</div>';
            const toggle = '<label class="switch"><input type="checkbox" data-day-enabled="' + day + '"' + (rule.enabled ? ' checked' : '') + ' aria-label="فعال بودن ' + U.WEEK_DAYS[day] + '">' +
                '<span class="switch-track"><span class="switch-thumb"></span></span></label>';
            const copy = '<button type="button" class="btn btn-ghost btn-sm" data-copy-day="' + day + '" title="بازه‌های این روز روی همه‌ی روزها اعمال شود">' + I('copy') + '<span class="hidden 2xl:inline">اعمال روی همه‌ی روزها</span></button>';
            return {
                attrs: 'data-day-row="' + day + '"',
                cells: [name, toggle, '<div class="flex flex-col items-start gap-1">' + ranges + '</div>', copy],
                card:
                    '<div class="dl-card static" data-day-row="' + day + '">' +
                    '<div class="dl-card-head">' + name + toggle + '</div>' +
                    '<div class="flex flex-col items-start gap-1 mb-2">' + ranges + '</div>' +
                    '<div class="dl-card-foot"><span class="text-xs faint">' + M.dayRangesText(rule) + '</span>' + copy + '</div></div>',
            };
        }

        function daysHtml(now) {
            return MA.list.table({
                columns: [{ label: 'روز' }, { label: 'فعال' }, { label: 'بازه‌های کاری' }, { label: '', className: 'col-lg' }],
                rows: draft.hours.map(rule => dayRow(rule, now)),
                className: 'hours-row',
            });
        }

        function branchSwitch() {
            return '<div class="seg seg-primary mb-4 max-w-full" role="group" aria-label="انتخاب شعبه">' + branches().map(branch =>
                '<button type="button" data-action="branch" data-id="' + U.esc(branch.id) + '" aria-pressed="' + (branch.id === branchId) + '">' + U.esc(branch.name) + '</button>'
            ).join('') + '</div>';
        }

        function statusHtml(branch) {
            const status = M.branchStatus(MA.store.state, branch, Date.now());
            const pulse = status.open ? 'on' : (status.code === 'temporary' ? 'warn' : 'off');
            return '<div class="status-banner mb-4"><span class="status-pulse ' + pulse + '" aria-hidden="true"></span>' +
                '<div class="min-w-0 flex-1"><div class="font-bold">' + U.esc(status.label) + '</div>' +
                '<div class="text-xs faint leading-6">' + U.esc(status.detail) + (status.reason ? ' — ' + U.esc(status.reason) : '') + '</div></div>' +
                ui.badge(status.open ? 'فعال' : 'بسته', status.open ? 'success' : (status.code === 'temporary' ? 'warning' : 'neutral'), 'no-dot shrink-0') +
                '</div>';
        }

        function closureHtml() {
            const closure = draft.closure;
            return '<section class="card mt-4"><div class="card-h"><div class="min-w-0"><h2 class="card-title">' + I('warning') + 'تعطیلی موقت شعبه</h2>' +
                '<span class="card-sub block">در این مدت شعبه برای مشتری بسته نمایش داده می‌شود</span></div>' +
                '<label class="switch"><input type="checkbox" data-closure="closed"' + (closure.closed ? ' checked' : '') + ' aria-label="تعطیلی موقت"><span class="switch-track"><span class="switch-thumb"></span></span></label></div>' +
                (closure.closed
                    ? '<div class="card-b form-grid">' +
                      '<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">' +
                      F.field({ name: 'closureUntil', type: 'datetime-local', label: 'زمان بازگشایی (اختیاری)', value: closure.until }) +
                      '<div class="field"><span class="field-label">انتخاب سریع</span><div class="choices">' +
                      '<button type="button" class="chip" data-until="tomorrow">تا فردا صبح</button>' +
                      '<button type="button" class="chip" data-until="24h">تا ۲۴ ساعت دیگر</button>' +
                      '<button type="button" class="chip" data-until="none">تا اطلاع بعدی</button></div></div>' +
                      '</div>' +
                      F.textarea({ name: 'closureReason', label: 'دلیل تعطیلی (اختیاری)', value: closure.reason, rows: 2, maxlength: 120, placeholder: 'مثلاً تعطیلی به مناسبت جشن و بازسازی سالن' }) +
                      '</div>'
                    : '') +
                '</section>';
        }

        /* ---------- رندر ---------- */

        function render() {
            if (!box || !branchId) {
                if (box) box.innerHTML = ui.pageHead({ title: 'ساعات کاری', desc: '' }) + '<div class="card">' + ui.empty({ icon: 'hours', title: 'شعبه‌ای وجود ندارد', text: 'برای تنظیم ساعات کاری اول یک شعبه بسازید.', action: '<a class="btn btn-primary mt-2" href="#/branches">مدیریت شعب</a>' }) + '</div>';
                return;
            }
            const state = MA.store.state;
            const branch = state.branches.find(b => b.id === branchId);
            if (!draft) loadDraft();
            box.innerHTML = ui.pageHead({
                title: 'ساعات کاری',
                desc: 'ساعات کاری هر روز هفته را برای شعبه تنظیم کنید. هر روز می‌تواند چند بازه‌ی کاری داشته باشد.',
            }) +
                branchSwitch() +
                statusHtml(branch) +
                '<section class="card"><div class="card-h"><h2 class="card-title">' + I('calendar') + 'ساعات کاری هفته</h2><span class="card-sub">شنبه تا جمعه</span></div>' +
                '<div class="card-b flush" data-days>' + daysHtml(Date.now()) + '</div></section>' +
                '<div data-closure>' + closureHtml() + '</div>' +
                '<div class="sticky-save" data-save-bar' + (dirty ? '' : ' hidden') + '>' +
                '<button type="button" class="btn btn-ghost" data-discard>واگذاری تغییرات</button>' +
                '<button type="button" class="btn btn-primary" data-save>' + I('check') + '<span>ذخیره‌ی ساعات کاری</span></button>' +
                '</div>';
        }

        function repaintDays() {
            box.querySelector('[data-days]').innerHTML = daysHtml(Date.now());
        }

        /* ---------- ذخیره ---------- */

        function save() {
            const errors = validate();
            showErrors(errors);
            if (errors.length) return;
            MA.store.commit(state => {
                state.workingHours[branchId] = JSON.parse(JSON.stringify(draft.hours));
                if (draft.closure.closed) state.temporaryClosures[branchId] = { closed: true, until: draft.closure.until, reason: String(draft.closure.reason || '').trim() };
                else delete state.temporaryClosures[branchId];
            });
            const branch = MA.store.state.branches.find(b => b.id === branchId);
            const status = M.branchStatus(MA.store.state, branch, Date.now());
            loadDraft();
            render();
            ui.toast('ساعات کاری ذخیره شد — ' + branch.name + ' اکنون ' + status.label, 'success');
        }

        /* ---------- رویدادها ---------- */

        function ruleOf(day) {
            return draft.hours.find(rule => rule.day === Number(day));
        }

        /** اولین بازه‌ی پیش‌فرض که با بازه‌های موجود آن روز هم‌پوشانی ندارد */
        function nextRange(rule) {
            const taken = rule.ranges.filter(r => r.open && r.close).map(r => ({ open: M.minutesOf(r.open), close: M.minutesOf(r.close) }));
            const candidates = [['17:00', '21:00'], ['08:00', '11:00'], ['14:00', '17:00'], ['21:00', '23:30'], ['11:00', '14:00']];
            const free = candidates.find(pair => {
                const open = M.minutesOf(pair[0]);
                const close = M.minutesOf(pair[1]);
                return !taken.some(t => open < t.close && close > t.open);
            });
            return { open: free ? free[0] : '17:00', close: free ? free[1] : '21:00' };
        }

        function onChange(event) {
            const target = event.target;
            if (target.matches('[data-day-enabled]')) {
                const rule = ruleOf(target.dataset.dayEnabled);
                rule.enabled = target.checked;
                if (rule.enabled && !rule.ranges.length) rule.ranges.push({ open: '11:00', close: '23:00' });
                markDirty();
                repaintDays();
            } else if (target.matches('[data-range-field]')) {
                const rule = ruleOf(target.dataset.rangeDay);
                const range = rule.ranges[Number(target.dataset.rangeIndex)];
                if (range) range[target.dataset.rangeField] = target.value;
                markDirty();
            } else if (target.matches('[data-closure="closed"]')) {
                draft.closure.closed = target.checked;
                markDirty();
                box.querySelector('[data-closure]').innerHTML = closureHtml();
                if (target.checked) box.querySelector('[name="closureUntil"]').focus();
            } else if (target.name === 'closureUntil') {
                draft.closure.until = target.value;
                markDirty();
            } else if (target.name === 'closureReason') {
                draft.closure.reason = target.value;
                markDirty();
            }
        }

        function onClick(event) {
            const add = event.target.closest('[data-add-range]');
            if (add) {
                const rule = ruleOf(add.dataset.addRange);
                if (rule.ranges.length >= MAX_RANGES) return;
                rule.ranges.push(nextRange(rule));
                markDirty();
                repaintDays();
                return;
            }
            const remove = event.target.closest('[data-remove-range]');
            if (remove) {
                const rule = ruleOf(remove.dataset.removeRange);
                rule.ranges.splice(Number(remove.dataset.index), 1);
                markDirty();
                repaintDays();
                return;
            }
            const copy = event.target.closest('[data-copy-day]');
            if (copy) {
                const source = ruleOf(copy.dataset.copyDay);
                draft.hours.forEach(rule => { rule.ranges = JSON.parse(JSON.stringify(source.ranges)); });
                markDirty();
                repaintDays();
                ui.toast('بازه‌های ' + U.WEEK_DAYS[source.day] + ' روی همه‌ی روزها اعمال شد', 'info', { duration: 2200 });
                return;
            }
            const until = event.target.closest('[data-until]');
            if (until) {
                const input = box.querySelector('[name="closureUntil"]');
                const date = new Date();
                if (until.dataset.until === '24h') date.setTime(date.getTime() + 24 * 3600000);
                else if (until.dataset.until === 'tomorrow') { date.setDate(date.getDate() + 1); date.setHours(11, 0, 0, 0); }
                draft.closure.until = until.dataset.until === 'none' ? '' : toLocalValue(date);
                input.value = draft.closure.until;
                F.clearError(input);
                markDirty();
            }
        }

        /** تبدیل تاریخ به قالب datetime-local (YYYY-MM-DDTHH:mm) با ساعت محلی */
        function toLocalValue(date) {
            const pad = n => String(n).padStart(2, '0');
            return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
        }

        function bind() {
            box.addEventListener('change', onChange);
            box.addEventListener('input', onChange);
            box.addEventListener('click', onClick);
            box.addEventListener('click', event => {
                if (event.target.closest('[data-save]')) save();
                else if (event.target.closest('[data-discard]')) { loadDraft(); render(); ui.toast('تغییرات واگذارته شد', 'info', { duration: 1800 }); }
            });
        }

        const actions = {
            branch: trigger => {
                if (trigger.dataset.id === branchId) return;
                if (dirty) {
                    ui.confirm({ title: 'تغییرات ذخیره نشده', message: 'تغییرات ساعات کاری این شعبه ذخیره نشده است. بدون ذخیره به شعبه‌ی دیگر برویم؟', confirmText: 'رفتن بدون ذخیره', cancelText: 'ماندن', danger: true })
                        .then(ok => { if (ok) { branchId = trigger.dataset.id; draft = null; render(); } });
                    return;
                }
                branchId = trigger.dataset.id;
                draft = null;
                render();
            },
        };

        function mount(root, params) {
            branchId = pickBranch(params);
            draft = null;
            dirty = false;
            root.innerHTML = '<div class="page"></div>';
            box = root.firstElementChild;
            render();
            bind();
            return MA.store.subscribe(() => { if (!dirty) { draft = null; render(); } });
        }

        return { id: 'hours', title: 'ساعات کاری', nav: 'hours', mount: mount, actions: actions };
    })();
})();
