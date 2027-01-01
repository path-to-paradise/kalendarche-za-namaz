(function () {
    'use strict';
    if (!window.Onboarding) return;
    var h = Onboarding.h;

    var texts = {
        bg: {
            title: 'Ислямски дни', text: 'Виж Байрамите, Рамазан, белите дни и други специални дни – и какво да правиш в тях.',
            demoTitle: 'Ден на Ашура', demoDate: '10 Мухарем', demoTodo: 'Какво да правим', demoItems: ['Пости този ден.', 'Дай милостиня и направи дуа.'],
            skip: 'Пропусни', primary: 'Отвори календара'
        },
        en: {
            title: 'Islamic days', text: 'See Eid, Ramadan, the White Days and other special days \u2013 and what to do on them.',
            demoTitle: 'Day of Ashura', demoDate: '10 Muharram', demoTodo: 'What to do', demoItems: ['Fast this day.', 'Give charity and make dua.'],
            skip: 'Skip', primary: 'Open the calendar'
        }
    };

    Onboarding.createTutorial({
        id: 'islamic', order: 4, version: '1', texts: texts, replayId: 'islamic-tutorial-replay',
        openReal: function () { var b = document.getElementById('islamic-button'); if (b) b.click(); },
        render: function (el, L) {
            el.appendChild(h('div', 'whatsnew-emoji', '\uD83D\uDCC5'));
            el.appendChild(h('h3', '', L.title));
            el.appendChild(h('p', '', L.text));
            // A sample of what a day card looks like.
            var card = h('div', 'islamic-card islamic-card--fast tut-demo-card');
            var head = h('div', 'islamic-head');
            head.appendChild(h('span', 'islamic-emoji', '\uD83E\uDD32'));
            var bodyEl = h('span', 'islamic-body');
            bodyEl.appendChild(h('span', 'islamic-title', L.demoTitle));
            bodyEl.appendChild(h('span', 'islamic-hijri', L.demoDate));
            head.appendChild(bodyEl);
            card.appendChild(head);
            var more = h('div', 'islamic-more');
            var sec = h('div', 'islamic-section is-todo');
            sec.appendChild(h('div', 'islamic-section-title', L.demoTodo));
            var ul = h('ul', 'islamic-list-items');
            L.demoItems.forEach(function (t) { ul.appendChild(h('li', '', t)); });
            sec.appendChild(ul);
            more.appendChild(sec);
            card.appendChild(more);
            el.appendChild(card);
        }
    });
})();
