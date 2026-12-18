(function () {
    'use strict';

    var COUNT_KEY = 'tasbih-count';
    var SEEN_KEY = 'whatsnew-v2-seen';

    var page = document.getElementById('tasbih-modal');
    var openBtn = document.getElementById('tasbih-button');
    var dot = document.getElementById('tasbih-dot');
    var countEl = document.getElementById('tasbih-count');
    var resetBtn = document.getElementById('tasbih-reset');
    var news = document.getElementById('whatsnew-modal');
    if (!page || !openBtn || !dot || !countEl || !resetBtn) return;

    var count = parseInt(localStorage.getItem(COUNT_KEY), 10) || 0;

    function render() { countEl.textContent = String(count); }
    function save() { try { localStorage.setItem(COUNT_KEY, String(count)); } catch (e) {} }

    function openPage() {
        page.hidden = false;
        if (location.hash !== '#tasbih') history.pushState(null, '', '#tasbih');
    }
    function closePage() {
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
        save();
        render();
        if (navigator.vibrate) navigator.vibrate(15);
    });
    resetBtn.addEventListener('click', function () { count = 0; save(); render(); });
    render();

    // One-time multi-step welcome introducing the new features.
    if (!news) return;
    var slides = news.querySelectorAll('.whatsnew-slide');
    var dots = news.querySelectorAll('.whatsnew-dots span');
    var nextBtn = document.getElementById('whatsnew-next');
    var skipBtn = document.getElementById('whatsnew-skip');
    var index = 0;

    function markSeen() { try { localStorage.setItem(SEEN_KEY, '1'); } catch (e) {} }
    function finish() { markSeen(); news.hidden = true; }
    function show(i) {
        index = i;
        slides.forEach(function (s, n) { s.hidden = n !== i; });
        dots.forEach(function (d, n) { d.classList.toggle('is-active', n === i); });
        var last = i === slides.length - 1;
        var str = typeof getStrings === 'function' ? getStrings() : {};
        nextBtn.textContent = last ? (str.wnDone || 'OK') : (str.wnNext || 'Next');
        skipBtn.hidden = last;
    }
    nextBtn.addEventListener('click', function () {
        if (index >= slides.length - 1) finish(); else show(index + 1);
    });
    skipBtn.addEventListener('click', finish);
    news.querySelector('.modal__close').addEventListener('click', finish);

    var seen = false;
    try { seen = localStorage.getItem(SEEN_KEY) === '1'; } catch (e) {}
    if (!seen) {
        var tries = 0;
        var timer = setInterval(function () {
            tries += 1;
            if (!document.querySelector('.lp-overlay') && tries > 2) {
                clearInterval(timer);
                show(0);
                news.hidden = false;
            } else if (tries > 120) {
                clearInterval(timer);
            }
        }, 500);
    }
})();
