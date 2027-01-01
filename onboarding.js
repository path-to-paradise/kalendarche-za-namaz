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

    function run() {
        items.sort(function (a, b) { return a.order - b.order; });
        var pending = null;
        for (var i = 0; i < items.length; i++) {
            if (!items[i].isDone()) { pending = items[i]; break; }
        }
        if (!pending) return;
        var tries = 0;
        var timer = setInterval(function () {
            tries += 1;
            var busy =
                document.getElementById('splash') ||
                document.querySelector('.lp-overlay') ||
                document.querySelector('.modal:not([hidden])') ||
                document.querySelector('.tasbih-page:not([hidden])') ||
                !document.querySelector('.swiper-slide .prayer-check');
            if (!busy && tries > 2) {
                clearInterval(timer);
                pending.start();
            } else if (tries > 360) {
                clearInterval(timer);
            }
        }, 500);
    }
    document.addEventListener('DOMContentLoaded', run);

    // Builds a multi-step tutorial modal.
    // cfg: { id, order, version, texts:{bg,en}, steps:[function(el, L, api)], openReal(), replayId }
    // Each step function fills `el`; it may call api.lock() / api.unlock() to
    // hold back the Next button until the person has tried something.
    function createTutorial(cfg) {
        var SEEN_KEY = 'tutorial-' + cfg.id + '-seen';
        var modal, stepEls, dots, backBtn, skipBtn, nextBtn, index = 0, locked = [], L;

        function build() {
            modal = h('div', 'modal');
            modal.id = cfg.id + '-tutorial-modal';
            modal.hidden = true;
            var card = h('div', 'modal__card tutorial-card');
            stepEls = cfg.steps.map(function () {
                var s = h('div', 'tutorial-step');
                card.appendChild(s);
                return s;
            });
            var dotsBox = h('div', 'whatsnew-dots tutorial-dots');
            dots = cfg.steps.map(function () { var d = h('span'); dotsBox.appendChild(d); return d; });
            card.appendChild(dotsBox);
            var actions = h('div', 'whatsnew-actions');
            backBtn = h('button', 'tasbih-reset'); backBtn.type = 'button';
            skipBtn = h('button', 'tasbih-reset'); skipBtn.type = 'button';
            nextBtn = h('button', 'tasbih-reset tasbih-reset--primary'); nextBtn.type = 'button';
            actions.appendChild(backBtn); actions.appendChild(skipBtn); actions.appendChild(nextBtn);
            card.appendChild(actions);
            modal.appendChild(card);
            (document.querySelector('.app-shell') || document.body).appendChild(modal);

            backBtn.addEventListener('click', function () { if (index > 0) show(index - 1); });
            skipBtn.addEventListener('click', function () { finish('skip', false); });
            nextBtn.addEventListener('click', function () {
                if (index >= stepEls.length - 1) finish('done', true); else show(index + 1);
            });
        }

        function apiFor(i) {
            return {
                lock: function () { locked[i] = true; if (index === i) nextBtn.disabled = true; },
                unlock: function () { locked[i] = false; if (index === i) nextBtn.disabled = false; }
            };
        }

        function show(i) {
            index = i;
            var last = i === stepEls.length - 1;
            stepEls.forEach(function (s, n) { s.hidden = n !== i; });
            dots.forEach(function (d, n) { d.classList.toggle('is-active', n === i); });
            backBtn.hidden = i === 0;
            skipBtn.hidden = last;
            nextBtn.textContent = last ? L.open : L.next;
            nextBtn.disabled = !!locked[i];
        }

        function finish(kind, openReal) {
            try { localStorage.setItem(SEEN_KEY, cfg.version); } catch (e) {}
            track(cfg.id + '_tutorial_' + kind, 'v' + cfg.version);
            modal.hidden = true;
            if (openReal && cfg.openReal) cfg.openReal();
        }

        function open() {
            if (!modal) build();
            L = cfg.texts[lang()];
            backBtn.textContent = L.back;
            skipBtn.textContent = L.skip;
            locked = [];
            stepEls.forEach(function (el, i) {
                el.textContent = '';
                cfg.steps[i](el, L, apiFor(i));
            });
            show(0);
            modal.hidden = false;
        }

        if (cfg.replayId) {
            var replay = document.getElementById(cfg.replayId);
            if (replay) {
                replay.addEventListener('click', function () {
                    var settings = document.getElementById('settings-modal');
                    if (settings) settings.hidden = true;
                    open();
                });
            }
        }

        Onboarding.register({
            order: cfg.order,
            isDone: function () { return get(SEEN_KEY) === cfg.version; },
            start: open
        });
    }

    var Onboarding = {
        register: function (item) { items.push(item); },
        createTutorial: createTutorial,
        h: h
    };
    window.Onboarding = Onboarding;
})();
