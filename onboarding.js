(function () {
    'use strict';

    // Runs ONE onboarding item per app open, in `order`: the first item that
    // is not done yet at load time. Everything else waits for a later open, so
    // people never get several tutorials at once.
    var items = [];

    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function lang() { return (typeof getLanguage === 'function' ? getLanguage() : 'bg') === 'en' ? 'en' : 'bg'; }
    function h(tag, cls, text) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        if (text !== undefined) n.textContent = text;
        return n;
    }
    function track(type, detail) {
        document.dispatchEvent(new CustomEvent('app-track', { detail: { type: type, detail: detail || '' } }));
    }

    // The admin can queue a tutorial for a person. The server tells the app on startup
    // (see trackVisit in love-popup.js) and the matching "seen" flag is cleared here, so
    // the tutorial becomes pending again. We wait a few seconds for that answer.
    var keys = {};
    var waitingForServer = true;
    setTimeout(function () { waitingForServer = false; }, 4000);

    function applyServerTutorials(ids) {
        (ids || []).forEach(function (id) {
            if (keys[id]) { try { localStorage.removeItem(keys[id]); } catch (e) {} }
        });
        waitingForServer = false;
    }

    function run() {
        items.sort(function (a, b) { return a.order - b.order; });
        var tries = 0;
        var timer = setInterval(function () {
            tries += 1;
            var busy =
                waitingForServer ||
                document.getElementById('splash') ||
                document.querySelector('.lp-overlay') ||
                document.querySelector('.modal:not([hidden])') ||
                document.querySelector('.tasbih-page:not([hidden])') ||
                !document.querySelector('.swiper-slide .prayer-check');
            if (!busy && tries > 2) {
                clearInterval(timer);
                // Pick at start time: the first item that is not done yet.
                for (var i = 0; i < items.length; i++) {
                    if (!items[i].isDone()) { items[i].start(); break; }
                }
            } else if (tries > 360) {
                clearInterval(timer);
            }
        }, 500);
    }
    document.addEventListener('DOMContentLoaded', run);

    // A tutorial is ONE short card: a title, one sentence, an optional "try it" toy,
    // and two buttons. It can always be skipped (Skip button or the X).
    // cfg: { id, order, version, texts:{bg,en}, render(el, L), openReal(),
    //        seenKey, eventBase, track }
    // texts.<lang> needs: skip, primary (+ whatever render() uses).
    function createTutorial(cfg) {
        var SEEN_KEY = cfg.seenKey || 'tutorial-' + cfg.id + '-seen';
        keys[cfg.id] = SEEN_KEY;
        var eventBase = cfg.eventBase || cfg.id + '_tutorial';
        var modal, body, closeBtn, skipBtn, primaryBtn, L;

        function build() {
            modal = h('div', 'modal');
            modal.id = cfg.id + '-tutorial-modal';
            modal.hidden = true;
            var card = h('div', 'modal__card tutorial-card');
            closeBtn = h('button', 'modal__close', '\u00D7');
            closeBtn.type = 'button';
            body = h('div', 'tutorial-step');
            var actions = h('div', 'whatsnew-actions');
            skipBtn = h('button', 'tasbih-reset');
            skipBtn.type = 'button';
            primaryBtn = h('button', 'tasbih-reset tasbih-reset--primary');
            primaryBtn.type = 'button';
            actions.appendChild(skipBtn);
            actions.appendChild(primaryBtn);
            card.appendChild(closeBtn);
            card.appendChild(body);
            card.appendChild(actions);
            modal.appendChild(card);
            (document.querySelector('.app-shell') || document.body).appendChild(modal);

            closeBtn.addEventListener('click', function () { finish('skip', false); });
            skipBtn.addEventListener('click', function () { finish('skip', false); });
            primaryBtn.addEventListener('click', function () { finish('done', true); });
        }

        function finish(kind, openReal) {
            try { localStorage.setItem(SEEN_KEY, cfg.version); } catch (e) {}
            if (cfg.track !== false) track(eventBase + '_' + kind, 'v' + cfg.version);
            modal.hidden = true;
            if (openReal && cfg.openReal) cfg.openReal();
        }

        function open() {
            if (!modal) build();
            L = cfg.texts[lang()];
            body.textContent = '';
            cfg.render(body, L);
            skipBtn.textContent = L.skip;
            primaryBtn.textContent = L.primary;
            closeBtn.setAttribute('aria-label', L.skip);
            modal.hidden = false;
        }

        Onboarding.register({
            order: cfg.order,
            isDone: function () { return get(SEEN_KEY) === cfg.version; },
            start: open
        });
    }

    var Onboarding = {
        register: function (item) { items.push(item); },
        applyServerTutorials: applyServerTutorials,
        createTutorial: createTutorial,
        h: h
    };
    window.Onboarding = Onboarding;
})();
