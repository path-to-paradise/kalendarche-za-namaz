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
            next: 'Следва', whatToDo: 'Какво да правим', attention: 'Внимание', details: 'Виж какво да правим', all: 'Всички', cats: { eid: 'Празници', fast: 'Пост', night: 'Нощи', special: 'Специални' }, daysShort: 'дни', dayOne: 'ден', empty: 'Няма дни в тази категория.',
            now: 'В момента',
            tomorrow: 'Утре',
            inDays: function (n) { return 'След ' + n + ' дни'; },
            todayBadge: 'Днес',
            note: 'Датите са изчислени по хиджра календара и могат да се различават с ±1 ден според виждането на луната. За Рамазан и Рамазан Байрам се използват официалните дати в България, когато са обявени.',
            unsupported: 'Това устройство не поддържа хиджра календар.',
            events: {
                newYear: { e: '🌙', t: 'Ислямска Нова година', d: 'Първи ден на месец Мухарем.', c: 'new',
                    todo: ['Замисли се за изминалата година и поискай прошка (истигфар).', 'Направи дуа за добра и благословена нова година.', 'Постави си цели за добри дела – молитва, Коран, милостиня.'],
                    avoid: ['Няма определен ритуал или специална молитва за този ден – не измисляй нови обреди.'] },
                ashura: { e: '🤲', t: 'Ден на Ашура', d: '10 Мухарем – денят, в който Аллах избавил Муса (а.с.).', c: 'fast',
                    todo: ['Пости този ден (Сахих Муслим) – постът изкупва греховете на предходната година.', 'По-добре е да постиш и 9-и или 11-и Мухарем заедно с него.', 'Дай милостиня, прави дуа и зикр.'],
                    avoid: ['Не се практикуват измислени обреди – достатъчни са постът и доброто.'] },
                mawlid: { e: '🌟', t: 'Рождението на Пророка ﷺ (Мевлид)', d: '12 Рабиул-евел – ден за почит и спомен за Пророка ﷺ.', c: 'special',
                    todo: ['Изпращай салават върху Пророка ﷺ: „Аллахумма салли ала Мухаммад“.', 'Прочети или послушай за неговия живот (Сира) и неговия характер.', 'Следвай Сунната му – най-истинската обич е в подражанието.', 'Бъди мил със семейството си и помагай на нуждаещите се.'],
                    avoid: ['Учените имат различни мнения за отбелязването на деня. Във всички случаи избягвай неща, които противоречат на шериата.'] },
                miraj: { e: '✨', t: 'Нощта на Мирадж (Исра и Мирадж)', d: '27 Раджаб – нощното пътуване и възнесението на Пророка ﷺ.', c: 'night',
                    todo: ['Спомни си, че именно тогава са ни дадени петте дневни молитви – моли ги навреме.', 'Помисли за този дар и за неговата стойност.', 'Можеш да станеш за доброволна нощна молитва, дуа и Коран.'],
                    avoid: ['Точната дата се различава според мненията и няма предписана специална молитва за тази нощ.'] },
                baraat: { e: '🕯️', t: 'Берат нощ (15 Шабан)', d: 'Нощ, която мнозина прекарват в молитва и дуа.', c: 'night',
                    todo: ['Направи истигфар и покайна молитва (тевбе).', 'Прочети Коран, направи дуа за себе си и близките си.', 'Прости на другите и оправи отношенията си.', 'Пости на следващия ден (15 Шабан) – част от Белите дни.'],
                    avoid: ['Преданията за тази нощ са обсъждани от учените – не приписвай на нощта определен брой ракяти като задължителен.'] },
                ramadan: { e: '🌙', t: 'Начало на Рамазан', d: 'Започва месецът на поста.', c: 'ramadan',
                    todo: ['Направи намерение (ниййе) за поста и стани за сухур преди зазоряване.', 'Уча Коран, прави тераввих и дуа.', 'Дай милостиня и нахрани постещ (ифтар).', 'Пази езика и поведението си.'],
                    avoid: ['Не яж, не пий и не имай интимност от зазоряване до залез.', 'Пази се от лъжа, клюки и кавги – те намаляват наградата на поста.'] },
                qadr: { e: '🌌', t: 'Нощта на Кадр (очаквана)', d: 'По-добра от хиляда месеца (Коран 97).', c: 'night',
                    todo: ['Търси я в нечетните нощи на последните десет дни; най-често се очаква 27-ата.', 'Бди в молитва, Коран и дуа.', 'Казвай: „Аллахумма иннеке афуввун тухиббул афва фаафу анни“.', 'Дай милостиня и направи итикяф, ако можеш.'],
                    avoid: ['Не си сигурен в коя точно нощ е – затова се старай във всички нечетни нощи.'] },
                eidFitr: { e: '🎉', t: 'Рамазан Байрам', d: 'Празникът след края на поста (1–3 Шеввал).', c: 'eid',
                    todo: ['Дай садакатул-фитр преди байрам намаза.', 'Вземи гусул, облечи най-хубавите си дрехи и се парфюмирай (мъжете).', 'Изяж няколко фурми, преди да тръгнеш за намаза.', 'Кажи такбир по пътя и отиди на байрам намаза в джамията.', 'Поздрави: „Теккабелеллаху минна ве минкум“ и посети роднини.', 'Върни се по друг път (Сунна).'],
                    avoid: ['Постенето на деня на Байрама е забранено.'] },
                shawwal6: { e: '🥛', t: 'Шест дни пост през Шеввал', d: 'След Байрама, през месец Шеввал.', c: 'fast',
                    todo: ['Пости шест дни в Шеввал – заедно с Рамазан е като пост за цяла година (Сахих Муслим).', 'Можеш да ги постиш подред или разделени.', 'Ако дължиш дни от Рамазан, по-добре първо възстанови тях.'],
                    avoid: ['Не постѝ в първия ден на Шеввал – това е Байрам.'] },
                dhulHijjah: { e: '🕋', t: 'Първите 10 дни на Зул-хиджа', d: 'Най-обичаните от Аллах дни за добри дела (Сахих ал-Бухари).', c: 'special',
                    todo: ['Пости (особено 9-ия ден), чети Коран и прави повече зикр.', 'Казвай често „Аллаху екбер, ла илахе иллеллах, ел-хамду лилляхи“ (такбир, техлил, тахмид).', 'Давай милостиня и върши добри дела.', 'Ако ще колиш курбан: от 1-ви Зул-хиджа не подрязвай коса и нокти до курбана (Сахих Муслим).'],
                    avoid: ['Не се отдавай на грехове – те са още по-тежки в тези свещени дни.'] },
                arafah: { e: '⛰️', t: 'Ден на Арафат', d: '9 Зул-хиджа – денят на стоенето на хаджиите на Арафат.', c: 'fast',
                    todo: ['Пости (ако не си на хадж) – изкупва греховете на две години (Сахих Муслим).', 'Направи много дуа – най-добрата дуа е дуата в деня на Арафат.', 'Казвай зикр и истигфар до залез слънце.'],
                    avoid: ['Хаджиите на Арафат не постят – те се подкрепят за дуата.'] },
                eidAdha: { e: '🐑', t: 'Курбан Байрам', d: '10–13 Зул-хиджа. Дните 11–13 са дни на Ташрик.', c: 'eid',
                    todo: ['Вземи гусул, облечи най-хубавото и отиди на байрам намаза.', 'Коли курбан след байрам намаза (10–13 Зул-хиджа).', 'Раздели месото: за семейството, за роднини и приятели, за нуждаещите се.', 'Казвай такбир след всяка фарз молитва (от сутринта на Арафат до Аср на 13-ти).', 'Посети роднини и поздрави с „Байрамът ви да е честит“.'],
                    avoid: ['Постенето на 10–13 Зул-хиджа е забранено.', 'Не коли преди байрам намаза – това не се счита за курбан.'] },
                white: { e: '⚪', t: 'Бели дни (Аям ал-Бид)', d: '13, 14 и 15 число от хиджра месеца.', c: 'fast',
                    todo: ['Пости трите дни – Пророкът ﷺ препоръча този пост всеки месец.', 'Направи намерение предишната вечер и стани за сухур.', 'Ако някой от дните е понеделник или четвъртък – още по-добре.'],
                    avoid: ['Ако си на път или болен, можеш да не постиш – това е доброволен пост.'] }
            }
        },
        en: {
            months: ['Muharram', 'Safar', 'Rabi\u2019 al-awwal', 'Rabi\u2019 al-thani', 'Jumada al-ula', 'Jumada al-thani', 'Rajab', 'Sha\u2019ban', 'Ramadan', 'Shawwal', 'Dhu al-Qi\u2019dah', 'Dhu al-Hijjah'],
            today: 'Today in Hijri:',
            next: 'Next up', whatToDo: 'What to do', attention: 'Keep in mind', details: 'See what to do', all: 'All', cats: { eid: 'Festivals', fast: 'Fasting', night: 'Nights', special: 'Special' }, daysShort: 'days', dayOne: 'day', empty: 'No days in this category.',
            now: 'Happening now',
            tomorrow: 'Tomorrow',
            inDays: function (n) { return 'In ' + n + ' days'; },
            todayBadge: 'Today',
            note: 'Dates are calculated from the Hijri calendar and may differ by \u00B11 day depending on moon sighting. For Ramadan and Eid al-Fitr the official Bulgarian dates are used when announced.',
            unsupported: 'This device does not support the Hijri calendar.',
            events: {
                newYear: { e: '🌙', t: 'Islamic New Year', d: 'First day of Muharram.', c: 'new',
                    todo: ['Reflect on the past year and ask forgiveness (istighfar).', 'Make dua for a good and blessed new year.', 'Set goals for good deeds \u2013 prayer, Quran, charity.'],
                    avoid: ['There is no set ritual or special prayer for this day \u2013 do not invent new rites.'] },
                ashura: { e: '🤲', t: 'Day of Ashura', d: '10 Muharram \u2013 the day Allah saved Musa (AS).', c: 'fast',
                    todo: ['Fast this day (Sahih Muslim) \u2013 it expiates the sins of the previous year.', 'It is better to also fast the 9th or the 11th with it.', 'Give charity, make dua and dhikr.'],
                    avoid: ['Do not practise invented rituals \u2013 fasting and good deeds are enough.'] },
                mawlid: { e: '🌟', t: 'Birthday of the Prophet \uFDFA (Mawlid)', d: '12 Rabi\u2019 al-awwal \u2013 a day to remember him \uFDFA.', c: 'special',
                    todo: ['Send salawat upon the Prophet \uFDFA.', 'Read or listen to his biography (Seerah) and character.', 'Follow his Sunnah \u2013 true love is in following.', 'Be kind to your family and help those in need.'],
                    avoid: ['Scholars differ on marking this day. In any case avoid anything that goes against the Shariah.'] },
                miraj: { e: '✨', t: 'Isra and Mi\u2019raj night', d: '27 Rajab \u2013 the night journey and ascension of the Prophet \uFDFA.', c: 'night',
                    todo: ['Remember that the five daily prayers were given then \u2013 pray them on time.', 'Reflect on this gift and its value.', 'You may stand for voluntary night prayer, dua and Quran.'],
                    avoid: ['The exact date is disputed and no special prayer is prescribed for this night.'] },
                baraat: { e: '🕯️', t: 'Mid-Sha\u2019ban night (Bara\u2019at)', d: 'A night many spend in prayer and supplication.', c: 'night',
                    todo: ['Make istighfar and repent (tawba).', 'Read Quran and make dua for yourself and your loved ones.', 'Forgive others and mend relationships.', 'Fast the next day (15 Sha\u2019ban) \u2013 one of the White Days.'],
                    avoid: ['Scholars discuss the narrations about this night \u2013 do not treat a fixed number of rak\u2019ahs as obligatory.'] },
                ramadan: { e: '🌙', t: 'Start of Ramadan', d: 'The month of fasting begins.', c: 'ramadan',
                    todo: ['Make the intention to fast and wake for suhoor before dawn.', 'Read Quran, pray taraweeh and make dua.', 'Give charity and feed someone who is fasting (iftar).', 'Guard your tongue and behaviour.'],
                    avoid: ['Do not eat, drink or have intimacy from dawn until sunset.', 'Avoid lying, gossip and quarrels \u2013 they reduce the reward of fasting.'] },
                qadr: { e: '🌌', t: 'Laylat al-Qadr (expected)', d: 'Better than a thousand months (Quran 97).', c: 'night',
                    todo: ['Seek it on the odd nights of the last ten days; most often the 27th is expected.', 'Stay awake in prayer, Quran and dua.', 'Say: \u201CAllahumma innaka \u2019afuwwun tuhibbul-\u2019afwa fa\u2019fu \u2019anni\u201D.', 'Give charity and make i\u2019tikaf if you can.'],
                    avoid: ['Nobody knows for sure which night it is \u2013 so strive on all the odd nights.'] },
                eidFitr: { e: '🎉', t: 'Eid al-Fitr', d: 'The festival after the fast (1\u20133 Shawwal).', c: 'eid',
                    todo: ['Pay Zakat al-Fitr before the Eid prayer.', 'Take a ghusl, wear your best clothes and perfume (men).', 'Eat a few dates before going to the prayer.', 'Say takbir on the way and pray Eid in congregation.', 'Greet with \u201CTaqabbala Allahu minna wa minkum\u201D and visit relatives.', 'Return by a different route (Sunnah).'],
                    avoid: ['Fasting on the day of Eid is forbidden.'] },
                shawwal6: { e: '🥛', t: 'Six days of Shawwal', d: 'After Eid, during the month of Shawwal.', c: 'fast',
                    todo: ['Fast six days in Shawwal \u2013 with Ramadan it is like fasting a whole year (Sahih Muslim).', 'You may fast them in a row or spread out.', 'If you owe days from Ramadan, it is better to make those up first.'],
                    avoid: ['Do not fast on the first day of Shawwal \u2013 that is Eid.'] },
                dhulHijjah: { e: '🕋', t: 'First 10 days of Dhu al-Hijjah', d: 'The days most loved by Allah for good deeds (Sahih al-Bukhari).', c: 'special',
                    todo: ['Fast (especially the 9th), read Quran and increase dhikr.', 'Say takbir, tahlil and tahmid often.', 'Give charity and do good deeds.', 'If you will offer Qurbani: from the 1st do not cut hair or nails until the sacrifice (Sahih Muslim).'],
                    avoid: ['Do not fall into sins \u2013 they weigh even more in these sacred days.'] },
                arafah: { e: '⛰️', t: 'Day of Arafah', d: '9 Dhu al-Hijjah \u2013 the day the pilgrims stand at Arafah.', c: 'fast',
                    todo: ['Fast (if not on Hajj) \u2013 it expiates the sins of two years (Sahih Muslim).', 'Make lots of dua \u2013 the best dua is the dua of the Day of Arafah.', 'Make dhikr and istighfar until sunset.'],
                    avoid: ['Pilgrims at Arafah do not fast \u2013 they keep their strength for dua.'] },
                eidAdha: { e: '🐑', t: 'Eid al-Adha', d: '10\u201313 Dhu al-Hijjah. Days 11\u201313 are Tashreeq.', c: 'eid',
                    todo: ['Take a ghusl, wear your best clothes and go to the Eid prayer.', 'Offer Qurbani after the Eid prayer (10\u201313 Dhu al-Hijjah).', 'Share the meat: family, relatives and friends, and the needy.', 'Say takbir after every obligatory prayer (from Fajr of Arafah to Asr of the 13th).', 'Visit relatives and greet them.'],
                    avoid: ['Fasting on 10\u201313 Dhu al-Hijjah is forbidden.', 'Do not slaughter before the Eid prayer \u2013 it does not count as Qurbani.'] },
                white: { e: '⚪', t: 'White Days (Ayyam al-Bid)', d: 'The 13th, 14th and 15th of the Hijri month.', c: 'fast',
                    todo: ['Fast all three days \u2013 the Prophet \uFDFA recommended this every month.', 'Make the intention the night before and wake for suhoor.', 'If one of them is a Monday or Thursday \u2013 even better.'],
                    avoid: ['If you are travelling or ill you may skip \u2013 it is a voluntary fast.'] }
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

    var filter = 'all';
    var FILTER_CATS = { eid: ['eid'], fast: ['fast'], night: ['night'], special: ['special', 'new', 'ramadan'] };

    function h(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
    }

    function daysText(L, days) {
        if (days < 0) return L.now;
        if (days === 0) return L.todayBadge;
        if (days === 1) return L.tomorrow;
        return L.inDays(days);
    }

    function dateRange(e, locale) {
        var end = addDays(e.start, e.len - 1);
        return e.len > 1
            ? e.start.getDate() + '\u2013' + end.toLocaleDateString(locale, { day: 'numeric', month: 'long' })
            : e.start.toLocaleDateString(locale, { day: 'numeric', month: 'long', weekday: 'long' });
    }
    function hijriRange(e, L) {
        return e.h.d + (e.len > 1 ? '\u2013' + (e.h.d + e.len - 1) : '') + ' ' + L.months[e.h.m - 1] + ' ' + e.h.y;
    }

    function section(title, items, cls) {
        var box = h('div', 'islamic-section ' + cls);
        box.appendChild(h('div', 'islamic-section-title', title));
        var ul = h('ul', 'islamic-list-items');
        items.forEach(function (t) { ul.appendChild(h('li', '', t)); });
        box.appendChild(ul);
        return box;
    }

    function renderFilters(L) {
        var bar = document.getElementById('islamic-filters');
        bar.textContent = '';
        [['all', L.all]].concat(Object.keys(FILTER_CATS).map(function (k) { return [k, L.cats[k]]; })).forEach(function (f) {
            var chip = h('button', 'islamic-chip' + (filter === f[0] ? ' is-active' : ''), f[1]);
            chip.type = 'button';
            chip.addEventListener('click', function () { filter = f[0]; render(); });
            bar.appendChild(chip);
        });
    }

    function renderHero(L, e, now, locale) {
        var hero = document.getElementById('islamic-hero');
        hero.textContent = '';
        if (!e) { hero.hidden = true; return; }
        hero.hidden = false;
        var info = L.events[e.key];
        hero.className = 'islamic-hero islamic-card--' + info.c;
        var days = Math.round((e.start - now) / DAY);
        hero.appendChild(h('div', 'islamic-hero-label', L.next));
        var row = h('div', 'islamic-hero-row');
        row.appendChild(h('div', 'islamic-hero-emoji', info.e));
        var mid = h('div', 'islamic-hero-mid');
        mid.appendChild(h('div', 'islamic-hero-title', info.t));
        mid.appendChild(h('div', 'islamic-hero-date', dateRange(e, locale)));
        mid.appendChild(h('div', 'islamic-hero-hijri', hijriRange(e, L)));
        row.appendChild(mid);
        var count = h('div', 'islamic-hero-count');
        if (days > 1) {
            count.appendChild(h('div', 'islamic-hero-num', String(days)));
            count.appendChild(h('div', 'islamic-hero-unit', L.daysShort));
        } else {
            count.appendChild(h('div', 'islamic-hero-unit', daysText(L, days)));
        }
        row.appendChild(count);
        hero.appendChild(row);
        var btn = h('button', 'islamic-hero-btn', L.details);
        btn.type = 'button';
        btn.addEventListener('click', function () {
            var card = listEl.querySelector('[data-key="' + e.key + '"][data-start="' + e.start.getTime() + '"]');
            if (card) {
                if (!card.classList.contains('is-open')) card.querySelector('.islamic-head').click();
                card.scrollIntoView({ behavior: 'smooth', block: 'center' });
            } else {
                filter = 'all';
                render();
            }
        });
        hero.appendChild(btn);
    }

    function render() {
        var L = TEXT[lang()];
        listEl.textContent = '';
        if (!fmt) {
            listEl.appendChild(h('p', 'tasbih-hint', L.unsupported));
            return;
        }
        var now = noon(new Date());
        var th = hijri(now);
        todayEl.textContent = L.today + ' ' + th.d + ' ' + L.months[th.m - 1] + ' ' + th.y;
        var locale = lang() === 'en' ? 'en-GB' : 'bg-BG';

        var all = buildEvents();
        renderHero(L, all[0], now, locale);
        renderFilters(L);
        var events = filter === 'all' ? all : all.filter(function (e) { return FILTER_CATS[filter].indexOf(L.events[e.key].c) > -1; });
        if (!events.length) listEl.appendChild(h('p', 'tasbih-hint', L.empty));

        var lastMonth = '';
        events.forEach(function (e) {
            var monthLabel = e.start.toLocaleDateString(locale, { month: 'long', year: 'numeric' });
            if (monthLabel !== lastMonth) {
                lastMonth = monthLabel;
                listEl.appendChild(h('h3', 'islamic-month', monthLabel.charAt(0).toUpperCase() + monthLabel.slice(1)));
            }
            var info = L.events[e.key];
            var days = Math.round((e.start - now) / DAY);

            var card = h('div', 'islamic-card islamic-card--' + info.c);
            card.setAttribute('data-key', e.key);
            card.setAttribute('data-start', String(e.start.getTime()));

            var head = h('button', 'islamic-head');
            head.type = 'button';
            head.setAttribute('aria-expanded', 'false');
            head.appendChild(h('span', 'islamic-emoji', info.e));
            var body = h('span', 'islamic-body');
            body.appendChild(h('span', 'islamic-title', info.t));
            body.appendChild(h('span', 'islamic-date', dateRange(e, locale)));
            body.appendChild(h('span', 'islamic-hijri', hijriRange(e, L)));
            head.appendChild(body);
            var badge = h('span', 'islamic-badge' + (days <= 0 ? ' is-now' : ''), daysText(L, days));
            head.appendChild(badge);
            head.appendChild(h('span', 'islamic-chevron', '\u25BE'));
            card.appendChild(head);

            var more = h('div', 'islamic-more');
            more.hidden = true;
            more.appendChild(h('p', 'islamic-desc', info.d));
            more.appendChild(section(L.whatToDo, info.todo, 'is-todo'));
            if (info.avoid && info.avoid.length) more.appendChild(section(L.attention, info.avoid, 'is-avoid'));
            card.appendChild(more);

            head.addEventListener('click', function () {
                var open = more.hidden;
                more.hidden = !open;
                card.classList.toggle('is-open', open);
                head.setAttribute('aria-expanded', String(open));
            });
            listEl.appendChild(card);
        });
        listEl.appendChild(h('p', 'tasbih-hint islamic-note', L.note));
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
