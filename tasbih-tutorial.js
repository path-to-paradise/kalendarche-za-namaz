(function () {
    'use strict';
    if (!window.Onboarding) return;
    var h = Onboarding.h;

    var texts = {
        bg: {
            title: 'Тесбих', text: 'Докосни кръга, за да броиш. Опитай:', reset: 'Нулиране',
            note: 'Броят се пази и можеш да го нулираш.',
            skip: 'Пропусни', primary: 'Отвори тесбиха'
        },
        en: {
            title: 'Tasbih', text: 'Tap the circle to count. Try it:', reset: 'Reset',
            note: 'Your count is saved and you can reset it.',
            skip: 'Skip', primary: 'Open the tasbih'
        }
    };

    Onboarding.createTutorial({
        id: 'tasbih', order: 3, version: '1', texts: texts, replayId: 'tasbih-tutorial-replay',
        openReal: function () { var b = document.getElementById('tasbih-button'); if (b) b.click(); },
        render: function (el, L) {
            el.appendChild(h('div', 'whatsnew-emoji', '\uD83D\uDCFF'));
            el.appendChild(h('h3', '', L.title));
            el.appendChild(h('p', '', L.text));
            // Practice only: this counter is not the real tasbih count.
            var count = 0;
            var dot = h('button', 'tut-dot');
            dot.type = 'button';
            var num = h('span', 'tut-dot__num', '0');
            dot.appendChild(num);
            dot.addEventListener('click', function () {
                count += 1;
                num.textContent = String(count);
                if (navigator.vibrate) navigator.vibrate(15);
            });
            el.appendChild(dot);
            var reset = h('button', 'tasbih-reset', L.reset);
            reset.type = 'button';
            reset.addEventListener('click', function () { count = 0; num.textContent = '0'; });
            el.appendChild(reset);
            el.appendChild(h('p', 'tutorial-note', L.note));
        }
    });
})();
