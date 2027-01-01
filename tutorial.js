(function () {
    'use strict';

    var SEEN_KEY = 'tutorial-prayed-seen';
    var modal = document.getElementById('tutorial-modal');
    var replay = document.getElementById('tutorial-replay');
    if (!modal) return;

    var steps = modal.querySelectorAll('.tutorial-step');
    var dots = modal.querySelectorAll('.tutorial-dots span');
    var back = document.getElementById('tutorial-back');
    var next = document.getElementById('tutorial-next');
    var skip = document.getElementById('tutorial-skip');
    var praise = document.getElementById('tutorial-praise');
    var demoChecks = modal.querySelectorAll('.tut-check');
    var index = 0;
    var practiced = false;

    function markSeen() { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {} }
    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function str() { return typeof getStrings === 'function' ? getStrings() : {}; }

    function show(i) {
        index = i;
        var last = i === steps.length - 1;
        var s = str();
        steps.forEach(function (el, n) { el.hidden = n !== i; });
        dots.forEach(function (d, n) { d.classList.toggle('is-active', n === i); });
        back.hidden = i === 0;
        back.textContent = s.tutBack || 'Back';
        skip.hidden = last;
        skip.textContent = s.tutSkip || 'Skip';
        next.textContent = i === 0 ? (s.tutStart || 'Start') : last ? (s.tutDone || 'Done') : (s.tutNext || 'Next');
        // On the practice step, "Next" unlocks after the first tap on a circle.
        next.disabled = i === 1 && !practiced;
    }

    function open() {
        practiced = false;
        demoChecks.forEach(function (c) { c.classList.remove('is-done'); });
        praise.hidden = true;
        show(0);
        modal.hidden = false;
    }
    function close() {
        markSeen();
        modal.hidden = true;
    }

    // These are practice circles only: they never touch the real prayer marks.
    demoChecks.forEach(function (check) {
        check.addEventListener('click', function () {
            var done = check.classList.toggle('is-done');
            if (done && navigator.vibrate) navigator.vibrate(20);
            if (done && !practiced) {
                practiced = true;
                praise.hidden = false;
                next.disabled = false;
            }
        });
    });
    back.addEventListener('click', function () { if (index > 0) show(index - 1); });
    next.addEventListener('click', function () {
        if (index >= steps.length - 1) close(); else show(index + 1);
    });
    skip.addEventListener('click', close);

    if (replay) {
        replay.addEventListener('click', function () {
            var settings = document.getElementById('settings-modal');
            if (settings) settings.hidden = true;
            open();
        });
    }

    // First launch: wait for the splash, the welcome card and the iPhone popup to finish.
    if (get(SEEN_KEY) === '1') return;
    var tries = 0;
    var timer = setInterval(function () {
        tries += 1;
        var busy =
            document.getElementById('splash') ||
            document.querySelector('.lp-overlay') ||
            get('whatsnew-v2-seen') !== '1' ||
            !document.getElementById('whatsnew-modal').hidden ||
            !document.querySelector('.swiper-slide .prayer-check');
        if (!busy && tries > 2) {
            clearInterval(timer);
            open();
        } else if (tries > 360) {
            clearInterval(timer);
        }
    }, 500);
})();
