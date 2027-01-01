(function () {
    'use strict';

    // Sharing of completed prayers. When "Prayer sharing" is on in Settings:
    //  * marking one of the five prayers as done tells other people who also have it on,
    //  * and when you open the app you get a small notification about what they completed.
    // It is ON by default (a one-time notice tells people so), and switching it off
    // removes what you shared.
    var KEY = 'prayerSharing';
    var NOTICE_KEY = 'prayerSharingNotice';
    var SEEN_KEY = 'feedLastSeen';
    var NAME_KEY = 'love-popup-name';
    var DEVICE_KEY = 'love-popup-device';
    var PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    var lastCheck = 0;

    function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function enabled() { return get(KEY) !== 'off'; }
    function deviceId() {
        var id = get(DEVICE_KEY);
        if (!id) {
            id = (window.crypto && crypto.randomUUID && crypto.randomUUID()) || String(Date.now()) + Math.random().toString(16).slice(2);
            set(DEVICE_KEY, id);
        }
        return id;
    }
    function post(path, body) {
        return fetch(path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
            keepalive: true
        }).then(function (r) { return r.json().catch(function () { return {}; }); }).catch(function () { return {}; });
    }
    function track(detail) {
        document.dispatchEvent(new CustomEvent('app-track', { detail: { type: 'setting_change', detail: detail } }));
    }

    // --- Settings toggle -------------------------------------------------
    var buttons = document.querySelectorAll('[data-share]');
    function refreshButtons() {
        buttons.forEach(function (b) {
            b.classList.toggle('is-active', (b.dataset.share === 'on') === enabled());
        });
    }
    buttons.forEach(function (b) {
        b.addEventListener('click', function () {
            var on = b.dataset.share === 'on';
            set(KEY, on ? 'on' : 'off');
            if (on) set(SEEN_KEY, new Date().toISOString()); // only show what happens from now on
            refreshButtons();
            post('/api/feed/optin', { deviceId: deviceId(), on: on });
            track('prayer sharing = ' + (on ? 'on' : 'off'));
        });
    });
    refreshButtons();

    // --- Share a prayer when it is marked -------------------------------
    document.addEventListener('app-track', function (e) {
        var d = e.detail;
        if (!d || d.type !== 'prayer_check' || !enabled()) return;
        var m = /^(\d{4}-\d{2}-\d{2}) (\w+) (done|undone)$/.exec(d.detail || '');
        if (!m || PRAYERS.indexOf(m[2]) < 0) return;
        post('/api/feed', { deviceId: deviceId(), name: get(NAME_KEY) || '', date: m[1], key: m[2], done: m[3] === 'done' });
    });

    // --- Show what others completed -------------------------------------
    function t() { return typeof getStrings === 'function' ? getStrings() : {}; }

    function prayerLabel(item) {
        var names = typeof getActivePrayerNames === 'function' ? getActivePrayerNames() : {};
        var isFriday = new Date(item.date + 'T12:00:00').getDay() === 5;
        if (item.key === 'dhuhr' && isFriday && names.jumah) return names.jumah;
        return names[item.key] || item.key;
    }

    function toast(titleText, lines, moreText, actionText, onAction) {
        var S = t();
        var old = document.querySelector('.feed-toast');
        if (old) old.remove();
        var box = document.createElement('div');
        box.className = 'feed-toast';
        box.setAttribute('role', 'status');
        var head = document.createElement('div');
        head.className = 'feed-toast__head';
        var title = document.createElement('strong');
        title.textContent = '\uD83E\uDD32 ' + titleText;
        var close = document.createElement('button');
        close.type = 'button';
        close.className = 'feed-toast__close';
        close.textContent = '\u00D7';
        close.setAttribute('aria-label', S.closeAriaLabel || 'Close');
        head.appendChild(title);
        head.appendChild(close);
        box.appendChild(head);
        lines.forEach(function (text) {
            var line = document.createElement('div');
            line.className = 'feed-toast__line';
            line.textContent = text;
            box.appendChild(line);
        });
        if (moreText) {
            var more = document.createElement('div');
            more.className = 'feed-toast__more';
            more.textContent = moreText;
            box.appendChild(more);
        }
        if (actionText) {
            var act = document.createElement('button');
            act.type = 'button';
            act.className = 'feed-toast__action';
            act.textContent = actionText;
            act.addEventListener('click', function () { clearTimeout(timer); box.remove(); onAction(); });
            box.appendChild(act);
        }
        document.body.appendChild(box);
        var timer = setTimeout(function () { box.remove(); }, actionText ? 20000 : 12000);
        close.addEventListener('click', function () { clearTimeout(timer); box.remove(); });
    }

    function show(items) {
        var S = t();
        toast(
            S.feedTitle,
            items.slice(0, 5).map(function (it) {
                return S.feedLine(it.name || S.feedAnon, prayerLabel(it));
            }),
            items.length > 5 ? S.feedMore(items.length - 5) : ''
        );
    }

    // Sharing is on by default: register this device once (no popup while the app is
    // still in test mode - add a one-time notice here before the app goes public).
    function registerDefaultSharing() {
        if (get(NOTICE_KEY)) return;
        set(NOTICE_KEY, '1');
        if (get(KEY) === 'off') return; // they already chose
        set(KEY, 'on');
        if (!get(SEEN_KEY)) set(SEEN_KEY, new Date().toISOString());
        post('/api/feed/optin', { deviceId: deviceId(), on: true });
    }

    function check() {
        if (!enabled() || document.hidden) return;
        if (Date.now() - lastCheck < 60000) return;
        lastCheck = Date.now();
        fetch('/api/feed?deviceId=' + encodeURIComponent(deviceId()))
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (j) {
                if (!j || !j.items || !j.items.length) return;
                var seen = get(SEEN_KEY) || '';
                var fresh = j.items.filter(function (i) { return i.t > seen; });
                if (!fresh.length) return;
                set(SEEN_KEY, fresh[0].t); // the list is newest first
                show(fresh);
            })
            .catch(function () {});
    }

    // On entering the app (once the splash screen is gone) and when coming back to it.
    var tries = 0;
    var timer = setInterval(function () {
        tries += 1;
        if (!document.getElementById('splash') || tries > 40) {
            clearInterval(timer);
            registerDefaultSharing();
            check();
        }
    }, 500);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
