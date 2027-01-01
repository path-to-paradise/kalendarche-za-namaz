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

    // Each completed prayer gets its own card; the cards stack under the header.
    var AVATAR_COLORS = ['#2e8b57', '#6d5bd0', '#e11d74', '#0d9488', '#d9a520', '#2563eb'];
    var LIFE_MS = 12000;

    function agoText(iso, S) {
        var minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
        return minutes < 1 ? S.feedNow : S.feedAgo(minutes);
    }
    function colorFor(name) {
        var sum = 0;
        for (var i = 0; i < name.length; i++) sum += name.charCodeAt(i);
        return AVATAR_COLORS[sum % AVATAR_COLORS.length];
    }

    function show(items) {
        var S = t();
        var old = document.querySelector('.feed-stack');
        if (old) old.remove();
        var stack = document.createElement('div');
        stack.className = 'feed-stack';
        stack.setAttribute('role', 'status');
        stack.setAttribute('aria-live', 'polite');
        var cards = [];

        function update() {
            if (!stack.querySelector('.feed-card')) stack.remove();
            var all = stack.querySelector('.feed-stack__all');
            if (all) all.hidden = stack.querySelectorAll('.feed-card').length < 2;
        }

        function addCard(it, index) {
            var card = document.createElement('div');
            card.className = 'feed-card';
            card.style.animationDelay = index * 110 + 'ms';
            card.style.setProperty('--life', LIFE_MS + index * 700 + 'ms');

            // Avatar: the first letter of the name ("А" for "Анонимен потребител" when there is no name).
            var avatar = document.createElement('div');
            avatar.className = 'feed-card__avatar';
            var hasName = !!it.name;
            var shownName = it.name || S.feedAnon;
            avatar.style.background = hasName ? colorFor(it.name) : '#94a3b8';
            avatar.textContent = Array.from(shownName)[0].toUpperCase(); // only a letter, never an icon

            var body = document.createElement('div');
            body.className = 'feed-card__body';
            var line = document.createElement('div');
            line.className = 'feed-card__line';
            var who = document.createElement('strong');
            who.textContent = it.name || S.feedAnon;
            line.appendChild(who);
            line.appendChild(document.createTextNode(' ' + S.feedRest(prayerLabel(it))));
            var when = document.createElement('div');
            when.className = 'feed-card__time';
            when.textContent = agoText(it.t, S);
            body.appendChild(line);
            body.appendChild(when);

            var close = document.createElement('button');
            close.type = 'button';
            close.className = 'feed-card__close';
            close.textContent = '\u00D7';
            close.setAttribute('aria-label', S.closeAriaLabel || 'Close');

            var bar = document.createElement('div');
            bar.className = 'feed-card__bar';

            card.appendChild(avatar);
            card.appendChild(body);
            card.appendChild(close);
            card.appendChild(bar);

            var timer = setTimeout(remove, LIFE_MS + index * 700);
            function remove() {
                clearTimeout(timer);
                card.remove();
                update();
            }
            close.addEventListener('click', function (e) { e.stopPropagation(); remove(); });

            // Tap to dismiss, or swipe sideways.
            var startX = null, dx = 0;
            card.addEventListener('pointerdown', function (e) {
                if (e.target === close) return;
                startX = e.clientX;
                dx = 0;
            });
            card.addEventListener('pointermove', function (e) {
                if (startX === null) return;
                dx = e.clientX - startX;
                if (Math.abs(dx) > 6) {
                    card.style.transform = 'translateX(' + dx + 'px)';
                    card.style.opacity = String(Math.max(0.25, 1 - Math.abs(dx) / 220));
                }
            });
            function release() {
                if (startX === null) return;
                var moved = Math.abs(dx);
                startX = null;
                if (moved > 70 || moved <= 6) remove();
                else { card.style.transform = ''; card.style.opacity = ''; }
            }
            card.addEventListener('pointerup', release);
            card.addEventListener('pointercancel', function () { startX = null; card.style.transform = ''; card.style.opacity = ''; });

            stack.appendChild(card);
            cards.push(card);
        }

        var all = document.createElement('button');
        all.type = 'button';
        all.className = 'feed-stack__all';
        all.textContent = S.feedDismissAll;
        all.hidden = true;
        all.addEventListener('click', function () { stack.remove(); });
        stack.appendChild(all);

        var shown = items.slice(0, 5);
        shown.forEach(addCard);
        // Tell the server which notifications this person was just shown (for the admin panel).
        post('/api/event', {
            deviceId: deviceId(),
            name: get(NAME_KEY) || '',
            type: 'notification_seen',
            detail: shown.length + ' shown',
            items: shown.map(function (it) {
                return {
                    name: it.name || '',
                    key: it.key,
                    date: it.date,
                    t: it.t,
                    text: (it.name || S.feedAnon) + ' ' + S.feedRest(prayerLabel(it))
                };
            })
        });
        if (items.length > 5) {
            var more = document.createElement('div');
            more.className = 'feed-stack__more';
            more.textContent = S.feedMore(items.length - 5);
            stack.appendChild(more);
        }
        update();
        document.body.appendChild(stack);
        if (navigator.vibrate) navigator.vibrate(25);
    }

    // Sharing is on by default: register this device once (no popup while the app is
    // still in test mode - add a one-time notice here before the app goes public).
    function registerDefaultSharing() {
        if (get(NOTICE_KEY)) return Promise.resolve();
        set(NOTICE_KEY, '1');
        if (get(KEY) === 'off') return Promise.resolve(); // they already chose
        set(KEY, 'on');
        if (!get(SEEN_KEY)) set(SEEN_KEY, new Date().toISOString());
        return post('/api/feed/optin', { deviceId: deviceId(), on: true });
    }

    function check(retried) {
        if (!enabled() || document.hidden) return;
        if (!retried && Date.now() - lastCheck < 60000) return;
        lastCheck = Date.now();
        fetch('/api/feed?deviceId=' + encodeURIComponent(deviceId()))
            .then(function (r) {
                if (r.status === 403 && !retried) {
                    // The server forgot this device: sign it up again and retry once.
                    return post('/api/feed/optin', { deviceId: deviceId(), on: true }).then(function () { check(true); return null; });
                }
                return r.ok ? r.json() : null;
            })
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
            // Wait for the sign-up to reach the server before asking for the feed.
            registerDefaultSharing().then(function () { check(); });
        }
    }, 500);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
})();
