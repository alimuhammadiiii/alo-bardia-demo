/* ==========================================================================
   پنل مدیریت فروشگاه — فرم‌ها و اعتبارسنجی
   --------------------------------------------------------------------------
   سازنده‌ی فیلدهای یکدست (رشته HTML) و اعتبارسنجی با پیام خطای زیر هر فیلد.
   همه‌ی فیلدها با name شناسایی می‌شوند؛ مقادیر با MA.form.values خوانده می‌شوند.
   ========================================================================== */
(function () {
    'use strict';
    MA.form = (function () {
        const U = MA.U;

        /* ---------- ساخت ویژگی‌ها ---------- */

        function attrs(o, isTextarea) {
            const list = ['id="' + o.id + '"', 'name="' + o.name + '"'];
            if (!isTextarea) list.push('type="' + (o.type || 'text') + '"');
            if (o.placeholder) list.push('placeholder="' + U.esc(o.placeholder) + '"');
            if (o.required) list.push('aria-required="true"');
            if (o.maxlength) list.push('maxlength="' + o.maxlength + '"');
            if (o.dir) list.push('dir="' + o.dir + '"');
            if (o.inputmode) list.push('inputmode="' + o.inputmode + '"');
            if (o.autocomplete) list.push('autocomplete="' + o.autocomplete + '"');
            if (o.min !== undefined && o.min !== null) list.push('min="' + o.min + '"');
            if (o.max !== undefined && o.max !== null) list.push('max="' + o.max + '"');
            if (o.step !== undefined && o.step !== null) list.push('step="' + o.step + '"');
            if (o.disabled) list.push('disabled');
            if (o.autofocus) list.push('autofocus');
            if (o.ariaLabel) list.push('aria-label="' + U.esc(o.ariaLabel) + '"');
            return list.join(' ');
        }

        function wrap(o, control) {
            return '<div class="field">' +
                (o.label ? '<label class="field-label" for="' + o.id + '">' + o.label + (o.required ? ' <span class="req" aria-hidden="true">*</span>' : '') + '</label>' : '') +
                control +
                (o.hint ? '<p class="field-hint">' + o.hint + '</p>' : '') +
                '<p class="field-error" id="' + o.id + '-error" hidden></p>' +
                '</div>';
        }

        /* ---------- سازنده‌ی فیلدها ---------- */

        /** input متن/عدد/رمز/زمان */
        function field(o) {
            o.id = o.id || 'f-' + o.name;
            const cls = (o.type === 'time' ? 'input input-time ' : 'input ') + (o.className || '');
            const control = '<input class="' + cls + '" ' + attrs(o) + ' value="' + U.esc(o.value === undefined || o.value === null ? '' : o.value) + '">';
            return wrap(o, control);
        }

        /** textarea */
        function textarea(o) {
            o.id = o.id || 'f-' + o.name;
            const control = '<textarea class="textarea ' + (o.className || '') + '" ' + attrs(o, true) + ' rows="' + (o.rows || 3) + '">' + U.esc(o.value || '') + '</textarea>';
            return wrap(o, control);
        }

        /** select؛ options: [{ value, label }] */
        function select(o) {
            o.id = o.id || 'f-' + o.name;
            const current = o.value === undefined || o.value === null ? '' : String(o.value);
            const options = (o.options || []).map(option => {
                const value = option.value === undefined || option.value === null ? '' : String(option.value);
                return '<option value="' + U.esc(value) + '"' + (value === current ? ' selected' : '') + '>' + U.esc(option.label) + '</option>';
            }).join('');
            const placeholder = o.placeholder ? '<option value="">' + U.esc(o.placeholder) + '</option>' : '';
            return wrap(o, '<select class="select ' + (o.className || '') + '" ' + attrs(o) + '>' + placeholder + options + '</select>');
        }

        /** کلید روشن/خاموش با برچسب */
        function switchField(o) {
            o.id = o.id || 'f-' + o.name;
            return '<div class="field"><label class="switch" for="' + o.id + '">' +
                '<input type="checkbox" id="' + o.id + '" name="' + o.name + '"' + (o.checked ? ' checked' : '') + (o.disabled ? ' disabled' : '') + '>' +
                '<span class="switch-track"><span class="switch-thumb"></span></span>' +
                '<span class="switch-label">' + o.label + '</span></label>' +
                (o.desc ? '<p class="field-hint">' + o.desc + '</p>' : '') +
                '</div>';
        }

        /** ردیف تنظیمات: عنوان و توضیح در یک سمت، کلید در سمت دیگر */
        function switchRow(o) {
            o.id = o.id || 'f-' + o.name;
            return '<div class="switch-row"><div class="min-w-0">' +
                '<label class="switch-label" for="' + o.id + '">' + o.label + '</label>' +
                (o.desc ? '<p class="field-hint">' + o.desc + '</p>' : '') +
                '</div><label class="switch"><input type="checkbox" id="' + o.id + '" name="' + o.name + '"' + (o.checked ? ' checked' : '') + (o.disabled ? ' disabled' : '') + '>' +
                '<span class="switch-track"><span class="switch-thumb"></span></span></label></div>';
        }

        /** گزینه‌های انتخابی (تک‌انتخابی یا چندانتخابی) به شکل چیپ */
        function choices(o) {
            o.id = o.id || 'f-' + o.name;
            const type = o.multiple ? 'checkbox' : 'radio';
            const selected = Array.isArray(o.selected) ? o.selected.map(String) : [o.selected === undefined || o.selected === null ? '' : String(o.selected)];
            const items = (o.options || []).map(option => {
                const value = String(option.value);
                return '<label class="choice"><input type="' + type + '" name="' + o.name + '" value="' + U.esc(value) + '"' + (selected.indexOf(value) !== -1 ? ' checked' : '') + '>' +
                    '<span>' + (option.emoji ? option.emoji + ' ' : '') + U.esc(option.label) + '</span></label>';
            }).join('');
            return wrap(o, '<div class="choices" role="group" aria-labelledby="' + o.id + '-label">' + items + '</div>').replace('class="field-label"', 'class="field-label" id="' + o.id + '-label"');
        }

        /* ---------- خواندن مقادیر و اعتبارسنجی ---------- */

        /**
         * مقدار یک نام فیلد: رشته برای input/textarea/select/radio، boolean برای یک checkbox،
         * آرایه برای چند checkbox هم‌نام
         */
        function readValue(root, name) {
            const fields = Array.from(root.querySelectorAll('[name="' + name + '"]'));
            if (!fields.length) return undefined;
            if (fields[0].type === 'checkbox') {
                return fields.length === 1 ? fields[0].checked : fields.filter(f => f.checked).map(f => f.value);
            }
            if (fields[0].type === 'radio') {
                const checked = fields.find(f => f.checked);
                return checked ? checked.value : '';
            }
            return fields[0].value;
        }

        /** همه‌ی مقادیر فرم به صورت شیء */
        function values(root) {
            const out = {};
            Array.from(root.querySelectorAll('[name]')).forEach(input => {
                if (!(input.name in out)) out[input.name] = readValue(root, input.name);
            });
            return out;
        }

        function errorNode(field) {
            const container = field.closest('.field');
            return container ? container.querySelector('.field-error') : null;
        }

        function showError(field, message) {
            field.setAttribute('aria-invalid', 'true');
            if (field.id) field.setAttribute('aria-errormessage', field.id + '-error');
            const node = errorNode(field);
            if (node) {
                node.textContent = message;
                node.hidden = false;
            }
        }

        function clearError(field) {
            field.removeAttribute('aria-invalid');
            field.removeAttribute('aria-errormessage');
            const node = errorNode(field);
            if (node) {
                node.textContent = '';
                node.hidden = true;
            }
        }

        /**
         * اعتبارسنجی فرم.
         * rules: { fieldName: [rule, ...] } — هر rule: value => پیام خطا یا رشته‌ی خالی
         * خروجی: { ok, values, first } — values شامل همه‌ی فیلدهای نام‌دار فرم است، نه فقط فیلدهای دارای قانون
         */
        function validate(root, rules) {
            const result = { ok: true, values: values(root), first: null };
            Object.keys(rules).forEach(name => {
                const fields = Array.from(root.querySelectorAll('[name="' + name + '"]'));
                const value = result.values[name];
                fields.forEach(clearError);
                const list = rules[name] || [];
                for (let i = 0; i < list.length; i++) {
                    const message = list[i](value, root);
                    if (message) {
                        if (fields.length) {
                            showError(fields[0], message);
                            if (!result.first) result.first = fields[0];
                        }
                        result.ok = false;
                        break;
                    }
                }
            });
            if (result.first) {
                result.first.focus({ preventScroll: false });
                result.first.scrollIntoView({ block: 'center', behavior: U.prefersReducedMotion() ? 'auto' : 'smooth' });
            }
            return result;
        }

        /* ---------- قوانین آماده ---------- */

        function isEmpty(value) {
            if (Array.isArray(value)) return !value.length;
            return !String(value === undefined || value === null ? '' : value).trim();
        }

        return {
            field: field, textarea: textarea, select: select, switchField: switchField, switchRow: switchRow, choices: choices,
            readValue: readValue, values: values, validate: validate, clearError: clearError, showError: showError,

            required: function (message) { return function (value) { return isEmpty(value) ? message : ''; }; },
            number: function (message) { return function (value) { return U.num(value) === null ? message : ''; }; },
            integer: function (message) { return function (value) { const n = U.num(value); return n === null || !Number.isInteger(n) ? message : ''; }; },
            min: function (limit, message) { return function (value) { const n = U.num(value); return n === null || n < limit ? message : ''; }; },
            max: function (limit, message) { return function (value) { const n = U.num(value); return n === null || n > limit ? message : ''; }; },
            phone: function (message) { return function (value) { return isEmpty(value) || U.isValidPhone(U.normPhone(value)) ? '' : message; }; },
            phoneRequired: function (message) { return function (value) { return !U.isValidPhone(U.normPhone(value)) ? message : ''; }; },
            maxLen: function (limit, message) { return function (value) { return String(value || '').length > limit ? message : ''; }; },
            time: function (message) { return function (value) { return /^\d{2}:\d{2}$/.test(value) ? '' : message; }; },
            url: function (message) { return function (value) { if (isEmpty(value)) return ''; return /^(https?:\/\/)?[\w.-]+\.[a-z]{2,}([/?#].*)?$/i.test(String(value).trim()) ? '' : message; }; },
            email: function (message) { return function (value) { if (isEmpty(value)) return ''; return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(value).trim()) ? '' : message; }; },
            /** قانون سفارشی */
            custom: function (fn) { return fn; },
        };
    })();
})();
