(function () {
    'use strict';
    if (!window.Onboarding) return;
    var h = Onboarding.h;

    var CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

    var texts = {
        bg: {
            title: 'Отбелязвай молитвите', text: 'Докосни кръгчето, когато изпълниш молитва. Опитай тук:',
            demo: 'Сабах', praise: 'Браво! 🎉 Така се отбелязва.',
            skip: 'Пропусни', primary: 'Разбрах'
        },
        en: {
            title: 'Mark your prayers', text: 'Tap the circle when you have prayed. Try it here:',
            demo: 'Fajr', praise: 'Well done! 🎉 That is how it works.',
            skip: 'Skip', primary: 'Got it'
        }
    };

    // Event names and the saved flag keep their original names so the admin panel stays in sync.
    // Bump `version` to show this tutorial again to everyone.
    Onboarding.createTutorial({
        id: 'check', order: 2, version: '2', texts: texts, replayId: 'tutorial-replay',
        seenKey: 'tutorial-prayed-seen', eventBase: 'tutorial',
        render: function (el, L) {
            el.appendChild(h('div', 'whatsnew-emoji', '\u2705'));
            el.appendChild(h('h3', '', L.title));
            el.appendChild(h('p', '', L.text));
            // Practice only: this never touches the real prayer marks.
            var row = h('div', 'prayer tutorial-demo');
            var name = h('span', 'name');
            var btn = h('button', 'tut-check');
            btn.type = 'button';
            btn.innerHTML = CHECK;
            name.appendChild(btn);
            name.appendChild(h('span', '', L.demo));
            row.appendChild(name);
            row.appendChild(h('span', 'time', '05:12'));
            el.appendChild(row);
            var praise = h('p', 'tutorial-praise', L.praise);
            praise.hidden = true;
            el.appendChild(praise);
            btn.addEventListener('click', function () {
                var done = btn.classList.toggle('is-done');
                praise.hidden = !done;
                if (done && navigator.vibrate) navigator.vibrate(20);
            });
        }
    });
})();
