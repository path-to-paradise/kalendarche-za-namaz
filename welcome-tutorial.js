(function () {
    'use strict';
    if (!window.Onboarding) return;
    var h = Onboarding.h;

    var texts = {
        bg: {
            title: 'Добре дошли!', text: 'Ето какво има в приложението:',
            items: [['\uD83D\uDCFF', 'Тесбих'], ['\uD83D\uDCC5', 'Ислямски дни'], ['\uD83E\uDDED', 'Кибла'], ['\u2699\uFE0F', 'Настройки']],
            hint: 'Иконите са под избора на град.',
            skip: 'Пропусни', primary: 'Разбрах'
        },
        en: {
            title: 'Welcome!', text: 'Here is what you will find in the app:',
            items: [['\uD83D\uDCFF', 'Tasbih'], ['\uD83D\uDCC5', 'Islamic days'], ['\uD83E\uDDED', 'Qibla'], ['\u2699\uFE0F', 'Settings']],
            hint: 'The icons are under the city selector.',
            skip: 'Skip', primary: 'Got it'
        }
    };

    Onboarding.createTutorial({
        id: 'welcome', order: 1, version: '1', texts: texts,
        seenKey: 'whatsnew-v3-seen', track: false,
        render: function (el, L) {
            el.appendChild(h('div', 'whatsnew-emoji', '\uD83D\uDD4C'));
            el.appendChild(h('h3', '', L.title));
            el.appendChild(h('p', '', L.text));
            var grid = h('div', 'intro-grid');
            L.items.forEach(function (it) {
                var cell = h('div', 'intro-item');
                cell.appendChild(h('div', 'intro-item__emoji', it[0]));
                cell.appendChild(h('div', 'intro-item__label', it[1]));
                grid.appendChild(cell);
            });
            el.appendChild(grid);
            el.appendChild(h('p', 'tutorial-note', L.hint));
        }
    });
})();
