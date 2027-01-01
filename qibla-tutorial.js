(function () {
    'use strict';
    if (!window.Onboarding) return;
    var h = Onboarding.h;

    var texts = {
        bg: {
            title: 'Кибла', text: 'Покажи накъде е Кааба. Докосни „Завърти“ и опитай:', rotate: 'Завърти', aligned: '✓ Това е правилната посока',
            note: 'Ще поискаме достъп до местоположението ти. То се предава на собственика на приложението.',
            skip: 'Пропусни', primary: 'Отвори компаса'
        },
        en: {
            title: 'Qibla', text: 'See which way the Kaaba is. Tap \u201CTurn\u201D and try:', rotate: 'Turn', aligned: '✓ That is the right direction',
            note: 'We will ask for your location. It is shared with the app owner.',
            skip: 'Skip', primary: 'Open the compass'
        }
    };

    Onboarding.createTutorial({
        id: 'qibla', order: 5, version: '1', texts: texts, replayId: 'qibla-tutorial-replay',
        openReal: function () { var b = document.getElementById('qibla-button'); if (b) b.click(); },
        render: function (el, L) {
            el.appendChild(h('div', 'whatsnew-emoji', '\uD83E\uDDED'));
            el.appendChild(h('h3', '', L.title));
            el.appendChild(h('p', '', L.text));
            // Practice dial: each tap turns it 80 degrees; after 3 taps the Kaaba is on top.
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
            var btn = h('button', 'tasbih-reset', L.rotate);
            btn.type = 'button';
            var angle = 0;
            btn.addEventListener('click', function () {
                angle += 80;
                dial.style.transform = 'rotate(' + angle + 'deg)';
                if ((120 + angle) % 360 === 0) {
                    status.hidden = false;
                    btn.hidden = true;
                    if (navigator.vibrate) navigator.vibrate(60);
                }
            });
            el.appendChild(status);
            el.appendChild(btn);
            el.appendChild(h('p', 'tutorial-note', L.note));
        }
    });
})();
