(() => {
    // Server that records the answers (server/server.js). Same origin by default.
    const API_URL = '/api/answer';

    const isIphone = /iPhone|iPod/.test(navigator.userAgent);
    if (!isIphone) return;

    const SHOW_MS = 5500; // how long the hearts / sad faces / message stay on screen
    const ENABLED_KEY = 'love-popup-enabled'; // 'off' disables the popup (Settings -> Welcome message)
    const isEnabled = () => localStorage.getItem(ENABLED_KEY) !== 'off';

    // Settings toggle (only shown on iPhone, where the popup exists)
    const setupToggle = () => {
        const wrap = document.querySelector('#intro-setting');
        if (!wrap) return;
        wrap.hidden = false;
        const buttons = wrap.querySelectorAll('[data-intro]');
        const refresh = () =>
            buttons.forEach((b) =>
                b.classList.toggle('is-active', (b.dataset.intro === 'on') === isEnabled())
            );
        buttons.forEach((b) =>
            b.addEventListener('click', async () => {
                if (b.dataset.intro === 'off') {
                    // Turning it OFF needs 3 confirmations; "back" on any of them keeps it on.
                    const bg = localStorage.getItem('appLanguage') !== 'en';
                    const ok = bg
                        ? await confirmAll(
                              [
                                  'Наистина ли искаш да изключиш началното съобщение?',
                                  'Сигурен ли си? Ще ми е мъчно, ако го изключиш 🥺',
                                  'Последен шанс: наистина ли искаш да го изключиш?'
                              ],
                              'Да, изключи',
                              'Назад'
                          )
                        : await confirmAll(
                              [
                                  'Do you really want to turn off the welcome message?',
                                  'Are you sure? I will be sad if you turn it off 🥺',
                                  'Last chance: do you really want to turn it off?'
                              ],
                              'Yes, turn off',
                              'Back'
                          );
                    if (!ok) {
                        refresh();
                        return;
                    }
                }
                localStorage.setItem(ENABLED_KEY, b.dataset.intro === 'on' ? 'on' : 'off');
                refresh();
            })
        );
        refresh();
    };

    // In-app confirmation card in the same style as the popup. Resolves true only
    // when the person taps the confirm button; "back" (or anything else) resolves false.
    const confirmCard = (text, yesLabel, backLabel) =>
        new Promise((resolve) => {
            const overlay = el('div', 'lp-overlay');
            const box = el('div', 'lp-box');
            box.appendChild(el('h2', '', text));
            const row = el('div', 'lp-row');
            const back = el('button', 'lp-btn lp-yes', backLabel);
            const yes = el('button', 'lp-btn lp-no', yesLabel);
            row.append(yes, back);
            box.appendChild(row);
            overlay.appendChild(box);
            document.body.appendChild(overlay);
            const done = (value) => {
                overlay.remove();
                resolve(value);
            };
            yes.addEventListener('click', () => done(true));
            back.addEventListener('click', () => done(false));
        });

    // Runs the questions one after another; stops at the first "back".
    const confirmAll = async (questions, yesLabel, backLabel) => {
        for (const q of questions) {
            if (!(await confirmCard(q, yesLabel, backLabel))) return false;
        }
        return true;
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

    const send = (answer, name, note) => {
        const body = JSON.stringify({
            answer,
            note: note || '',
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

    // Fireworks of hearts exploding from the middle of the screen.
    const burst = () => {
        const layer = el('div', 'lp-rain lp-burst');
        const emojis = ['❤️', '💖', '💕', '💘', '😍', '🥰', '💞', '✨', '♾️'];
        for (let wave = 0; wave < 3; wave++) {
            for (let i = 0; i < 24; i++) {
                const s = el('span', 'lp-spark', emojis[Math.floor(Math.random() * emojis.length)]);
                const angle = Math.random() * Math.PI * 2;
                const dist = 90 + Math.random() * Math.max(window.innerWidth, 360) * 0.75;
                s.style.setProperty('--dx', Math.cos(angle) * dist + 'px');
                s.style.setProperty('--dy', Math.sin(angle) * dist + 'px');
                s.style.fontSize = 22 + Math.random() * 34 + 'px';
                s.style.animationDelay = wave * 1.3 + Math.random() * 0.4 + 's';
                layer.appendChild(s);
            }
        }
        document.body.appendChild(layer);
        setTimeout(() => layer.remove(), SHOW_MS + 1500);
    };

    const showInfinite = () => {
        const card = el('div', 'lp-msg lp-love-msg');
        card.appendChild(el('div', 'lp-inf', '♾️❤️'));
        card.appendChild(el('div', 'lp-big', 'Обичам те безкрайно'));
        card.appendChild(
            el('div', 'lp-small', 'Повече от звездите в небето и всички молитви на света ✨')
        );
        card.appendChild(el('div', 'lp-small', 'Пиши ми, да ми го кажеш, сърцето ми те чака ❤️'));
        document.body.appendChild(card);
        setTimeout(() => card.remove(), SHOW_MS + 1500);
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
            const love = el('button', 'lp-btn lp-love', 'Обичам те безкрайно ♾️❤️');
            box.appendChild(love);
            love.addEventListener('click', () => {
                send('yes', name, 'infinite');
                overlay.remove();
                burst();
                showInfinite();
            });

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
            no.addEventListener('click', async () => {
                // "No" needs 3 confirmations; "back" on any of them returns to the question.
                overlay.style.display = 'none';
                const ok = await confirmAll(
                    [
                        'Наистина ли отговаряш „Не“?',
                        'Сигурен ли си? Помисли още веднъж 🥺',
                        'Последен шанс: наистина ли е „Не“?'
                    ],
                    'Да, „Не“',
                    'Назад'
                );
                overlay.style.display = '';
                if (ok) answer('no');
            });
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

    const start = () => {
        setupToggle();
        if (isEnabled()) show();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();
