(function () {
    'use strict';
    if (!window.Onboarding) return;
    var h = Onboarding.h;

    var BEADS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="5" r="2"/><circle cx="18" cy="9" r="2"/><circle cx="18" cy="16" r="2"/><circle cx="12" cy="20" r="2"/><circle cx="6" cy="16" r="2"/><circle cx="6" cy="9" r="2"/></svg>';

    var texts = {
        bg: {
            t1: 'Тесбих – брояч за зикр', p1: 'Броячът е под избора на град – докосни иконата с мъниста. Отваря се цяла страница с голям кръг.',
            t2: 'Опитай сам', p2: 'Докосни големия кръг 3 пъти:', praise: 'Браво! 🎉 Така броиш.', reset: 'Нулиране',
            t3: 'Добре е да знаеш', tips: ['„Нулиране“ връща броя на 0.', 'Броят се пази, дори да затвориш приложението.', 'При всяко докосване телефонът леко вибрира (ако го поддържа).'],
            back: 'Назад', next: 'Напред', skip: 'Пропусни', open: 'Отвори тесбиха'
        },
        en: {
            t1: 'Tasbih \u2013 a dhikr counter', p1: 'The counter is under the city selector \u2013 tap the beads icon. It opens a full page with a big circle.',
            t2: 'Try it yourself', p2: 'Tap the big circle 3 times:', praise: 'Well done! 🎉 That is how you count.', reset: 'Reset',
            t3: 'Good to know', tips: ['\u201CReset\u201D sets the count back to 0.', 'The count is saved even if you close the app.', 'Your phone vibrates lightly on every tap (if supported).'],
            back: 'Back', next: 'Next', skip: 'Skip', open: 'Open the tasbih'
        }
    };

    Onboarding.createTutorial({
        id: 'tasbih', order: 3, version: '1', texts: texts, replayId: 'tasbih-tutorial-replay',
        openReal: function () { var b = document.getElementById('tasbih-button'); if (b) b.click(); },
        steps: [
            function (el, L) {
                el.appendChild(h('div', 'whatsnew-emoji', '\uD83D\uDCFF'));
                el.appendChild(h('h3', '', L.t1));
                el.appendChild(h('p', '', L.p1));
                var icon = h('div', 'tut-icon-demo');
                icon.innerHTML = BEADS;
                el.appendChild(icon);
            },
            function (el, L, api) {
                // Practice only: this counter is not the real tasbih count.
                api.lock();
                el.appendChild(h('h3', '', L.t2));
                el.appendChild(h('p', '', L.p2));
                var count = 0;
                var dot = h('button', 'tut-dot');
                dot.type = 'button';
                var num = h('span', 'tut-dot__num', '0');
                dot.appendChild(num);
                var praise = h('p', 'tutorial-praise', L.praise);
                praise.hidden = true;
                var reset = h('button', 'tasbih-reset', L.reset);
                reset.type = 'button';
                reset.hidden = true;
                dot.addEventListener('click', function () {
                    count += 1;
                    num.textContent = String(count);
                    if (navigator.vibrate) navigator.vibrate(15);
                    if (count >= 3) { praise.hidden = false; reset.hidden = false; api.unlock(); }
                });
                reset.addEventListener('click', function () { count = 0; num.textContent = '0'; });
                el.appendChild(dot);
                el.appendChild(praise);
                el.appendChild(reset);
            },
            function (el, L) {
                el.appendChild(h('h3', '', L.t3));
                var ul = h('ul', 'tutorial-tips');
                L.tips.forEach(function (t) { ul.appendChild(h('li', '', t)); });
                el.appendChild(ul);
            }
        ]
    });
})();
