/* ==========================================================================
   پنل مدیریت فروشگاه — لیست واکنش‌گرا و صفحه‌بندی
   --------------------------------------------------------------------------
   یک منبع داده، دو نمایش: جدول در تبلت/دسکتاپ و کارت در موبایل.
   ========================================================================== */
(function () {
    'use strict';
    MA.list = (function () {
        const U = MA.U;
        const I = (name, cls) => MA.icons.icon(name, cls);

        /**
         * ساخت لیست.
         * columns: [{ label, className }] — className روی th و td هر ستون اعمال می‌شود
         * rows: [{ cells: [html, ...], attrs: 'data-action="open" data-id="…"', card: html }]
         */
        function table(opts) {
            const columns = opts.columns || [];
            const head = columns.map(column => '<th scope="col" class="' + (column.className || '') + '">' + column.label + '</th>').join('');
            const rows = opts.rows.map(row =>
                '<tr ' + (row.attrs || '') + '>' +
                row.cells.map((cell, index) => '<td class="' + ((columns[index] || {}).className || '') + '">' + cell + '</td>').join('') +
                '</tr>'
            ).join('');
            const cards = opts.rows.map(row => row.card).join('');
            const list = opts.rows.length
                ? '<div class="dl-desktop card"><div class="table-wrap' + (opts.scrollY ? ' scroll-y' : '') + '">' +
                  '<table class="table ' + (opts.className || '') + '"><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody>' + (opts.foot || '') + '</table></div>' +
                  (opts.below || '') + '</div>' +
                  '<div class="dl-cards">' + cards + '</div>'
                : (opts.empty || '');
            return '<div class="dl">' + list + '</div>';
        }

        function pageList(page, pages) {
            const wanted = [1, pages, page - 1, page, page + 1].filter(n => n >= 1 && n <= pages);
            const sorted = wanted.filter((n, index) => wanted.indexOf(n) === index).sort((a, b) => a - b);
            const out = [];
            let previous = 0;
            sorted.forEach(n => {
                if (n - previous > 1) out.push('…');
                out.push(n);
                previous = n;
            });
            return out;
        }

        /** نوار صفحه‌بندی؛ در راست‌به‌چپ «قبلی» به راست و «بعدی» به چپ اشاره می‌کند */
        function pager(opts) {
            if (!opts.pages || opts.pages <= 1) return '';
            const button = (page, content, current, disabled, label) =>
                '<button type="button" class="pager-btn" data-action="page" data-page="' + page + '"' +
                (current ? ' aria-current="page"' : '') + (disabled ? ' disabled' : '') + (label ? ' aria-label="' + label + '"' : '') + '>' + content + '</button>';
            let html = '<nav class="pager" aria-label="صفحه‌بندی"><span class="tnum">' + opts.summary + '</span><div class="pager-btns">';
            html += button(opts.page - 1, I('chevron-right'), false, opts.page <= 1, 'صفحه‌ی قبل');
            pageList(opts.page, opts.pages).forEach(n => {
                html += n === '…' ? '<span class="pager-btn" aria-hidden="true">…</span>' : button(n, U.faDigits(n), n === opts.page);
            });
            html += button(opts.page + 1, I('chevron-left'), false, opts.page >= opts.pages, 'صفحه‌ی بعد');
            return html + '</div></nav>';
        }

        return { table: table, pager: pager };
    })();
})();
