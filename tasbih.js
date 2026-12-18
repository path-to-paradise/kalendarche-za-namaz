(function () {
    'use strict';

    var COUNT_KEY = 'tasbih-count';
    var SEEN_KEY = 'whatsnew-tasbih-seen';

    var modal = document.getElementById('tasbih-modal');
    var openBtn = document.getElementById('tasbih-button');
    var dot = document.getElementById('tasbih-dot');
    var countEl = document.getElementById('tasbih-count');
    var resetBtn = document.getElementById('tasbih-reset');
    var news = document.getElementById('whatsnew-modal');
    if (!modal || !openBtn || !dot || !countEl || !resetBtn) return;

    var count = parseInt(localStorage.getItem(COUNT_KEY), 10) || 0;

    function render() {
        countEl.textContent = String(count);
    }
    function save() {
        try { localStorage.setItem(COUNT_KEY, String(count)); } catch (e) {}
    }
    function close(m) { m.hidden = true; }
    function wireClose(m) {
        var x = m.querySelector('.modal__close');
        if (x) x.addEventListener('click', function () { close(m); });
        m.addEventListener('click', function (e) { if (e.target === m) close(m); });
    }

    openBtn.addEventListener('click', function () { modal.hidden = false; });
    dot.addEventListener('click', function () {
        count += 1;
        save();
        render();
        if (navigator.vibrate) navigator.vibrate(15);
    });
    resetBtn.addEventListener('click', function () {
        count = 0;
        save();
        render();
    });
    wireClose(modal);
    render();

    // One-time welcome that introduces the new features.
    if (news) {
        wireClose(news);
        var ok = document.getElementById('whatsnew-ok');
        function markSeen() { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {} }
        if (ok) ok.addEventListener('click', function () { markSeen(); close(news); });
        news.querySelector('.modal__close').addEventListener('click', markSeen);

        var seen = false;
        try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
        if (!seen) {
            // Wait until the iPhone love popup (if any) is gone so they never stack.
            var tries = 0;
            var timer = setInterval(function () {
                tries += 1;
                if (!document.querySelector('.lp-overlay') && tries > 2) {
                    clearInterval(timer);
                    news.hidden = false;
                } else if (tries > 120) {
                    clearInterval(timer);
                }
            }, 500);
        }
    }
})();
