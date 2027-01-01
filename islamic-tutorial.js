(function () {
    'use strict';

    var SEEN_KEY = 'tutorial-islamic-seen';
    // Bump to show this tutorial again to everyone.
    var VERSION = '1';

    var TEXT = {
        bg: {
            t1: 'Нов: Ислямски календар', p1: 'Виж всички специални дни – Байрам, Рамазан, Мевлид, Белите дни за пост и още. Отваря се от иконата с календар и луна под избора на град.',
            t2: 'Какво да правим в тези дни', p2: 'Докосни картата, за да видиш какво е препоръчително да направиш и на какво да внимаваш:',
            demoTitle: 'Ден на Ашура', demoDate: 'вторник, 15 юни', demoHijri: '10 Мухарем 1449', demoBadge: 'След 165 дни',
            demoTodo: 'Какво да правим', demoItems: ['Пости този ден.', 'По-добре е да постиш и 9-и или 11-и Мухарем.', 'Дай милостиня и направи дуа.'],
            tap: '👆 Докосни картата',
            t3: 'Още удобства', tips: ['Най-горе виждаш следващия специален ден с обратно броене.', 'Филтрите показват само празници, пости, специални нощи и др.', 'Датите могат да се различават с ±1 ден според виждането на луната.'],
            back: 'Назад', next: 'Напред', skip: 'Пропусни', open: 'Отвори календара'
        },
        en: {
            t1: 'New: Islamic calendar', p1: 'See all the special days \u2013 Eid, Ramadan, Mawlid, the White Days for fasting and more. It opens from the calendar-and-moon icon under the city selector.',
            t2: 'What to do on these days', p2: 'Tap the card to see what is recommended and what to keep in mind:',
            demoTitle: 'Day of Ashura', demoDate: 'Tuesday, 15 June', demoHijri: '10 Muharram 1449', demoBadge: 'In 165 days',
            demoTodo: 'What to do', demoItems: ['Fast this day.', 'It is better to also fast the 9th or 11th of Muharram.', 'Give charity and make dua.'],
            tap: '👆 Tap the card',
            t3: 'More to know', tips: ['At the top you see the next special day with a countdown.', 'Filters show only festivals, fasting days, special nights and more.', 'Dates may differ by \u00B11 day depending on moon sighting.'],
            back: 'Back', next: 'Next', skip: 'Skip', open: 'Open the calendar'
        }
    };

    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lang() { return (typeof getLanguage === 'function' ? getLanguage() : 'bg') === 'en' ? 'en' : 'bg'; }
    function h(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
    }
    function track(type) {
        document.dispatchEvent(new CustomEvent('app-track', { detail: { type: type, detail: 'v' + VERSION } }));
    }

    var modal, steps, dots, backBtn, nextBtn, skipBtn, demoCard, demoMore, expanded, index, L;

    function build() {
        modal = h('div', 'modal');
        modal.id = 'islamic-tutorial-modal';
        modal.hidden = true;
        var card = h('div', 'modal__card tutorial-card');

        var s1 = h('div', 'tutorial-step');
        s1.appendChild(h('div', 'whatsnew-emoji', '\uD83D\uDCC5'));
        var t1 = h('h3'); var p1 = h('p');
        s1.appendChild(t1); s1.appendChild(p1);
        var icon = h('div', 'tut-icon-demo');
        icon.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="16" rx="2"/><path d="M8 2.5v4M16 2.5v4M3 10h18"/><path d="M14.5 13.2a3 3 0 1 0 0 4.6 2.4 2.4 0 0 1 0-4.6z"/></svg>';
        s1.appendChild(icon);

        var s2 = h('div', 'tutorial-step');
        var t2 = h('h3'); var p2 = h('p');
        s2.appendChild(t2); s2.appendChild(p2);
        demoCard = h('div', 'islamic-card islamic-card--fast tut-demo-card');
        var head = h('button', 'islamic-head');
        head.type = 'button';
        var dEmoji = h('span', 'islamic-emoji', '\uD83E\uDD32');
        var body = h('span', 'islamic-body');
        var dTitle = h('span', 'islamic-title'), dDate = h('span', 'islamic-date'), dHijri = h('span', 'islamic-hijri');
        body.appendChild(dTitle); body.appendChild(dDate); body.appendChild(dHijri);
        var dBadge = h('span', 'islamic-badge');
        head.appendChild(dEmoji); head.appendChild(body); head.appendChild(dBadge); head.appendChild(h('span', 'islamic-chevron', '\u25BE'));
        demoCard.appendChild(head);
        demoMore = h('div', 'islamic-more');
        demoMore.hidden = true;
        var sec = h('div', 'islamic-section is-todo');
        var secTitle = h('div', 'islamic-section-title');
        var ul = h('ul', 'islamic-list-items');
        sec.appendChild(secTitle); sec.appendChild(ul);
        demoMore.appendChild(sec);
        demoCard.appendChild(demoMore);
        s2.appendChild(demoCard);
        var tap = h('p', 'tutorial-arrow');
        s2.appendChild(tap);
        head.addEventListener('click', function () {
            var open = demoMore.hidden;
            demoMore.hidden = !open;
            demoCard.classList.toggle('is-open', open);
            if (open && !expanded) { expanded = true; tap.hidden = true; nextBtn.disabled = false; }
        });

        var s3 = h('div', 'tutorial-step');
        var t3 = h('h3');
        var tips = h('ul', 'tutorial-tips');
        s3.appendChild(t3); s3.appendChild(tips);

        steps = [s1, s2, s3];
        steps.forEach(function (s) { card.appendChild(s); });

        var dotsBox = h('div', 'whatsnew-dots tutorial-dots');
        dots = [h('span'), h('span'), h('span')];
        dots.forEach(function (d) { dotsBox.appendChild(d); });
        card.appendChild(dotsBox);

        var actions = h('div', 'whatsnew-actions');
        backBtn = h('button', 'tasbih-reset'); backBtn.type = 'button';
        skipBtn = h('button', 'tasbih-reset'); skipBtn.type = 'button';
        nextBtn = h('button', 'tasbih-reset tasbih-reset--primary'); nextBtn.type = 'button';
        actions.appendChild(backBtn); actions.appendChild(skipBtn); actions.appendChild(nextBtn);
        card.appendChild(actions);
        modal.appendChild(card);
        (document.querySelector('.app-shell') || document.body).appendChild(modal);

        // Fill in (and refill on language change) all the texts.
        modal._fill = function () {
            L = TEXT[lang()];
            t1.textContent = L.t1; p1.textContent = L.p1;
            t2.textContent = L.t2; p2.textContent = L.p2;
            dTitle.textContent = L.demoTitle; dDate.textContent = L.demoDate; dHijri.textContent = L.demoHijri; dBadge.textContent = L.demoBadge;
            secTitle.textContent = L.demoTodo; ul.textContent = '';
            L.demoItems.forEach(function (i) { ul.appendChild(h('li', '', i)); });
            tap.textContent = L.tap;
            t3.textContent = L.t3; tips.textContent = '';
            L.tips.forEach(function (i) { tips.appendChild(h('li', '', i)); });
            backBtn.textContent = L.back; skipBtn.textContent = L.skip;
        };

        backBtn.addEventListener('click', function () { if (index > 0) show(index - 1); });
        skipBtn.addEventListener('click', function () { finish('islamic_tutorial_skip', false); });
        nextBtn.addEventListener('click', function () {
            if (index >= steps.length - 1) finish('islamic_tutorial_done', true); else show(index + 1);
        });
    }

    function show(i) {
        index = i;
        var last = i === steps.length - 1;
        steps.forEach(function (s, n) { s.hidden = n !== i; });
        dots.forEach(function (d, n) { d.classList.toggle('is-active', n === i); });
        backBtn.hidden = i === 0;
        skipBtn.hidden = last;
        nextBtn.textContent = last ? L.open : L.next;
        nextBtn.disabled = i === 1 && !expanded;
    }

    function finish(type, openCalendar) {
        try { localStorage.setItem(SEEN_KEY, VERSION); } catch (e) {}
        track(type);
        modal.hidden = true;
        if (openCalendar) {
            var btn = document.getElementById('islamic-button');
            if (btn) btn.click();
        }
    }

    function open() {
        if (!modal) build();
        expanded = false;
        demoMore.hidden = true;
        demoCard.classList.remove('is-open');
        modal.querySelector('.tutorial-arrow').hidden = false;
        modal._fill();
        show(0);
        modal.hidden = false;
    }

    var replay = document.getElementById('islamic-tutorial-replay');
    if (replay) {
        replay.addEventListener('click', function () {
            var settings = document.getElementById('settings-modal');
            if (settings) settings.hidden = true;
            open();
        });
    }

    // Only on a LATER open than the checkmark tutorial: if that tutorial was not
    // already finished when this page loaded, wait until the next open.
    if (!window.checkTutorialSeenAtLoad) return;
    if (get(SEEN_KEY) === VERSION) return;

    var tries = 0;
    var timer = setInterval(function () {
        tries += 1;
        var busy =
            document.getElementById('splash') ||
            document.querySelector('.lp-overlay') ||
            get('whatsnew-v2-seen') !== '1' ||
            document.querySelector('.modal:not([hidden])') ||
            document.querySelector('.tasbih-page:not([hidden])') ||
            !document.querySelector('.swiper-slide .prayer-check');
        if (!busy && tries > 2) {
            clearInterval(timer);
            open();
        } else if (tries > 360) {
            clearInterval(timer);
        }
    }, 500);
})();
