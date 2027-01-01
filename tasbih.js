(function () {
    'use strict';

    var COUNT_KEY = 'tasbih-count';
    var page = document.getElementById('tasbih-modal');
    var openBtn = document.getElementById('tasbih-button');
    var dot = document.getElementById('tasbih-dot');
    var countEl = document.getElementById('tasbih-count');
    var resetBtn = document.getElementById('tasbih-reset');
    if (!page || !openBtn || !dot || !countEl || !resetBtn) return;

    var count = parseInt(localStorage.getItem(COUNT_KEY), 10) || 0;

    function render() { countEl.textContent = String(count); }
    function save() { try { localStorage.setItem(COUNT_KEY, String(count)); } catch (e) {} }

    var taps = 0, idleTimer = null;
    function track(type, detail) {
        document.dispatchEvent(new CustomEvent('app-track', { detail: { type: type, detail: detail || '' } }));
    }
    // Sends one summary per counting session (after a pause, or on leaving the page).
    function flushTaps() {
        clearTimeout(idleTimer);
        if (taps > 0) {
            track('tasbih_count', '+' + taps + ' taps, total ' + count);
            taps = 0;
        }
    }

    function openPage() {
        track('tasbih_open', 'count ' + count);
        page.hidden = false;
        if (location.hash !== '#tasbih') history.pushState(null, '', '#tasbih');
    }
    function closePage() {
        flushTaps();
        page.hidden = true;
        if (location.hash === '#tasbih') history.back();
    }
    openBtn.addEventListener('click', openPage);
    page.querySelector('.tasbih-back').addEventListener('click', closePage);
    window.addEventListener('popstate', function () {
        page.hidden = location.hash !== '#tasbih';
    });
    if (location.hash === '#tasbih') page.hidden = false;

    dot.addEventListener('click', function () {
        count += 1;
        taps += 1;
        clearTimeout(idleTimer);
        idleTimer = setTimeout(flushTaps, 4000);
        save();
        render();
        if (navigator.vibrate) navigator.vibrate(15);
    });
    resetBtn.addEventListener('click', function () {
        flushTaps();
        track('tasbih_reset', 'was ' + count);
        count = 0;
        save();
        render();
    });
    document.addEventListener('visibilitychange', function () { if (document.hidden) flushTaps(); });
    render();
})();
