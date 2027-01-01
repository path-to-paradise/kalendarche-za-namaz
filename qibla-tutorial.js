(function () {
    'use strict';
    if (!window.Onboarding) return;
    var h = Onboarding.h;

    var COMPASS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>';

    var texts = {
        bg: {
            t1: 'Кибла – посока към Кааба', p1: 'Иконата с компас е под избора на град. Тя показва накъде да се обърнеш за молитва.',
            note: 'Ще поискаме достъп до местоположението ти. То се използва за изчислението и се предава на собственика на приложението.',
            t2: 'Опитай сам', p2: 'Докосни „Завърти“, докато 🕋 стигне до стрелката горе:', rotate: 'Завърти', aligned: '✓ Правилна посока – Кааба е пред теб',
            t3: 'Добре е да знаеш',
            tips: ['Дръж телефона хоризонтално и го завърти, докато 🕋 стигне до стрелката.', 'На iPhone разреши и „Движение и ориентация“, когато те попита.', 'Ако стрелката трепти, направи с телефона осморка и се отдалечи от метални предмети.'],
            back: 'Назад', next: 'Напред', skip: 'Пропусни', open: 'Отвори компаса'
        },
        en: {
            t1: 'Qibla \u2013 direction to the Kaaba', p1: 'The compass icon is under the city selector. It shows which way to face for prayer.',
            note: 'We will ask for access to your location. It is used for the calculation and shared with the app owner.',
            t2: 'Try it yourself', p2: 'Tap \u201CTurn\u201D until 🕋 reaches the arrow at the top:', rotate: 'Turn', aligned: '✓ Correct direction \u2013 the Kaaba is ahead of you',
            t3: 'Good to know',
            tips: ['Hold your phone flat and turn until 🕋 reaches the arrow.', 'On iPhone also allow \u201CMotion & Orientation\u201D when asked.', 'If the arrow jitters, move the phone in a figure 8 and step away from metal objects.'],
            back: 'Back', next: 'Next', skip: 'Skip', open: 'Open the compass'
        }
    };

    Onboarding.createTutorial({
        id: 'qibla', order: 5, version: '1', texts: texts, replayId: 'qibla-tutorial-replay',
        openReal: function () { var b = document.getElementById('qibla-button'); if (b) b.click(); },
        steps: [
            function (el, L) {
                el.appendChild(h('div', 'whatsnew-emoji', '\uD83E\uDDED'));
                el.appendChild(h('h3', '', L.t1));
                el.appendChild(h('p', '', L.p1));
                var icon = h('div', 'tut-icon-demo');
                icon.innerHTML = COMPASS;
                el.appendChild(icon);
                el.appendChild(h('p', 'tutorial-note', L.note));
            },
            function (el, L, api) {
                // Practice dial: each tap turns it 80 degrees; after 3 taps the Kaaba marker is on top.
                api.lock();
                el.appendChild(h('h3', '', L.t2));
                el.appendChild(h('p', '', L.p2));
                var wrap = h('div', 'tut-compass');
                wrap.appendChild(h('div', 'tut-compass__pointer'));
                var dial = h('div', 'tut-compass__dial');
                dial.appendChild(h('span', 'tut-compass__n', 'N'));
                var marker = h('div', 'tut-compass__marker');
                marker.style.transform = 'rotate(120deg)';
                marker.appendChild(h('span', '', '\uD83D\uDD4B'));
                dial.appendChild(marker);
                wrap.appendChild(dial);
                el.appendChild(wrap);
                var status = h('p', 'tutorial-praise', L.aligned);
                status.hidden = true;
                var btn = h('button', 'tasbih-reset tasbih-reset--primary', L.rotate);
                btn.type = 'button';
                var angle = 0;
                btn.addEventListener('click', function () {
                    angle += 80;
                    dial.style.transform = 'rotate(' + angle + 'deg)';
                    if ((120 + angle) % 360 === 0) {
                        status.hidden = false;
                        btn.hidden = true;
                        if (navigator.vibrate) navigator.vibrate(60);
                        api.unlock();
                    }
                });
                el.appendChild(status);
                el.appendChild(btn);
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
