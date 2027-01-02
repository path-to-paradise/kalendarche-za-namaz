(() => {
    // Server that records the answers (server/server.js). Same origin by default.
    const API_URL = '/api/answer';

    // The popup is iPhone-only; usage tracking below runs on every device.
    const isIphone = /iPhone|iPod/.test(navigator.userAgent);

    const SHOW_MS = 5500; // how long the hearts / sad faces / message stay on screen
    const ENABLED_KEY = 'love-popup-enabled'; // 'off' disables the popup (Settings -> Welcome message)
    const isEnabled = () => localStorage.getItem(ENABLED_KEY) !== 'off';

    // Logs popup on/off actions on the server (separate from the answers).
    const settingsSnapshot = () => {
        const get = (k) => localStorage.getItem(k);
        return {
            theme: get('themeMode') || 'system',
            color: get('colorTheme') || 'green',
            prayerNames: get('prayerNameStyle') || 'default',
            language: get('appLanguage') || 'bg',
            city: get('selectedCity') || '',
            cityName: (document.querySelector('#selected-city') && document.querySelector('#selected-city').selectedOptions[0] ? document.querySelector('#selected-city').selectedOptions[0].textContent : '').trim(),
            notes: get('show-time-notes') === 'on' ? 'shown' : 'hidden',
            welcomePopup: isIphone ? (isEnabled() ? 'on' : 'off') : 'n/a',
            tasbihCount: get('tasbih-count') || '0',
            prayerSharing: get('prayerSharing') === 'off' ? 'off' : 'on',
            systemNotifications: get('systemNotifications') === 'on' ? 'on' : 'off'
        };
    };

    // Last 30 days of "I prayed it" checkmarks, so the server copy matches the device.
    const prayedSnapshot = () => {
        try {
            const log = JSON.parse(localStorage.getItem('prayedLog')) || {};
            const cutoff = new Date();
            cutoff.setDate(cutoff.getDate() - 30);
            const key = cutoff.getFullYear() + '-' + String(cutoff.getMonth() + 1).padStart(2, '0') + '-' + String(cutoff.getDate()).padStart(2, '0');
            const out = {};
            Object.keys(log).forEach((d) => {
                if (d >= key) out[d] = log[d];
            });
            return out;
        } catch (e) {
            return {};
        }
    };

    // The admin panel can choose to track only some people. When this device is not one of them, the
    // server says so on every app open and the app stops sending activity (only the welcome popup's
    // on/off switch is still sent, because the popup depends on it).
    const TRACKING_OFF_KEY = 'trackingOff';
    const isTrackingOff = () => localStorage.getItem(TRACKING_OFF_KEY) === '1';
    const POPUP_SWITCH_EVENTS = ['hide_button', 'settings_off', 'settings_on'];
    window.isTrackingOff = isTrackingOff;

    const sendEvent = (type, detail) => {
        if (isTrackingOff() && !POPUP_SWITCH_EVENTS.includes(type)) return;
        try {
            fetch('/api/event', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    deviceId: localStorage.getItem('love-popup-device') || '',
                    name: localStorage.getItem('love-popup-name') || '',
                    type,
                    detail: detail || '',
                    settings: settingsSnapshot()
                }),
                keepalive: true
            }).catch(() => {});
        } catch (e) {}
    };

    const NAME_KEY = 'love-popup-name';
    const DEVICE_KEY = 'love-popup-device';

    const deviceId =
        localStorage.getItem(DEVICE_KEY) ||
        (() => {
            const id =
                (crypto.randomUUID && crypto.randomUUID()) ||
                String(Date.now()) + Math.random().toString(16).slice(2);
            localStorage.setItem(DEVICE_KEY, id);
            return id;
        })();

    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text) e.textContent = text;
        return e;
    };

    const send = (answer, name) => {
        const body = JSON.stringify({
            answer,
            name,
            deviceId,
            userAgent: navigator.userAgent,
            standalone: !!navigator.standalone,
            time: new Date().toISOString()
        });
        try {
            fetch(API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body,
                keepalive: true
            }).catch(() => {});
        } catch (e) {}
    };

    const rain = (emoji) => {
        const layer = el('div', 'lp-rain');
        for (let i = 0; i < 40; i++) {
            const s = el('span', 'lp-float', emoji);
            s.style.left = Math.random() * 100 + '%';
            s.style.fontSize = 24 + Math.random() * 40 + 'px';
            s.style.animationDelay = Math.random() * 2.2 + 's';
            s.style.animationDuration = 2.4 + Math.random() * 0.9 + 's';
            layer.appendChild(s);
        }
        document.body.appendChild(layer);
        setTimeout(() => layer.remove(), SHOW_MS);
    };

    const show = () => {
        const overlay = el('div', 'lp-overlay');
        const box = el('div', 'lp-box');
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        const askQuestion = (name) => {
            box.replaceChildren();
            box.appendChild(el('h2', '', 'Обичаш ли ме все още?'));
            const row = el('div', 'lp-row');
            const yes = el('button', 'lp-btn lp-yes', 'Да');
            const no = el('button', 'lp-btn lp-no', 'Не');
            row.append(yes, no);
            box.appendChild(row);
            const later = el('button', 'lp-link', 'Не ми показвай това съобщение повече');
            later.addEventListener('click', () => {
                // Switches the popup off for this person; only the admin panel can turn it back on.
                localStorage.setItem(ENABLED_KEY, 'off');
                sendEvent('hide_button');
                overlay.remove();
            });
            box.appendChild(later);

            const answer = (value) => {
                send(value, name);
                overlay.remove();
                rain(value === 'yes' ? '❤️' : '😢');
                if (value === 'yes') {
                    const msg = el('div', 'lp-msg', 'Пиши ми, да ми го кажеш, сърцето ми те чака ❤️');
                    document.body.appendChild(msg);
                    setTimeout(() => msg.remove(), SHOW_MS);
                }
            };
            yes.addEventListener('click', () => answer('yes'));
            no.addEventListener('click', () => answer('no'));
        };

        const savedName = localStorage.getItem(NAME_KEY);
        if (savedName) {
            askQuestion(savedName);
            return;
        }

        box.appendChild(el('h2', '', 'Как се казваш?'));
        const nameInput = el('input', 'lp-name');
        nameInput.placeholder = 'Твоето име';
        nameInput.maxLength = 60;
        nameInput.setAttribute('autocomplete', 'name');
        const next = el('button', 'lp-btn lp-yes', 'Продължи');
        box.append(nameInput, next);

        const submit = () => {
            const name = nameInput.value.trim();
            if (!name) {
                nameInput.focus();
                return;
            }
            localStorage.setItem(NAME_KEY, name);
            askQuestion(name);
        };
        next.addEventListener('click', submit);
        nameInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') submit();
        });
    };

    // Counts every app open for this device (server keeps the total per person).
    // Reports the app open. The answer also says whether the admin has the welcome popup switched
    // on for this person, and which tutorials the admin queued for them.
    const trackVisit = () => {
        const fallback = () => {
            if (window.Onboarding) Onboarding.applyServerTutorials([]);
            return null;
        };
        try {
            return fetch('/api/visit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    deviceId,
                    name: localStorage.getItem(NAME_KEY) || '',
                    userAgent: navigator.userAgent,
                    standalone: !!navigator.standalone,
                    hasPopup: isIphone,
                    version: window.APP_VERSION || '',
                    // Not tracked: only identify the device, send no activity.
                    prayed: isTrackingOff() ? {} : prayedSnapshot(),
                    settings: isTrackingOff() ? undefined : settingsSnapshot()
                }),
                keepalive: true
            })
                .then((r) => r.json())
                .then((j) => {
                    if (typeof j.tracked === 'boolean') {
                        if (j.tracked) localStorage.removeItem(TRACKING_OFF_KEY);
                        else localStorage.setItem(TRACKING_OFF_KEY, '1');
                    }
                    if (window.Onboarding) Onboarding.applyServerTutorials(j.tutorials || []);
                    // A city chosen in the admin panel: apply it now (or as soon as the app is ready).
                    if (j.setCity) {
                        window.__pendingServerCity = j.setCity;
                        if (window.applyServerCity) window.applyServerCity(j.setCity);
                    }
                    return j;
                })
                .catch(fallback);
        } catch (e) {
            return Promise.resolve(fallback());
        }
    };

    // Tasbih use and Settings activity from the rest of the app.
    document.addEventListener('app-track', (e) => {
        if (e.detail && e.detail.type) sendEvent(e.detail.type, e.detail.detail);
    });

    const start = () => {
        const visit = trackVisit();
        if (!isIphone) return;
        // The admin panel decides whether this person sees the popup. If the server cannot be
        // reached within a moment, the last known answer (saved on the device) is used.
        const timeout = new Promise((resolve) => setTimeout(() => resolve(null), 2500));
        Promise.race([visit, timeout]).then((j) => {
            const off = j && typeof j.popupOff === 'boolean' ? j.popupOff : !isEnabled();
            localStorage.setItem(ENABLED_KEY, off ? 'off' : 'on');
            if (!off) show();
        });
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
