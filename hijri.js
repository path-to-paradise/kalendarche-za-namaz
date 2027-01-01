(function () {
    'use strict';

    // Shared Hijri (Islamic) date helper used by the day cards and the Islamic calendar page.
    // Dates come from the browser's Umm al-Qura calendar, shifted by up to +-2 days so they
    // line up with the official Bulgarian Ramadan / Eid dates listed in RAMADAN_PERIODS (app.js).
    var DAY = 24 * 60 * 60 * 1000;
    var fmt;
    try {
        fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
    } catch (e) {
        fmt = null;
    }

    function noon(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); }
    function addDays(d, n) { return new Date(d.getTime() + n * DAY); }

    function raw(date) {
        var p = {};
        fmt.formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
        return { y: +p.year, m: +p.month, d: +p.day };
    }

    var offsets = null;
    function getOffsets() {
        if (offsets) return offsets;
        var before = {}, after = {};
        // RAMADAN_PERIODS is declared in app.js; it exists by the time dates are asked for.
        if (typeof RAMADAN_PERIODS !== 'undefined') {
            var find = function (date, month, store) {
                for (var k = -2; k <= 2; k++) {
                    var h = raw(addDays(date, -k));
                    if (h.m === month && h.d === 1) { store[h.y] = k; return; }
                }
            };
            RAMADAN_PERIODS.forEach(function (p) {
                find(noon(p.start), 9, before);
                find(noon(p.eidStart), 10, after);
            });
            offsets = { before: before, after: after };
        } else {
            return { before: before, after: after };
        }
        return offsets;
    }

    // Hijri { y, m, d } for a Gregorian date, aligned with the official Bulgarian dates.
    function shifted(date) {
        var g = noon(date);
        var o = getOffsets();
        var r = raw(g);
        var h = raw(addDays(g, -(o.before[r.y] || 0)));
        if (h.m >= 10) h = raw(addDays(g, -(o.after[r.y] || 0)));
        return h;
    }

    window.HijriUtil = { supported: !!fmt, shifted: shifted, noon: noon, addDays: addDays };
})();
