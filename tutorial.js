(function () {
    'use strict';

    var SEEN_KEY = 'tutorial-prayed-seen';
    // Bump this number to show the tutorial again to EVERYONE, as if nobody had
    // finished it (devices store the version they completed).
    var TUTORIAL_VERSION = '2';
    var modal = document.getElementById('tutorial-modal');
    var check = document.getElementById('tutorial-check');
    var skip = document.getElementById('tutorial-skip');
    var done = document.getElementById('tutorial-done');
    var replay = document.getElementById('tutorial-replay');
    if (!modal || !check) return;

    var step1 = modal.querySelector('[data-step="1"]');
    var step2 = modal.querySelector('[data-step="2"]');

    function markSeen(type) {
        try { localStorage.setItem(SEEN_KEY, TUTORIAL_VERSION); } catch (e) {}
        // Logged for the admin panel: finished (tapped Done) or skipped.
        document.dispatchEvent(new CustomEvent('app-track', { detail: { type: type, detail: 'v' + TUTORIAL_VERSION } }));
    }
    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

    function open() {
        check.classList.remove('is-done');
        step1.hidden = false;
        step2.hidden = true;
        modal.hidden = false;
    }
    function close(type) {
        markSeen(type);
        modal.hidden = true;
    }

    // This is a practice circle only: it never touches the real prayer marks.
    check.addEventListener('click', function () {
        if (step2.hidden) {
            check.classList.add('is-done');
            if (navigator.vibrate) navigator.vibrate(20);
            setTimeout(function () { step1.hidden = true; step2.hidden = false; }, 700);
        }
    });
    skip.addEventListener('click', function () { close('tutorial_skip'); });
    done.addEventListener('click', function () { close('tutorial_done'); });

    if (replay) {
        replay.addEventListener('click', function () {
            var settings = document.getElementById('settings-modal');
            if (settings) settings.hidden = true;
            open();
        });
    }

    // Shown by the onboarding scheduler (onboarding.js): one screen per app open.
    if (window.Onboarding) {
        Onboarding.register({
            order: 2,
            isDone: function () { return get(SEEN_KEY) === TUTORIAL_VERSION; },
            start: open
        });
    }
})();
