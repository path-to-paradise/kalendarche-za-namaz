(function () {
    'use strict';

    var page = document.getElementById('islamic-page');
    var openBtn = document.getElementById('islamic-button');
    var listEl = document.getElementById('islamic-list');
    var todayEl = document.getElementById('islamic-today');
    if (!page || !openBtn || !listEl) return;

    var DAY = 24 * 60 * 60 * 1000;
    var WINDOW_DAYS = 400;

    var TEXT = {
        bg: {
            months: ['Мухарем', 'Сафар', 'Рабиул-евел', 'Рабиул-ахир', 'Джумадел-уля', 'Джумадел-ахира', 'Раджаб', 'Шабан', 'Рамазан', 'Шеввал', 'Зул-кида', 'Зул-хиджа'],
            today: 'Днес по хиджра:',
            now: 'В момента',
            tomorrow: 'Утре',
            inDays: function (n) { return 'След ' + n + ' дни'; },
            todayBadge: 'Днес',
            note: 'Датите са изчислени по хиджра календара и могат да се различават с ±1 ден според виждането на луната. За Рамазан и Рамазан Байрам се използват официалните дати в България, когато са обявени.',
            unsupported: 'Това устройство не поддържа хиджра календар.',
            events: {
                newYear: ['🌙', 'Ислямска Нова година', 'Първи ден на месец Мухарем.', 'new'],
                ashura: ['🤲', 'Ден на Ашура', 'Препоръчително е да се пости този ден, както и денят преди или след него.', 'fast'],
                mawlid: ['🌟', 'Рождението на Пророка ﷺ (Мевлид)', '12 Рабиул-евел – ден за почит и салават върху Пророка ﷺ.', 'special'],
                miraj: ['✨', 'Нощта на Мирадж (Исра и Мирадж)', '27 Раджаб – нощното пътуване и възнесението на Пророка ﷺ.', 'night'],
                baraat: ['🕯️', 'Берат нощ (15 Шабан)', 'Нощ, която мнозина прекарват в молитва и дуа.', 'night'],
                ramadan: ['🌙', 'Начало на Рамазан', 'Започва месецът на поста.', 'ramadan'],
                qadr: ['🌌', 'Нощта на Кадр (очаквана)', 'Търси се в нечетните нощи на последните десет дни от Рамазан; най-често 27-ата нощ.', 'night'],
                eidFitr: ['🎉', 'Рамазан Байрам', 'Празникът след края на поста (1–3 Шеввал).', 'eid'],
                shawwal6: ['🥛', 'Шест дни пост през Шеввал', 'След Байрама – препоръчително е да се постят шест дни през Шеввал.', 'fast'],
                dhulHijjah: ['🕋', 'Първите 10 дни на Зул-хиджа', 'Най-добрите дни в годината; препоръчва се пост и повече добри дела.', 'special'],
                arafah: ['⛰️', 'Ден на Арафат', 'Препоръчително е да се пости (за тези, които не са на хадж).', 'fast'],
                eidAdha: ['🐑', 'Курбан Байрам', '10–13 Зул-хиджа. Дните 11–13 са дни на Ташрик – постът е забранен.', 'eid'],
                white: ['⚪', 'Бели дни (Аям ал-Бид)', 'Препоръчителен пост на 13, 14 и 15 число от месеца.', 'fast']
            }
        },
        en: {
            months: ['Muharram', 'Safar', 'Rabi\u2019 al-awwal', 'Rabi\u2019 al-thani', 'Jumada al-ula', 'Jumada al-thani', 'Rajab', 'Sha\u2019ban', 'Ramadan', 'Shawwal', 'Dhu al-Qi\u2019dah', 'Dhu al-Hijjah'],
            today: 'Today in Hijri:',
            now: 'Happening now',
            tomorrow: 'Tomorrow',
            inDays: function (n) { return 'In ' + n + ' days'; },
            todayBadge: 'Today',
            note: 'Dates are calculated from the Hijri calendar and may differ by \u00B11 day depending on moon sighting. For Ramadan and Eid al-Fitr the official Bulgarian dates are used when announced.',
            unsupported: 'This device does not support the Hijri calendar.',
            events: {
                newYear: ['🌙', 'Islamic New Year', 'First day of Muharram.', 'new'],
                ashura: ['🤲', 'Day of Ashura', 'It is recommended to fast this day, plus the day before or after it.', 'fast'],
                mawlid: ['🌟', 'Birthday of the Prophet \uFDFA (Mawlid)', '12 Rabi\u2019 al-awwal \u2013 a day to remember him and send blessings upon him.', 'special'],
                miraj: ['✨', 'Isra and Mi\u2019raj night', '27 Rajab \u2013 the night journey and ascension of the Prophet \uFDFA.', 'night'],
                baraat: ['🕯️', 'Mid-Sha\u2019ban night (Bara\u2019at)', 'A night many spend in prayer and supplication.', 'night'],
                ramadan: ['🌙', 'Start of Ramadan', 'The month of fasting begins.', 'ramadan'],
                qadr: ['🌌', 'Laylat al-Qadr (expected)', 'Sought on the odd nights of the last ten days of Ramadan; most often the 27th night.', 'night'],
                eidFitr: ['🎉', 'Eid al-Fitr', 'The festival after the fast (1\u20133 Shawwal).', 'eid'],
                shawwal6: ['🥛', 'Six days of Shawwal', 'After Eid it is recommended to fast six days in Shawwal.', 'fast'],
                dhulHijjah: ['🕋', 'First 10 days of Dhu al-Hijjah', 'The best days of the year; fasting and good deeds are recommended.', 'special'],
                arafah: ['⛰️', 'Day of Arafah', 'Recommended to fast (for those not on Hajj).', 'fast'],
                eidAdha: ['🐑', 'Eid al-Adha', '10\u201313 Dhu al-Hijjah. Days 11\u201313 are Tashreeq \u2013 fasting is forbidden.', 'eid'],
                white: ['⚪', 'White Days (Ayyam al-Bid)', 'Recommended fasting on the 13th, 14th and 15th of the month.', 'fast']
            }
        }
    };

    // [hijri month, hijri day, length in days, event key]
    var DEFS = [
        [1, 1, 1, 'newYear'], [1, 10, 1, 'ashura'], [3, 12, 1, 'mawlid'], [7, 27, 1, 'miraj'],
        [8, 15, 1, 'baraat'], [9, 1, 1, 'ramadan'], [9, 27, 1, 'qadr'], [10, 1, 3, 'eidFitr'],
        [10, 2, 1, 'shawwal6'], [12, 1, 9, 'dhulHijjah'], [12, 9, 1, 'arafah'], [12, 10, 4, 'eidAdha']
    ];

    var fmt;
    try { fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }); } catch (e) { fmt = null; }

    function lang() { return (typeof getLanguage === 'function' ? getLanguage() : 'bg') === 'en' ? 'en' : 'bg'; }
    function noon(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); }
    function addDays(d, n) { return new Date(d.getTime() + n * DAY); }

    function hijri(date) {
        var p = {};
        fmt.formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
        return { y: +p.year, m: +p.month, d: +p.day };
    }

    // The app's official Bulgarian Ramadan/Eid dates can differ by a day from
    // the astronomical tables, so shift each Hijri year to line up with them:
    // `before` fits months up to Ramadan, `after` fits Shawwal onwards.
    function buildOffsets() {
        var before = {}, after = {};
        if (typeof RAMADAN_PERIODS === 'undefined') return { before: before, after: after };
        function find(date, month, store) {
            for (var k = -2; k <= 2; k++) {
                var h = hijri(addDays(date, -k));
                if (h.m === month && h.d === 1) { store[h.y] = k; return; }
            }
        }
        RAMADAN_PERIODS.forEach(function (p) {
            find(noon(p.start), 9, before);
            find(noon(p.eidStart), 10, after);
        });
        return { before: before, after: after };
    }

    function buildEvents() {
        var offsets = buildOffsets();
        var start = addDays(noon(new Date()), -14);
        var events = [];
        var todayStart = noon(new Date());
        for (var i = 0; i < WINDOW_DAYS + 14; i++) {
            var g = addDays(start, i);
            var raw = hijri(g);
            var h = hijri(addDays(g, -(offsets.before[raw.y] || 0)));
            if (h.m >= 10) h = hijri(addDays(g, -(offsets.after[raw.y] || 0)));
            DEFS.forEach(function (def) {
                if (def[0] === h.m && def[1] === h.d) events.push({ key: def[3], start: g, len: def[2], h: h });
            });
            // White days: 13th-15th of every month except Ramadan and Dhu al-Hijjah.
            if (h.d === 13 && h.m !== 9 && h.m !== 12) events.push({ key: 'white', start: g, len: 3, h: h });
        }
        return events
            .filter(function (e) { return addDays(e.start, e.len - 1) >= todayStart; })
            .sort(function (a, b) { return a.start - b.start; });
    }

    function render() {
        var L = TEXT[lang()];
        listEl.textContent = '';
        if (!fmt) {
            var p = document.createElement('p');
            p.className = 'tasbih-hint';
            p.textContent = L.unsupported;
            listEl.appendChild(p);
            return;
        }
        var now = noon(new Date());
        var th = hijri(now);
        todayEl.textContent = L.today + ' ' + th.d + ' ' + L.months[th.m - 1] + ' ' + th.y;

        var locale = lang() === 'en' ? 'en-GB' : 'bg-BG';
        var lastMonth = '';
        buildEvents().forEach(function (e) {
            var end = addDays(e.start, e.len - 1);
            var monthLabel = e.start.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
            if (monthLabel !== lastMonth) {
                lastMonth = monthLabel;
                var h = document.createElement('h3');
                h.className = 'islamic-month';
                h.textContent = monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1);
                listEl.appendChild(h);
            }
            var info = L.events[e.key];
            var card = document.createElement('div');
            card.className = 'islamic-card islamic-card--' + info[3];

            var emoji = document.createElement('div');
            emoji.className = 'islamic-emoji';
            emoji.textContent = info[0];

            var body = document.createElement('div');
            body.className = 'islamic-body';
            var title = document.createElement('div');
            title.className = 'islamic-title';
            title.textContent = info[1];

            var dateText = e.len > 1
                ? e.start.getDate() + '\u2013' + end.toLocaleDateString(locale, { day: 'numeric', month: 'long' })
                : e.start.toLocaleDateString(locale, { day: 'numeric', month: 'long', weekday: 'long' });
            var date = document.createElement('div');
            date.className = 'islamic-date';
            date.textContent = dateText;

            var hdate = document.createElement('div');
            hdate.className = 'islamic-hijri';
            hdate.textContent = e.h.d + (e.len > 1 ? '\u2013' + (e.h.d + e.len - 1) : '') + ' ' + L.months[e.h.m - 1] + ' ' + e.h.y;

            var desc = document.createElement('div');
            desc.className = 'islamic-desc';
            desc.textContent = info[2];

            body.appendChild(title);
            body.appendChild(date);
            body.appendChild(hdate);
            body.appendChild(desc);

            var days = Math.round((e.start - now) / DAY);
            var badge = document.createElement('div');
            badge.className = 'islamic-badge';
            if (days < 0) badge.textContent = L.now;
            else if (days === 0) badge.textContent = L.todayBadge;
            else if (days === 1) badge.textContent = L.tomorrow;
            else badge.textContent = L.inDays(days);
            if (days <= 0) badge.classList.add('is-now');

            card.appendChild(emoji);
            card.appendChild(body);
            card.appendChild(badge);
            listEl.appendChild(card);
        });
        var note = document.createElement('p');
        note.className = 'tasbih-hint islamic-note';
        note.textContent = L.note;
        listEl.appendChild(note);
    }

    function openPage() {
        render();
        page.hidden = false;
        page.querySelector('.tasbih-page__body').scrollTop = 0;
        document.dispatchEvent(new CustomEvent('app-track', { detail: { type: 'islamic_calendar_open', detail: '' } }));
        if (location.hash !== '#islamic') history.pushState(null, '', '#islamic');
    }
    function closePage() {
        page.hidden = true;
        if (location.hash === '#islamic') history.back();
    }
    openBtn.addEventListener('click', openPage);
    page.querySelector('.tasbih-back').addEventListener('click', closePage);
    window.addEventListener('popstate', function () { page.hidden = location.hash !== '#islamic'; });
})();
