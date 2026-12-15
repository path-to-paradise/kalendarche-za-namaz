// Worker entry: handles /api/* and lets everything else fall through to static assets.
// Bindings: ANSWERS (KV namespace), ADMIN_KEY (secret).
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

        if (url.pathname === '/api/answers' && request.method === 'GET') {
            if (!env.ADMIN_KEY || url.searchParams.get('key') !== env.ADMIN_KEY) {
                return new Response('forbidden', { status: 403 });
            }
            const out = [];
            let cursor;
            do {
                const page = await env.ANSWERS.list({ cursor });
                for (const k of page.keys) out.push(JSON.parse(await env.ANSWERS.get(k.name)));
                cursor = page.list_complete ? undefined : page.cursor;
            } while (cursor);
            return Response.json(out);
        }

        return env.ASSETS.fetch(request);
    }
};
