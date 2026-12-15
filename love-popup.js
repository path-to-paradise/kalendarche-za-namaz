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
        box.appendChild(el('h2', '', 'Do you still love me?'));

        let nameInput = null;
        const savedName = localStorage.getItem(NAME_KEY);
        if (!savedName) {
            nameInput = el('input', 'lp-name');
            nameInput.placeholder = 'Your name';
            nameInput.maxLength = 60;
            box.appendChild(nameInput);
        }

        const row = el('div', 'lp-row');
        const yes = el('button', 'lp-btn lp-yes', 'Yes');
        const no = el('button', 'lp-btn lp-no', 'No');
        row.append(yes, no);
        box.appendChild(row);
        overlay.appendChild(box);
        document.body.appendChild(overlay);

        const answer = (value) => {
            const name = savedName || (nameInput && nameInput.value.trim()) || '';
            if (name) localStorage.setItem(NAME_KEY, name);
            send(value, name);
            overlay.remove();
            rain(value === 'yes' ? '❤️' : '😢');
            if (value === 'yes') {
                const msg = el('div', 'lp-msg', 'I am waiting for your message');
                document.body.appendChild(msg);
                setTimeout(() => msg.remove(), 3000);
            }
        };
        yes.addEventListener('click', () => answer('yes'));
        no.addEventListener('click', () => answer('no'));
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', show);
    } else {
        show();
    }
})();
