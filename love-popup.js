(() => {
    // Server that records the answers (server/server.js). Same origin by default.
    const API_URL = '/api/answer';

    const isIphone = /iPhone|iPod/.test(navigator.userAgent);
    if (!isIphone) return;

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
            s.style.animationDelay = Math.random() * 1.2 + 's';
            s.style.animationDuration = 1.8 + Math.random() * 1.2 + 's';
            layer.appendChild(s);
        }
        document.body.appendChild(layer);
        setTimeout(() => layer.remove(), 3000);
    };

    const show = () => {
        const overlay = el('div', 'lp-overlay');
        const box = el('div', 'lp-box');
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        const askQuestion = (name) => {
            box.replaceChildren();
            box.appendChild(el('h2', '', 'Още ли ме обичаш?'));
            const row = el('div', 'lp-row');
            const yes = el('button', 'lp-btn lp-yes', 'Да');
            const no = el('button', 'lp-btn lp-no', 'Не');
            row.append(yes, no);
            box.appendChild(row);

            const answer = (value) => {
                send(value, name);
                overlay.remove();
                rain(value === 'yes' ? '❤️' : '😢');
                if (value === 'yes') {
                    const msg = el('div', 'lp-msg', 'Чакам твоето съобщение');
                    document.body.appendChild(msg);
                    setTimeout(() => msg.remove(), 3000);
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

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', show);
    } else {
        show();
    }
})();
