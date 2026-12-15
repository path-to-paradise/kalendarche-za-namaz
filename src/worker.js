// Worker entry: handles /api/* and lets everything else fall through to static assets.
// Bindings: ANSWERS (KV namespace). Secrets: ADMIN_USER, ADMIN_PASSWORD.
export default {
    async fetch(request, env) {
        const url = new URL(request.url);

        if (url.pathname === '/api/answer' && request.method === 'POST') {
            let b;
            try {
                b = await request.json();
            } catch (e) {
                return new Response('bad request', { status: 400 });
            }
            if (b.answer !== 'yes' && b.answer !== 'no') {
                return new Response('bad request', { status: 400 });
            }
            const now = new Date().toISOString();
            const rec = {
                receivedAt: now,
                ip: request.headers.get('CF-Connecting-IP') || '',
                country: request.headers.get('CF-IPCountry') || '',
                name: String(b.name || '').slice(0, 60),
                deviceId: String(b.deviceId || '').slice(0, 64),
                answer: b.answer,
                standalone: !!b.standalone,
                userAgent: String(b.userAgent || '').slice(0, 300)
            };
            await env.ANSWERS.put(`${now}-${crypto.randomUUID().slice(0, 8)}`, JSON.stringify(rec));
            return Response.json({ ok: true });
        }

        if (url.pathname === '/admin' || url.pathname === '/api/answers') {
            // ADMIN_PUBLIC="true" (wrangler.jsonc vars) makes ONLY the /admin page open; the JSON API stays locked.
            const open = env.ADMIN_PUBLIC === 'true' && url.pathname === '/admin';
            if (!open && !(await isAdmin(request, env))) {
                return new Response('Authentication required', {
                    status: 401,
                    headers: { 'WWW-Authenticate': 'Basic realm="Admin", charset="UTF-8"' }
                });
            }
            const answers = await loadAnswers(env);
            if (url.pathname === '/api/answers') return Response.json(answers);
            return new Response(renderAdmin(answers), {
                headers: {
                    'Content-Type': 'text/html; charset=utf-8',
                    'Cache-Control': 'no-store',
                    'X-Robots-Tag': 'noindex'
                }
            });
        }

        return env.ASSETS.fetch(request);
    }
};

// Secrets (set in the Cloudflare dashboard, never in the repo): ADMIN_USER, ADMIN_PASSWORD
const enc = new TextEncoder();

async function sha256(text) {
    return new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

// Compares hashes so the comparison does not leak length/prefix information.
async function safeEqual(a, b) {
    const [x, y] = await Promise.all([sha256(a), sha256(b)]);
    let diff = 0;
    for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
    return diff === 0;
}

async function isAdmin(request, env) {
    if (!env.ADMIN_USER || !env.ADMIN_PASSWORD) return false;
    const header = request.headers.get('Authorization') || '';
    if (!header.startsWith('Basic ')) return false;
    let decoded;
    try {
        decoded = new TextDecoder().decode(
            Uint8Array.from(atob(header.slice(6)), (c) => c.charCodeAt(0))
        );
    } catch (e) {
        return false;
    }
    const i = decoded.indexOf(':');
    if (i < 0) return false;
    const userOk = await safeEqual(decoded.slice(0, i), env.ADMIN_USER);
    const passOk = await safeEqual(decoded.slice(i + 1), env.ADMIN_PASSWORD);
    return userOk && passOk;
}

async function loadAnswers(env) {
    const out = [];
    let cursor;
    do {
        const page = await env.ANSWERS.list({ cursor });
        for (const k of page.keys) out.push(JSON.parse(await env.ANSWERS.get(k.name)));
        cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return out.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
}

const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function renderAdmin(answers) {
    const yes = answers.filter((a) => a.answer === 'yes').length;
    const rows = answers
        .map(
            (a) => `<tr class="${esc(a.answer)}"><td>${esc(a.receivedAt.replace('T', ' ').slice(0, 19))}</td><td>${esc(a.name)}</td><td><b>${esc(a.answer)}</b></td><td>${esc(a.ip)}</td><td>${esc(a.country)}</td><td>${a.standalone ? 'PWA' : 'Browser'}</td><td class="ua">${esc(a.userAgent)}</td></tr>`
        )
        .join('');
    return `<!DOCTYPE html><html><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Admin - answers</title><style>
body{font-family:system-ui,sans-serif;margin:1em;background:#f4f4f4}h1{margin:.2em 0}table{border-collapse:collapse;width:100%;background:#fff;font-size:14px}
th,td{padding:.5em .7em;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}th{background:#2e8b57;color:#fff;position:sticky;top:0}
tr.yes td:nth-child(3){color:#c2185b}tr.no td:nth-child(3){color:#555}.ua{max-width:22em;word-break:break-all;color:#777;font-size:12px}.wrap{overflow-x:auto}
</style></head><body><h1>Answers</h1><p>Total: ${answers.length} &middot; Yes: ${yes} &middot; No: ${answers.length - yes}</p>
<div class="wrap"><table><tr><th>Time (UTC)</th><th>Name</th><th>Answer</th><th>IP</th><th>Country</th><th>Opened as</th><th>Device</th></tr>${rows}</table></div></body></html>`;
}
