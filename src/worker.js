// Worker entry: handles /api/* and lets everything else fall through to static assets.
// Bindings: ANSWERS (KV namespace). Secrets: ADMIN_USER, ADMIN_PASSWORD.
const VISIT_PREFIX = 'visit:';
const POPUP_EVENTS = ['hide_button', 'settings_off', 'settings_on'];
const EVENT_TYPES = [...POPUP_EVENTS, 'settings_open', 'setting_change', 'tasbih_open', 'tasbih_count', 'tasbih_reset', 'qibla_use', 'name_change', 'prayer_check', 'tutorial_done', 'tutorial_skip', 'islamic_calendar_open', 'islamic_tutorial_done', 'islamic_tutorial_skip', 'tasbih_tutorial_done', 'tasbih_tutorial_skip', 'qibla_tutorial_done', 'qibla_tutorial_skip', 'qibla_open', 'notification_seen'];

// ---- Tracking: track everyone (default) or only the people chosen in the admin panel ----
// In "selected" mode an untracked device only keeps a tiny record (id, name, device, last seen,
// written at most once a day) so it can be picked in the admin panel. Nothing else is stored.
const TRACKING_KEY = 'config:tracking';
const LITE_WRITE_MS = 24 * 3600 * 1000;
let trackingCache = { t: 0, mode: 'all' };
async function getTrackingMode(env, fresh) {
    if (!fresh && Date.now() - trackingCache.t < 30000) return trackingCache.mode;
    let mode = 'all';
    try {
        const c = JSON.parse((await env.ANSWERS.get(TRACKING_KEY)) || 'null');
        if (c && c.mode === 'selected') mode = 'selected';
    } catch (e) {}
    trackingCache = { t: Date.now(), mode };
    return mode;
}
// "selected": only people switched on. "all": everyone except people switched off one by one.
const isTracked = (mode, rec) => (mode === 'selected' ? !!(rec && rec.tracked === true) : !(rec && rec.tracked === false));

const PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'duha', 'tahajjud'];
const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

// Validates a { 'YYYY-MM-DD': ['fajr', ...] } map sent by the app.
function cleanPrayed(x) {
    const out = {};
    if (!x || typeof x !== 'object') return out;
    for (const d of Object.keys(x).slice(0, 40)) {
        if (!DATE_KEY.test(d) || !Array.isArray(x[d])) continue;
        out[d] = PRAYER_KEYS.filter((k) => x[d].includes(k));
    }
    return out;
}

// Keeps the newest 120 days.
function mergePrayed(old, fresh) {
    const all = { ...(old || {}), ...fresh };
    const keys = Object.keys(all).sort().slice(-120);
    const out = {};
    for (const d of keys) if (all[d].length) out[d] = all[d];
    return out;
}

// Sets a person's name on their record and remembers every name they have used
// (rec.nameHistory = [{ name, t }], oldest first; an empty name means "removed").
// An empty name only counts as a change when allowClear is set (they removed it in Settings).
function applyName(rec, name, now, allowClear) {
    const n = String(name || '').trim().slice(0, 60);
    const current = rec.name || '';
    if ((!n && !allowClear) || n === current) return;
    if (!Array.isArray(rec.nameHistory) || !rec.nameHistory.length) {
        rec.nameHistory = current ? [{ name: current, t: rec.firstSeen || now }] : [];
    }
    rec.nameHistory.push({ name: n, t: now });
    rec.nameHistory = rec.nameHistory.slice(-50);
    rec.name = n;
}

// Counters for how a person uses each part of the app, updated on every event so they stay
// accurate even when the capped event log has rolled over. Older records are seeded from their log.
function ensureUsage(rec) {
    if (rec.usage) return rec.usage;
    const u = { calendar: { n: 0 }, tasbih: { opens: 0, taps: 0, resets: 0 }, settings: { opens: 0, changes: 0 }, qibla: { opens: 0, uses: 0 } };
    for (const e of rec.events || []) bumpUsage(u, e.type, e.detail, e.t);
    rec.usage = u;
    return u;
}
function bumpUsage(u, type, detail, t) {
    const touch = (o) => { o.last = t; };
    if (type === 'islamic_calendar_open') { u.calendar.n++; touch(u.calendar); }
    else if (type === 'tasbih_open') { u.tasbih.opens++; touch(u.tasbih); }
    else if (type === 'tasbih_count') { u.tasbih.taps += parseInt((/\+(\d+) taps/.exec(detail || '') || [])[1] || '0', 10); touch(u.tasbih); }
    else if (type === 'tasbih_reset') { u.tasbih.resets++; touch(u.tasbih); }
    else if (type === 'settings_open') { u.settings.opens++; touch(u.settings); }
    else if (type === 'setting_change') { u.settings.changes++; touch(u.settings); }
    else if (type === 'qibla_open') { u.qibla.opens++; touch(u.qibla); }
    else if (type === 'qibla_use') { u.qibla.uses++; touch(u.qibla); }
}
// Remembers which city the person uses and every time they changed it.
function applyCity(rec, settings, now) {
    const city = String((settings && (settings.cityName || settings.city)) || '').trim().slice(0, 40);
    if (!city || city === rec.city) return;
    rec.cityHistory = Array.isArray(rec.cityHistory) ? rec.cityHistory : rec.city ? [{ city: rec.city, t: rec.firstSeen || now }] : [];
    rec.cityHistory.push({ city, t: now });
    rec.cityHistory = rec.cityHistory.slice(-30);
    rec.city = city;
}

// Keeps only a small flat map of short strings (the person's current app settings).
function cleanSettings(x) {
    const out = {};
    if (!x || typeof x !== 'object') return out;
    for (const k of Object.keys(x).slice(0, 20)) {
        out[String(k).slice(0, 30)] = String(x[k]).slice(0, 40);
    }
    return out;
}
const VALID_ID = /^[A-Za-z0-9-]{8,64}$/;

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
            // Keep the person's name on their visit record up to date.
            if (VALID_ID.test(rec.deviceId) && rec.name) {
                const old = JSON.parse((await env.ANSWERS.get(VISIT_PREFIX + rec.deviceId)) || 'null');
                if (old) {
                    applyName(old, rec.name, now);
                    await env.ANSWERS.put(VISIT_PREFIX + rec.deviceId, JSON.stringify(old));
                }
            }
            return Response.json({ ok: true });
        }

        // One call per app open: counts how many times each device opened the app.
        if (url.pathname === '/api/visit' && request.method === 'POST') {
            let b;
            try {
                b = await request.json();
            } catch (e) {
                return new Response('bad request', { status: 400 });
            }
            const deviceId = String(b.deviceId || '');
            if (!VALID_ID.test(deviceId)) return new Response('bad request', { status: 400 });
            const now = new Date().toISOString();
            const key = VISIT_PREFIX + deviceId;
            const existing = JSON.parse((await env.ANSWERS.get(key)) || 'null');
            const old = existing || {
                firstSeen: now,
                count: 0,
                opens: [],
                name: ''
            };
            const mode = await getTrackingMode(env);
            if (!isTracked(mode, existing)) {
                // Not tracked: hand over anything the admin queued, keep only a tiny record.
                const deliverLite = (old.pendingTutorials || []).filter((t) => TUTORIALS.includes(t));
                const setCityLite = CITIES[old.pendingCity] ? old.pendingCity : '';
                const nameLite = String(b.name || '').slice(0, 60);
                const stale = !existing || !existing.lastSeen || Date.now() - Date.parse(existing.lastSeen) > LITE_WRITE_MS;
                if (stale || (nameLite && nameLite !== (old.name || '')) || deliverLite.length || setCityLite) {
                    const lite = Object.assign({}, old, {
                        deviceId,
                        firstSeen: old.firstSeen,
                        lastSeen: now,
                        country: request.headers.get('CF-IPCountry') || old.country || '',
                        standalone: !!b.standalone,
                        userAgent: String(b.userAgent || '').slice(0, 300),
                        version: String(b.version || '').slice(0, 20) || old.version || '',
                        count: old.count || 0,
                        opens: old.opens || [],
                        events: old.events || [],
                        tracked: false,
                        lite: true,
                        pendingTutorials: [],
                        pendingCity: ''
                    });
                    applyName(lite, b.name, now);
                    await env.ANSWERS.put(key, JSON.stringify(lite));
                }
                return Response.json({ ok: true, tracked: false, tutorials: deliverLite, popupOff: !!old.popupOff, setCity: setCityLite });
            }
            // Older records only kept timestamps in "recent"; carry them over.
            const prevOpens = old.opens || (old.recent || []).map((t) => ({ t, ip: '' }));
            const ip = request.headers.get('CF-Connecting-IP') || '';
            const rec = {
                deviceId,
                name: old.name || '',
                nameHistory: old.nameHistory,
                ip,
                country: request.headers.get('CF-IPCountry') || '',
                standalone: !!b.standalone,
                userAgent: String(b.userAgent || '').slice(0, 300),
                firstSeen: old.firstSeen,
                lastSeen: now,
                count: old.count + 1,
                tracked: mode === 'selected' ? true : old.tracked,
                lite: false,
                // Every single open is logged (time + IP at that moment).
                opens: [...prevOpens, { t: now, ip }].slice(-5000),
                // Logged on every open, even when the welcome popup is switched off.
                // Switched on/off from the admin panel (or by the person's own "hide" button).
                popupOff: !!old.popupOff,
                hasPopup: typeof b.hasPopup === 'boolean' ? b.hasPopup : old.hasPopup,
                version: String(b.version || '').slice(0, 20) || old.version || '',
                events: old.events || [],
                settings: b.settings ? cleanSettings(b.settings) : old.settings || {},
                prayed: b.prayed ? mergePrayed(old.prayed, cleanPrayed(b.prayed)) : old.prayed || {},
                // Tutorials queued from the admin panel are handed over once, then cleared.
                pendingTutorials: [],
                // A city set from the admin panel is handed over once, then cleared.
                pendingCity: ''
            };
            // Keep every other field (notification log, delivery marker, ...) that this handler does not manage.
            for (const k of Object.keys(old)) if (!(k in rec)) rec[k] = old[k];
            applyName(rec, b.name, now);
            rec.usage = old.usage;
            rec.city = old.city;
            rec.cityHistory = old.cityHistory;
            applyCity(rec, b.settings, now);
            const deliver = (old.pendingTutorials || []).filter((t) => TUTORIALS.includes(t));
            await env.ANSWERS.put(key, JSON.stringify(rec));
            const setCity = CITIES[old.pendingCity] ? old.pendingCity : '';
            return Response.json({ ok: true, tracked: true, tutorials: deliver, popupOff: !!rec.popupOff, setCity });
        }

        // Popup switch events: tapping "hide" in the popup, or On/Off in Settings.
        if (url.pathname === '/api/event' && request.method === 'POST') {
            let b;
            try {
                b = await request.json();
            } catch (e) {
                return new Response('bad request', { status: 400 });
            }
            const deviceId = String(b.deviceId || '');
            const type = String(b.type || '');
            if (!VALID_ID.test(deviceId) || !EVENT_TYPES.includes(type)) {
                return new Response('bad request', { status: 400 });
            }
            const now = new Date().toISOString();
            const key = VISIT_PREFIX + deviceId;
            const existingRec = JSON.parse((await env.ANSWERS.get(key)) || 'null');
            const evMode = await getTrackingMode(env);
            if (!isTracked(evMode, existingRec)) {
                // Not tracked: nothing is logged. Only the popup on/off switch still works, because
                // the welcome popup depends on it.
                if (POPUP_EVENTS.includes(type) && existingRec) {
                    existingRec.popupOff = type === 'hide_button' || type === 'settings_off';
                    await env.ANSWERS.put(key, JSON.stringify(existingRec));
                }
                return Response.json({ ok: true, tracked: false });
            }
            const rec = existingRec || {
                deviceId,
                name: '',
                firstSeen: now,
                lastSeen: now,
                count: 0,
                opens: []
            };
            applyName(rec, b.name, now, type === 'name_change');
            if (POPUP_EVENTS.includes(type)) rec.popupOff = type === 'hide_button' || type === 'settings_off';
            if (b.settings) {
                rec.settings = cleanSettings(b.settings);
                applyCity(rec, rec.settings, now);
            }
            bumpUsage(ensureUsage(rec), type, String(b.detail || ''), now);
            if (type === 'notification_seen') {
                // Which sharing notifications this person was shown: when, from whom, and the text.
                // The sender is found by matching the entry's send time in the feed.
                const seen = [];
                for (const it of (Array.isArray(b.items) ? b.items : []).slice(0, 5)) {
                    const date = String((it && it.date) || '');
                    const prayer = String((it && it.key) || '');
                    if (!DATE_KEY.test(date) || !FEED_PRAYERS.includes(prayer)) continue;
                    const sentAt = String(it.t || '').slice(0, 30);
                    let fromId = '';
                    const page = await env.ANSWERS.list({ prefix: `${FEED_PREFIX}${date}:${prayer}:` });
                    for (const k of page.keys) {
                        const v = JSON.parse((await env.ANSWERS.get(k.name)) || 'null');
                        if (v && v.t === sentAt) { fromId = k.name.split(':')[3] || ''; break; }
                    }
                    seen.push({
                        id: notificationId(date, prayer, fromId, sentAt),
                        from: String(it.name || '').slice(0, 60),
                        fromId,
                        key: prayer,
                        date,
                        sentAt,
                        text: String(it.text || '').slice(0, 200),
                        seenAt: now,
                        channel: b.channel === 'system' ? 'system' : 'app'
                    });
                }
                if (!seen.length) return new Response('bad request', { status: 400 });
                seen.forEach((entry) => upsertNotification(rec, entry));
            }
            if (type === 'prayer_check') {
                const m = /^(\d{4}-\d{2}-\d{2}) (fajr|dhuhr|asr|maghrib|isha|duha|tahajjud) (done|undone)$/.exec(String(b.detail || ''));
                if (!m) return new Response('bad request', { status: 400 });
                const day = new Set((rec.prayed || {})[m[1]] || []);
                if (m[3] === 'done') day.add(m[2]); else day.delete(m[2]);
                rec.prayed = mergePrayed(rec.prayed, { [m[1]]: PRAYER_KEYS.filter((k) => day.has(k)) });
                if (!day.size) delete rec.prayed[m[1]];
            }
            rec.events = [
                ...(rec.events || []),
                { t: now, type, detail: String(b.detail || '').slice(0, 100), ip: request.headers.get('CF-Connecting-IP') || '' }
            ].slice(-400);
            await env.ANSWERS.put(key, JSON.stringify(rec));
            return Response.json({ ok: true });
        }

        // Opt-in community feed: people who switch on "share my prayers" see each other's completed prayers.
        if (url.pathname.startsWith('/api/feed')) return handleFeed(request, env, url);

        // Admin login, logout and access settings (email/password, public or private).
        if (url.pathname.startsWith('/api/admin/')) return handleAdminApi(request, env, url);

        if (url.pathname === '/admin' || url.pathname === '/api/answers') {
            const cfg = await getConfig(env);
            const authed = await isAuthed(request, env, cfg);
            const isPublic = effectivePublic(env, cfg);
            const htmlHeaders = {
                'Content-Type': 'text/html; charset=utf-8',
                'Cache-Control': 'no-store',
                'X-Robots-Tag': 'noindex'
            };
            // The JSON API is always locked; only the /admin page can be made public.
            if (url.pathname === '/api/answers' && !authed) {
                return new Response('Authentication required', {
                    status: 401,
                    headers: { 'WWW-Authenticate': 'Basic realm="Admin", charset="UTF-8"' }
                });
            }
            if (url.pathname === '/admin' && !authed && (!isPublic || url.searchParams.get('login') === '1')) {
                return new Response(LOGIN_HTML, { headers: htmlHeaders });
            }
            const [answers, visits] = await Promise.all([loadAnswers(env), loadVisits(env)]);
            await attachPending(env, visits);
            if (url.pathname === '/api/answers') return Response.json({ answers, visits });
            const hasCreds = hasCredentials(env, cfg);
            const auth = {
                loggedIn: authed,
                public: isPublic,
                email: cfg.email || '',
                hasCredentials: hasCreds,
                canConfigure: authed || !hasCreds,
                recoveryLogin: !!(env.ADMIN_USER && env.ADMIN_PASSWORD)
            };
            return new Response(renderAdmin(answers, visits, auth, await getTrackingMode(env, true)), { headers: htmlHeaders });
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

// ---- Community feed of completed prayers (opt-in) -----------------------
// Only people who switched the option on can post or read. Entries are stored under
// feed:<date>:<prayer>:<deviceId> (one per person/prayer/day, removed when un-marked) and
// expire after 2 days. Device ids are never sent back to other people.
const TUTORIALS = ['welcome', 'check', 'tasbih', 'islamic', 'qibla'];
// The cities in the app's city list (value -> name); the admin panel can set a person's city.
const CITIES = {
    aytos: "Айтос",
    balchik: "Балчик",
    blagoevgrad: "Благоевград",
    burgas: "Бургас",
    byala: "Бяла",
    varna: "Варна",
    velikipreslav: "Велики Преслав",
    velikotarnovo: "Велико Търново",
    velingrad: "Велинград",
    gornaoryahovitsa: "Горна Оряховица",
    gotzedelchev: "Гоце Делчев",
    dobrich: "Добрич",
    isperih: "Исперих",
    kavarna: "Каварна",
    kaolinovo: "Каолиново",
    karlovo: "Карлово",
    karnobat: "Карнобат",
    kneja: "Кнежа",
    kotel: "Котел",
    krumovgrad: "Крумовград",
    kubrat: "Кубрат",
    kardjali: "Кърджали",
    lovech: "Ловеч",
    madan: "Мадан",
    montana: "Монтана",
    nikipol: "Никопол",
    novazagora: "Нова Загора",
    novipazar: "Нови пазар",
    pazardzhik: "Пазарджик",
    pleven: "Плевен",
    plovdiv: "Пловдив",
    provadiya: "Провадия",
    razgrad: "Разград",
    ruse: "Русе",
    svistov: "Свищов",
    silistra: "Силистра",
    sitovo: "Ситово",
    sliven: "Сливен",
    smolyan: "Смолян",
    sofia: "София",
    starazagora: "Стара Загора",
    tvarditza: "Твърдица",
    targoviste: "Търговище",
    harmanli: "Харманли",
    haskovo: "Хасково",
    shumen: "Шумен",
    yakoruda: "Якоруда",
    yambol: "Ямбол"
};

const FEED_PREFIX = 'feed:';
const FEEDOPT_PREFIX = 'feedopt:';
const FEED_PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const FEED_TTL = 2 * 24 * 60 * 60;

// Lifecycle of each sharing notification for a person: sent (by the sender), delivered (their app
// asked for it) and seen (shown on their screen). Kept in rec.notificationLog, newest last.
const notificationId = (date, key, fromId, sentAt) => `${date}:${key}:${fromId}:${sentAt}`;
function upsertNotification(rec, entry) {
    const log = Array.isArray(rec.notificationLog) ? rec.notificationLog : [];
    const i = log.findIndex((e) => e.id === entry.id);
    if (i > -1) log[i] = { ...log[i], ...entry };
    else log.push(entry);
    rec.notificationLog = log.slice(-100);
}

async function handleFeed(request, env, url) {
    const deviceId = String(
        request.method === 'GET' ? url.searchParams.get('deviceId') || '' : ''
    );
    let b = null;
    if (request.method === 'POST') {
        try {
            b = await request.json();
        } catch (e) {
            return jsonRes({ error: 'Bad request' }, 400);
        }
    }
    const id = request.method === 'POST' ? String((b && b.deviceId) || '') : deviceId;
    if (!VALID_ID.test(id)) return jsonRes({ error: 'Bad request' }, 400);
    const opted = !!(await env.ANSWERS.get(FEEDOPT_PREFIX + id));

    if (url.pathname === '/api/feed/optin' && request.method === 'POST') {
        if (b.on === true) {
            await env.ANSWERS.put(FEEDOPT_PREFIX + id, '1');
        } else {
            await env.ANSWERS.delete(FEEDOPT_PREFIX + id);
            // Switching off also removes what this person shared.
            let cursor;
            do {
                const page = await env.ANSWERS.list({ prefix: FEED_PREFIX, cursor });
                for (const k of page.keys) if (k.name.endsWith(':' + id)) await env.ANSWERS.delete(k.name);
                cursor = page.list_complete ? undefined : page.cursor;
            } while (cursor);
        }
        return jsonRes({ ok: true });
    }

    if (!opted) return jsonRes({ error: 'Sharing is switched off' }, 403);

    if (url.pathname === '/api/feed' && request.method === 'POST') {
        const date = String(b.date || '');
        const key = String(b.key || '');
        if (!DATE_KEY.test(date) || !FEED_PRAYERS.includes(key)) return jsonRes({ error: 'Bad request' }, 400);
        // Only today's prayers (allowing for time zones) can be shared.
        const diffDays = Math.abs((Date.parse(date + 'T12:00:00Z') - Date.now()) / 86400000);
        if (diffDays > 1.6) return jsonRes({ error: 'Bad request' }, 400);
        const entryKey = `${FEED_PREFIX}${date}:${key}:${id}`;
        if (b.done === false) {
            await env.ANSWERS.delete(entryKey);
        } else {
            const name = String(b.name || '').replace(/\s+/g, ' ').trim().slice(0, 30);
            await env.ANSWERS.put(entryKey, JSON.stringify({ n: name, t: new Date().toISOString() }), {
                expirationTtl: FEED_TTL
            });
        }
        return jsonRes({ ok: true });
    }

    if (url.pathname === '/api/feed' && request.method === 'GET') {
        const found = [];
        let cursor;
        do {
            const page = await env.ANSWERS.list({ prefix: FEED_PREFIX, cursor });
            for (const k of page.keys) {
                const [, date, prayer, other] = k.name.split(':');
                if (other === id || !DATE_KEY.test(date || '') || !FEED_PRAYERS.includes(prayer)) continue;
                const v = JSON.parse((await env.ANSWERS.get(k.name)) || 'null');
                if (v) found.push({ name: v.n || '', key: prayer, date, t: v.t, fromId: other });
                if (found.length >= 200) break;
            }
            cursor = page.list_complete || found.length >= 200 ? undefined : page.cursor;
        } while (cursor);
        found.sort((x, y) => y.t.localeCompare(x.t));

        // Admin tracking: entries newer than the last delivery are "delivered" to this person now.
        // The first fetch only sets the baseline (older entries are not shown as notifications).
        const rec = JSON.parse((await env.ANSWERS.get(VISIT_PREFIX + id)) || 'null');
        if (rec && isTracked(await getTrackingMode(env), rec)) {
            const now = new Date().toISOString();
            const newest = found.length ? found[0].t : now;
            if (!rec.feedDeliveredUpTo) {
                rec.feedDeliveredUpTo = newest;
            } else {
                for (const it of found.filter((i) => i.t > rec.feedDeliveredUpTo).reverse()) {
                    upsertNotification(rec, {
                        id: notificationId(it.date, it.key, it.fromId, it.t),
                        from: it.name, fromId: it.fromId, key: it.key, date: it.date, sentAt: it.t, deliveredAt: now
                    });
                }
                if (newest > rec.feedDeliveredUpTo) rec.feedDeliveredUpTo = newest;
            }
            rec.feedFetchedAt = now;
            await env.ANSWERS.put(VISIT_PREFIX + id, JSON.stringify(rec));
        }
        // Device ids are never sent to other people.
        return jsonRes({ items: found.slice(0, 30).map(({ name, key, date, t }) => ({ name, key, date, t })) });
    }

    return jsonRes({ error: 'Not found' }, 404);
}

// ---- Admin access -------------------------------------------------------
// Login credentials can come from two places:
//  * Cloudflare secrets ADMIN_USER / ADMIN_PASSWORD (always valid, use them to recover), and
//  * an email + password saved from the admin panel itself (KV key config:admin, password
//    stored only as a salted PBKDF2 hash).
// The panel can also be public (anyone with the link may view it) or private (login needed).
// Changing any of these settings always needs a real login, never just the public page.
const CONFIG_KEY = 'config:admin';
const SESSION_PREFIX = 'session:';
const RL_PREFIX = 'rl:';
const SESSION_TTL = 7 * 24 * 60 * 60;
const PBKDF2_ITER = 100000;
const MAX_LOGIN_FAILS = 8;

const toHex = (u8) => [...u8].map((b) => b.toString(16).padStart(2, '0')).join('');
const fromHex = (h) => Uint8Array.from(h.match(/../g) || [], (x) => parseInt(x, 16));

async function hashPassword(password, saltHex, iter) {
    const salt = saltHex ? fromHex(saltHex) : crypto.getRandomValues(new Uint8Array(16));
    const iterations = iter || PBKDF2_ITER;
    const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
    return { salt: toHex(salt), hash: toHex(new Uint8Array(bits)), iter: iterations };
}

async function getConfig(env) {
    try {
        return JSON.parse((await env.ANSWERS.get(CONFIG_KEY)) || 'null') || {};
    } catch (e) {
        return {};
    }
}
const hasCredentials = (env, cfg) => !!((env.ADMIN_USER && env.ADMIN_PASSWORD) || cfg.hash);
const effectivePublic = (env, cfg) => (typeof cfg.public === 'boolean' ? cfg.public : env.ADMIN_PUBLIC === 'true');

async function verifyCredentials(env, cfg, email, password) {
    let ok = false;
    if (env.ADMIN_USER && env.ADMIN_PASSWORD) {
        const u = await safeEqual(email, env.ADMIN_USER);
        const p = await safeEqual(password, env.ADMIN_PASSWORD);
        if (u && p) ok = true;
    }
    if (cfg.hash && cfg.email) {
        const e = await safeEqual(email.trim().toLowerCase(), cfg.email);
        const h = await hashPassword(password, cfg.salt, cfg.iter);
        const p = await safeEqual(h.hash, cfg.hash);
        if (e && p) ok = true;
    }
    return ok;
}

// Used to confirm a password change: the current password of any valid login.
async function passwordMatchesAny(env, cfg, password) {
    let ok = false;
    if (env.ADMIN_PASSWORD && (await safeEqual(password, env.ADMIN_PASSWORD))) ok = true;
    if (cfg.hash) {
        const h = await hashPassword(password, cfg.salt, cfg.iter);
        if (await safeEqual(h.hash, cfg.hash)) ok = true;
    }
    return ok;
}

function cookieValue(request, name) {
    for (const part of (request.headers.get('Cookie') || '').split(';')) {
        const i = part.indexOf('=');
        if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
    }
    return '';
}

async function sessionKey(token) {
    return SESSION_PREFIX + toHex(await sha256(token));
}
async function hasSession(request, env) {
    const token = cookieValue(request, 'admin_session');
    if (!/^[0-9a-f]{64}$/.test(token)) return false;
    return !!(await env.ANSWERS.get(await sessionKey(token)));
}
async function createSession(env, email) {
    const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
    await env.ANSWERS.put(await sessionKey(token), JSON.stringify({ email, created: Date.now() }), {
        expirationTtl: SESSION_TTL
    });
    return token;
}
const sessionCookie = (token, maxAge) =>
    'admin_session=' + token + '; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=' + maxAge;

async function clearAllSessions(env) {
    let cursor;
    do {
        const page = await env.ANSWERS.list({ prefix: SESSION_PREFIX, cursor });
        for (const k of page.keys) await env.ANSWERS.delete(k.name);
        cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
}

// HTTP Basic (handy for scripts calling /api/answers) with either kind of credentials.
async function basicAuthOk(request, env, cfg) {
    const header = request.headers.get('Authorization') || '';
    if (!header.startsWith('Basic ')) return false;
    let decoded;
    try {
        decoded = new TextDecoder().decode(Uint8Array.from(atob(header.slice(6)), (c) => c.charCodeAt(0)));
    } catch (e) {
        return false;
    }
    const i = decoded.indexOf(':');
    if (i < 0) return false;
    return verifyCredentials(env, cfg, decoded.slice(0, i), decoded.slice(i + 1));
}
async function isAuthed(request, env, cfg) {
    if (await hasSession(request, env)) return true;
    return basicAuthOk(request, env, cfg);
}

const jsonRes = (data, status, headers) =>
    new Response(JSON.stringify(data), {
        status: status || 200,
        headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...(headers || {}) }
    });

// ---- Prayer-time tables: status of the GitHub Action and an on-demand run ----
// The yearly GitHub Action (update-prayer-times.yml) fetches grandmufti.bg and commits time-table/.
// Each commit also writes time-table/meta.json, so the admin panel can compare the copy served by
// this app with the copy on GitHub. Secret GITHUB_TOKEN (fine-grained token, Actions: read and
// write, Contents: read) is needed to start a run; without it the panel is still a status view.
const TIMES_WORKFLOW = 'update-prayer-times.yml';
const TIMES_LAST_RUN_KEY = 'times:lastrun';
const TIMES_COOLDOWN_MS = 60000;

function githubRepo(env) {
    return /^[\w.-]+\/[\w.-]+$/.test(env.GITHUB_REPO || '') ? env.GITHUB_REPO : 'path-to-paradise/kalendarche-za-namaz';
}

function githubFetch(env, path, init) {
    const headers = {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'kalendarche-za-namaz-admin',
        'X-GitHub-Api-Version': '2022-11-28'
    };
    if (env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + env.GITHUB_TOKEN;
    Object.assign(headers, (init && init.headers) || {});
    return fetch('https://api.github.com' + path, Object.assign({}, init, { headers }));
}

async function timesStatus(env, url) {
    const repo = githubRepo(env);
    const out = { repo, canRun: !!env.GITHUB_TOKEN, runs: [], live: null, github: null, githubError: '', lastRequest: null };
    try {
        const r = await githubFetch(env, '/repos/' + repo + '/actions/workflows/' + TIMES_WORKFLOW + '/runs?per_page=6');
        if (!r.ok) throw new Error('GitHub answered ' + r.status);
        const j = await r.json();
        out.runs = (j.workflow_runs || []).slice(0, 6).map((x) => ({
            id: x.id, status: x.status, conclusion: x.conclusion, event: x.event,
            createdAt: x.created_at, updatedAt: x.updated_at, url: x.html_url
        }));
    } catch (e) { out.githubError = 'Could not read the GitHub Action runs (' + e.message + ').'; }
    try {
        const r = await env.ASSETS.fetch(new Request(url.origin + '/time-table/meta.json'));
        if (r.ok) out.live = await r.json();
    } catch (e) {}
    try {
        const r = await githubFetch(env, '/repos/' + repo + '/contents/time-table/meta.json', { headers: { Accept: 'application/vnd.github.raw+json' } });
        if (r.ok) out.github = JSON.parse(await r.text());
    } catch (e) {}
    try { out.lastRequest = JSON.parse((await env.ANSWERS.get(TIMES_LAST_RUN_KEY)) || 'null'); } catch (e) {}
    return out;
}

async function startTimesRun(env, url) {
    if (!env.GITHUB_TOKEN) return { status: 400, body: { error: 'Add the GITHUB_TOKEN secret in Cloudflare first (see the README).' } };
    const last = JSON.parse((await env.ANSWERS.get(TIMES_LAST_RUN_KEY)) || 'null');
    if (last && Date.now() - Date.parse(last.t) < TIMES_COOLDOWN_MS) return { status: 429, body: { error: 'A run was just requested. Wait a minute.' } };
    const st = await timesStatus(env, url);
    if (st.runs.some((x) => x.status === 'queued' || x.status === 'in_progress' || x.status === 'waiting')) {
        return { status: 409, body: { error: 'A run is already in progress.' } };
    }
    const r = await githubFetch(env, '/repos/' + githubRepo(env) + '/actions/workflows/' + TIMES_WORKFLOW + '/dispatches', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ref: 'main' })
    });
    if (r.status !== 204) {
        let msg = 'GitHub answered ' + r.status;
        if (r.status === 401 || r.status === 403 || r.status === 404) msg += ' - check that the token has Actions: read and write on the repository.';
        return { status: 502, body: { error: msg } };
    }
    await env.ANSWERS.put(TIMES_LAST_RUN_KEY, JSON.stringify({ t: new Date().toISOString() }));
    return { status: 200, body: { ok: true } };
}

async function handleAdminApi(request, env, url) {
    if (request.method !== 'POST') return new Response('method not allowed', { status: 405 });
    const origin = request.headers.get('Origin');
    if (origin) {
        let same = false;
        try { same = new URL(origin).host === url.host; } catch (e) {}
        if (!same) return jsonRes({ error: 'Forbidden' }, 403);
    }
    let b;
    try {
        b = await request.json();
    } catch (e) {
        return jsonRes({ error: 'Bad request' }, 400);
    }
    if (!b || typeof b !== 'object') return jsonRes({ error: 'Bad request' }, 400);
    const cfg = await getConfig(env);
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const rlKey = RL_PREFIX + ip;

    if (url.pathname === '/api/admin/login') {
        const fails = parseInt((await env.ANSWERS.get(rlKey)) || '0', 10) || 0;
        if (fails >= MAX_LOGIN_FAILS) return jsonRes({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
        const email = String(b.email || '').slice(0, 200);
        const password = String(b.password || '').slice(0, 200);
        if (!(await verifyCredentials(env, cfg, email, password))) {
            await env.ANSWERS.put(rlKey, String(fails + 1), { expirationTtl: 900 });
            return jsonRes({ error: 'Wrong email or password' }, 401);
        }
        await env.ANSWERS.delete(rlKey);
        const token = await createSession(env, email);
        return jsonRes({ ok: true }, 200, { 'Set-Cookie': sessionCookie(token, SESSION_TTL) });
    }

    if (url.pathname === '/api/admin/logout') {
        const token = cookieValue(request, 'admin_session');
        if (/^[0-9a-f]{64}$/.test(token)) await env.ANSWERS.delete(await sessionKey(token));
        return jsonRes({ ok: true }, 200, { 'Set-Cookie': sessionCookie('', 0) });
    }

    // Queue (or cancel) a tutorial for one person: it is shown the next time they open the app.
    if (url.pathname === '/api/admin/tutorial') {
        const creds = hasCredentials(env, cfg);
        if (creds && !(await isAuthed(request, env, cfg))) return jsonRes({ error: 'Log in first' }, 401);
        const id = String(b.deviceId || '');
        const tutorial = String(b.tutorial || '');
        if (!VALID_ID.test(id) || !TUTORIALS.includes(tutorial)) return jsonRes({ error: 'Bad request' }, 400);
        const rec = JSON.parse((await env.ANSWERS.get(VISIT_PREFIX + id)) || 'null');
        if (!rec) return jsonRes({ error: 'Unknown person' }, 404);
        const set = new Set(rec.pendingTutorials || []);
        if (b.on === false) set.delete(tutorial); else set.add(tutorial);
        rec.pendingTutorials = TUTORIALS.filter((t) => set.has(t));
        await env.ANSWERS.put(VISIT_PREFIX + id, JSON.stringify(rec));
        return jsonRes({ ok: true, pending: rec.pendingTutorials });
    }

    // Set (or cancel) a person's city: it is applied the next time they open the app.
    if (url.pathname === '/api/admin/city') {
        const creds = hasCredentials(env, cfg);
        if (creds && !(await isAuthed(request, env, cfg))) return jsonRes({ error: 'Log in first' }, 401);
        const id = String(b.deviceId || '');
        const city = String(b.city || '');
        if (!VALID_ID.test(id) || (city && !CITIES[city])) return jsonRes({ error: 'Bad request' }, 400);
        const rec = JSON.parse((await env.ANSWERS.get(VISIT_PREFIX + id)) || 'null');
        if (!rec) return jsonRes({ error: 'Unknown person' }, 404);
        rec.pendingCity = city;
        await env.ANSWERS.put(VISIT_PREFIX + id, JSON.stringify(rec));
        return jsonRes({ ok: true, pendingCity: city });
    }

    // Switch the welcome ("love") popup on or off for one person.
    if (url.pathname === '/api/admin/popup') {
        const creds = hasCredentials(env, cfg);
        if (creds && !(await isAuthed(request, env, cfg))) return jsonRes({ error: 'Log in first' }, 401);
        const id = String(b.deviceId || '');
        if (!VALID_ID.test(id) || typeof b.enabled !== 'boolean') return jsonRes({ error: 'Bad request' }, 400);
        const rec = JSON.parse((await env.ANSWERS.get(VISIT_PREFIX + id)) || 'null');
        if (!rec) return jsonRes({ error: 'Unknown person' }, 404);
        rec.popupOff = !b.enabled;
        rec.events = [
            ...(rec.events || []),
            { t: new Date().toISOString(), type: b.enabled ? 'admin_popup_on' : 'admin_popup_off', detail: '', ip: '' }
        ].slice(-400);
        await env.ANSWERS.put(VISIT_PREFIX + id, JSON.stringify(rec));
        return jsonRes({ ok: true, popupOff: rec.popupOff });
    }

    // Tracking: switch between "everyone" and "only selected people", or pick people.
    if (url.pathname === '/api/admin/tracking') {
        const creds = hasCredentials(env, cfg);
        if (creds && !(await isAuthed(request, env, cfg))) return jsonRes({ error: 'Log in first' }, 401);
        if (b.mode === 'all' || b.mode === 'selected') {
            await env.ANSWERS.put(TRACKING_KEY, JSON.stringify({ mode: b.mode }));
            trackingCache = { t: Date.now(), mode: b.mode };
            return jsonRes({ ok: true, mode: b.mode });
        }
        if (typeof b.all === 'boolean') {
            let cursor, changed = 0;
            do {
                const page = await env.ANSWERS.list({ prefix: VISIT_PREFIX, cursor });
                for (const k of page.keys) {
                    const rec = JSON.parse((await env.ANSWERS.get(k.name)) || 'null');
                    if (rec && rec.tracked !== b.all) { rec.tracked = b.all; await env.ANSWERS.put(k.name, JSON.stringify(rec)); changed++; }
                }
                cursor = page.list_complete ? undefined : page.cursor;
            } while (cursor);
            return jsonRes({ ok: true, changed });
        }
        const id = String(b.deviceId || '');
        if (!VALID_ID.test(id) || typeof b.tracked !== 'boolean') return jsonRes({ error: 'Bad request' }, 400);
        const rec = JSON.parse((await env.ANSWERS.get(VISIT_PREFIX + id)) || 'null');
        if (!rec) return jsonRes({ error: 'Unknown person' }, 404);
        rec.tracked = b.tracked;
        await env.ANSWERS.put(VISIT_PREFIX + id, JSON.stringify(rec));
        return jsonRes({ ok: true, tracked: rec.tracked });
    }

    // Prayer-time tables: status of the GitHub Action, or start a run now.
    if (url.pathname === '/api/admin/times') {
        const creds = hasCredentials(env, cfg);
        if (creds && !(await isAuthed(request, env, cfg))) return jsonRes({ error: 'Log in first' }, 401);
        if (b.action === 'run') {
            const res = await startTimesRun(env, url);
            return jsonRes(res.body, res.status);
        }
        return jsonRes(Object.assign({ ok: true }, await timesStatus(env, url)));
    }

    if (url.pathname === '/api/admin/settings') {
        const creds = hasCredentials(env, cfg);
        const authed = await isAuthed(request, env, cfg);
        // Once a login exists, only a logged-in admin may change anything (also when the page is public).
        if (creds && !authed) return jsonRes({ error: 'Log in first' }, 401);

        const next = { ...cfg };
        let credsChanged = false;
        if (typeof b.public === 'boolean') next.public = b.public;

        if (b.email !== undefined || b.newPassword) {
            const email = String(b.email || '').trim().toLowerCase();
            const pw = String(b.newPassword || '');
            if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                return jsonRes({ error: 'Enter a valid email address' }, 400);
            }
            if (pw && (pw.length < 8 || pw.length > 200)) {
                return jsonRes({ error: 'The password must be at least 8 characters' }, 400);
            }
            if (!pw && !cfg.hash) return jsonRes({ error: 'Choose a password (at least 8 characters)' }, 400);
            if (creds) {
                const fails = parseInt((await env.ANSWERS.get(rlKey)) || '0', 10) || 0;
                if (fails >= MAX_LOGIN_FAILS) return jsonRes({ error: 'Too many attempts. Try again in 15 minutes.' }, 429);
                if (!(await passwordMatchesAny(env, cfg, String(b.currentPassword || '').slice(0, 200)))) {
                    await env.ANSWERS.put(rlKey, String(fails + 1), { expirationTtl: 900 });
                    return jsonRes({ error: 'The current password is wrong' }, 403);
                }
            }
            next.email = email;
            if (pw) Object.assign(next, await hashPassword(pw));
            credsChanged = true;
        }

        if (next.public === false && !hasCredentials(env, next)) {
            return jsonRes({ error: 'Set an email and password before making the panel private' }, 400);
        }
        next.updatedAt = new Date().toISOString();
        await env.ANSWERS.put(CONFIG_KEY, JSON.stringify(next));

        let headers;
        if (credsChanged) {
            // A new password signs everyone else out; the person who changed it stays logged in.
            await clearAllSessions(env);
            headers = { 'Set-Cookie': sessionCookie(await createSession(env, next.email), SESSION_TTL) };
        }
        return jsonRes({ ok: true, public: effectivePublic(env, next), email: next.email || '' }, 200, headers);
    }

    return jsonRes({ error: 'Not found' }, 404);
}

async function loadAnswers(env) {
    const out = [];
    let cursor;
    do {
        const page = await env.ANSWERS.list({ cursor });
        for (const k of page.keys) {
            if (!/^\d{4}-\d{2}-\d{2}T/.test(k.name)) continue; // answers only (skip visit:, config:, session:, rl:)
            out.push(JSON.parse(await env.ANSWERS.get(k.name)));
        }
        cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return out.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
}

async function loadVisits(env) {
    const out = [];
    let cursor;
    do {
        const page = await env.ANSWERS.list({ prefix: VISIT_PREFIX, cursor });
        for (const k of page.keys) out.push(JSON.parse(await env.ANSWERS.get(k.name)));
        cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return out.sort((a, b) => b.lastSeen.localeCompare(a.lastSeen));
}

// For the admin panel: which sharing notifications are waiting for each person right now, i.e.
// feed entries from other people that were sent after this person's last delivery.
async function attachPending(env, visits) {
    const entries = [];
    let cursor;
    do {
        const page = await env.ANSWERS.list({ prefix: FEED_PREFIX, cursor });
        for (const k of page.keys) {
            const [, date, prayer, fromId] = k.name.split(':');
            const v = JSON.parse((await env.ANSWERS.get(k.name)) || 'null');
            if (v) entries.push({ date, key: prayer, fromId, from: v.n || '', sentAt: v.t });
            if (entries.length >= 300) break;
        }
        cursor = page.list_complete || entries.length >= 300 ? undefined : page.cursor;
    } while (cursor);
    const opted = new Set();
    cursor = undefined;
    do {
        const page = await env.ANSWERS.list({ prefix: FEEDOPT_PREFIX, cursor });
        page.keys.forEach((k) => opted.add(k.name.slice(FEEDOPT_PREFIX.length)));
        cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    entries.sort((x, y) => y.sentAt.localeCompare(x.sentAt));
    for (const v of visits) {
        v.sharingOn = opted.has(v.deviceId);
        v.pending = v.sharingOn && v.feedDeliveredUpTo
            ? entries.filter((e) => e.fromId !== v.deviceId && e.sentAt > v.feedDeliveredUpTo)
            : [];
    }
}

// Data is embedded as JSON and rendered client-side with textContent (no HTML injection).
function renderAdmin(answers, visits, auth, tracking) {
    const data = JSON.stringify({ answers, visits, tracking }).replace(/</g, '\\u003c');
    const authJson = JSON.stringify(auth).replace(/</g, '\\u003c');
    const citiesJson = JSON.stringify(CITIES).replace(/</g, '\\u003c');
    return ADMIN_HTML.replace('__DATA__', () => data).replace('__AUTH__', () => authJson).replace('__CITIES__', () => citiesJson);
}

const ADMIN_HTML = String.raw`<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<title>Answers - Admin</title>
<style>
:root{--primary:#2e8b57;--primary-dark:#1f6b41;--bg:#f2f4f3;--surface:#fff;--alt:#f5f7f5;--text:#1a1f1c;--muted:#6b7280;--border:#e3e7e3;--yes:#e11d48;--yes-bg:#ffe4ea;--no:#475569;--no-bg:#e8edf2;--shadow:0 8px 24px rgba(15,40,25,.1)}
@media (prefers-color-scheme:dark){:root{--bg:#0c100e;--surface:#161e1a;--alt:#232d28;--text:#f2f5f2;--muted:#94a49d;--border:#313d37;--yes:#fb7195;--yes-bg:#3a1822;--no:#b6c2cf;--no-bg:#27313a;--shadow:0 8px 24px rgba(0,0,0,.5)}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.45 'Helvetica Neue',Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased}
header{background:var(--primary);color:#fff;padding:1.1rem 1rem}
.bar{max-width:1400px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:.8rem;flex-wrap:wrap}
h1{margin:0;font-size:1.3rem}
.sub{opacity:.85;font-size:.85rem}
.actions{display:flex;gap:.5rem}
button{font:inherit;cursor:pointer}
.btn{border:0;border-radius:999px;padding:.5em 1.1em;font-weight:700;font-size:.85rem;background:rgba(255,255,255,.2);color:#fff}
.btn:hover{background:rgba(255,255,255,.32)}
main{max-width:1400px;margin:0 auto;padding:1rem}
.stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:.7rem;margin-bottom:1rem}
.stat{background:var(--surface);border:1px solid var(--border);border-radius:1rem;padding:.9rem 1rem;box-shadow:var(--shadow)}
.stat .n{font-size:1.8rem;font-weight:800;line-height:1.1}
.stat .l{color:var(--muted);font-size:.8rem;text-transform:uppercase;letter-spacing:.04em;margin-top:.2rem}
.stat.yes .n{color:var(--yes)}.stat.small .n{font-size:1.15rem;padding-top:.45rem}
.bargroup{height:8px;border-radius:99px;background:var(--no-bg);overflow:hidden;margin:.5rem 0 1rem}
.bargroup i{display:block;height:100%;background:var(--yes);width:0;transition:width .4s}
.tools{display:flex;gap:.6rem;flex-wrap:wrap;align-items:center;margin-bottom:.8rem}
.search{flex:1 1 220px;padding:.65em 1em;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text);font:inherit;outline:none}
.search:focus{border-color:var(--primary);box-shadow:0 0 0 3px rgba(46,139,87,.2)}
.seg{display:flex;background:var(--surface);border:1px solid var(--border);border-radius:999px;padding:3px}
.seg button{border:0;background:none;color:var(--muted);padding:.4em .95em;border-radius:999px;font-weight:700;font-size:.85rem}
.seg button.on{background:var(--primary);color:#fff}
.card{background:var(--surface);border:1px solid var(--border);border-radius:1rem;box-shadow:var(--shadow);overflow:hidden}
table{width:100%;border-collapse:collapse}
th{position:sticky;top:0;background:var(--alt);color:var(--muted);font-size:.75rem;text-transform:uppercase;letter-spacing:.05em;text-align:left;padding:.7rem .9rem;cursor:pointer;user-select:none;white-space:nowrap}
th.sorted::after{content:attr(data-arrow);margin-left:.3em}
td{padding:.75rem .9rem;border-top:1px solid var(--border);vertical-align:top}
tr:hover td{background:var(--alt)}
.name{font-weight:700}
.badge{display:inline-block;border-radius:999px;padding:.15em .75em;font-weight:700;font-size:.8rem}
.b-yes{background:var(--yes-bg);color:var(--yes)}.b-no{background:var(--no-bg);color:var(--no)}
.b-pwa{background:rgba(46,139,87,.15);color:var(--primary)}.b-web{background:var(--alt);color:var(--muted)}
.muted{color:var(--muted);font-size:.85rem}
.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:.85rem}
.times{display:inline-block;margin-left:.4em;color:var(--muted);font-size:.75rem}
.empty{padding:2.5rem 1rem;text-align:center;color:var(--muted)}
.sec{font-size:1.05rem;margin:1.2rem .2rem .6rem}
.opens{font-size:.8rem;white-space:nowrap}.oline{color:var(--muted)}.oline:first-child{color:var(--text);font-weight:700}
.otoggle{border:0;background:none;color:var(--primary);font-weight:700;font-size:.8rem;padding:.2rem 0;text-decoration:underline}
.opens-scroll{max-height:12rem;overflow:auto}
.pager{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;justify-content:space-between;margin:.7rem .1rem 0}
.pager:empty{display:none}.pinfo{color:var(--muted);font-size:.85rem}
.pnav{display:flex;gap:.3rem;align-items:center;flex-wrap:wrap}
.pbtn{min-width:2.1rem;height:2.1rem;padding:0 .6rem;border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text);font-weight:700;font-size:.85rem}
.pbtn.on{background:var(--primary);border-color:var(--primary);color:#fff}.pbtn:disabled{opacity:.4;cursor:default}
.pdots{color:var(--muted);padding:0 .15rem}
.psize{border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text);padding:.4em .8em;font:inherit;font-size:.85rem}
.count{margin:.6rem .2rem;color:var(--muted);font-size:.85rem}
/* People: every field is shown as a labelled card (same as on mobile), laid out in a grid on wide screens. */
/* Access (login / public) settings */
.times-card{padding:1rem 1.2rem;margin:1.4rem 0 0}
.times-card h2{margin:0 0 .6rem;font-size:1.05rem}
.tl{display:flex;flex-wrap:wrap;gap:.3rem .6rem;align-items:baseline;padding:.25rem 0}.tl strong{min-width:9.5rem}
.runs{margin-top:.6rem;font-size:.85rem}.runs .rl{padding:.2rem 0;border-top:1px dashed var(--border);display:flex;flex-wrap:wrap;gap:.3rem .7rem}
.runs a{color:var(--primary);font-weight:700}
.b-ok{background:rgba(46,139,87,.15);color:var(--primary)}.b-bad{background:var(--yes-bg);color:var(--yes)}
.access{margin:1.4rem 0 1rem}
.access summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:.6rem;padding:1rem 1.2rem;font-weight:700;font-size:1.05rem}
.access summary::-webkit-details-marker{display:none}
#access-status{margin-right:auto}
.access summary::after{content:'\25BE';color:var(--muted);transition:transform .2s}
.access[open] summary::after{transform:rotate(180deg)}
.access #access-body{padding:0 1.2rem 1.1rem}
.pinbox{border-color:var(--primary);box-shadow:0 0 0 2px rgba(46,139,87,.25),var(--shadow);margin-bottom:1rem}
.namebar{display:flex;align-items:center;justify-content:space-between;gap:.6rem;flex-wrap:wrap}
.pinbtn{border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text);padding:.25em .9em;font-size:.78rem;font-weight:700}
.namehist{margin-top:.35rem;font-size:.85rem}.nh-line{padding:.05rem 0}.nh-now{font-weight:700}
.people td[data-l="Feature usage"]{grid-column:span 2}
.notif-chips{display:flex;flex-wrap:wrap;gap:.3rem;margin-bottom:.3rem}.notif-h{margin-top:.5rem;font-size:.72rem;font-weight:800;text-transform:uppercase;letter-spacing:.05em;color:var(--muted)}
.notif-line{padding:.3rem 0;border-top:1px dashed var(--border)}.notif-line:first-child{border-top:0}.notif-text{font-weight:600}
.use-line{padding:.1rem 0}.use-line.dim{color:var(--muted)}.use-ico{display:inline-block;width:1.4rem}
.pinbtn.on{background:var(--primary);border-color:var(--primary);color:#fff}
.trackbtn{border:0;border-radius:999px;padding:.3em 1em;font-size:.78rem;font-weight:800;letter-spacing:.02em}
.trackbtn.on{background:var(--primary);color:#fff}.trackbtn.off{background:var(--no-bg);color:var(--no);border:1px solid var(--border)}
.trackbtn:disabled{opacity:.5}
.acc-row{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;margin:.4rem 0}
.acc-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.6rem;margin-top:.6rem}
.acc-form label{display:block;color:var(--muted);font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-bottom:.2rem}
.acc-form input{width:100%;padding:.6em .9em;border:1px solid var(--border);border-radius:.7rem;background:var(--surface);color:var(--text);font:inherit}
.acc-form input:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 3px rgba(46,139,87,.2)}
.abtn{border:0;border-radius:999px;padding:.55em 1.2em;font-weight:700;font-size:.85rem;background:var(--primary);color:#fff}
.abtn.alt{background:var(--alt);color:var(--text);border:1px solid var(--border)}
.abtn:disabled{opacity:.5;cursor:default}
.amsg{font-size:.88rem;margin-top:.5rem}.amsg.err{color:var(--yes)}.amsg.ok{color:var(--primary);font-weight:700}
.awarn{background:var(--yes-bg);color:var(--yes);border-radius:.7rem;padding:.6rem .8rem;font-size:.88rem;margin:.4rem 0}
.people thead{display:none}
.people,.people tbody{display:block;width:100%}
.people tr{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:.7rem 1.4rem;padding:1rem 1.1rem;border-top:1px solid var(--border)}
.people tr:first-child{border-top:0}
.people td{display:block;width:auto;border:0;padding:0;min-width:0}
.people tr:hover td{background:none}
.people tr:hover{background:var(--alt)}
.people td[data-l]::before{content:attr(data-l);display:block;color:var(--muted);font-size:.7rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-bottom:.2rem}
.people td:first-child{grid-column:1/-1;padding-bottom:.3rem;border-bottom:1px dashed var(--border)}
.people td:first-child::before{content:none}
.people td:first-child .name{font-size:1.15rem}
.people .opens-scroll{max-height:14rem}
.people .opens{white-space:normal;overflow-wrap:anywhere}
.tut-btns{display:flex;flex-wrap:wrap;gap:.35rem;margin-bottom:.3rem}
.tbtn{border:1px solid var(--border);border-radius:999px;background:var(--surface);color:var(--text);padding:.3em .8em;font-size:.8rem;font-weight:700}
.city-row{display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.3rem}.city-pick{max-width:100%;padding:.3em .6em;border:1px solid var(--border);border-radius:.6rem;background:var(--surface);color:var(--text);font:inherit;font-size:.85rem}.city-queued{margin-top:.3rem;color:var(--primary);font-weight:700;font-size:.85rem}
.tbtn.on{background:var(--primary);border-color:var(--primary);color:#fff}
.tbtn:disabled{opacity:.5}
@media (max-width:700px){
 thead{display:none}
 table,tbody,tr,td{display:block;width:100%}
 tr{padding:.7rem .9rem;border-top:1px solid var(--border)}
 td{border:0;padding:.12rem 0}
 tr:hover td{background:none}
 td[data-l]::before{content:attr(data-l) ": ";color:var(--muted);font-size:.8rem}
 td.top{display:flex;justify-content:space-between;align-items:center;gap:.5rem;padding-bottom:.35rem}
 td.top::before{content:none}
}
</style></head>
<body>
<header><div class="bar">
 <div><h1>Answers</h1><div class="sub" id="upd"></div></div>
 <div class="actions"><button class="btn" id="refresh">Refresh</button><button class="btn" id="csv">Export CSV</button></div>
</div></header>
<main>
 <div class="stats" id="stats"></div>
 <div class="card times-card" id="tracking" style="margin:0 0 1rem"><h2>Tracking</h2><div id="tracking-body"></div></div>
 <div class="tools">
  <input class="search" id="q" type="search" placeholder="Search name, IP, country, device...">
  <div class="seg" id="seg"><button data-f="all" class="on">All</button><button data-f="yes">Yes</button><button data-f="no">No</button></div>
 </div>
 <h2 class="sec" id="pinhead" hidden>&#128204; Pinned</h2>
 <div class="card pinbox" id="pinbox" hidden><table class="people"><tbody id="pinrows"></tbody></table></div>
 <h2 class="sec">People &amp; app opens</h2>
 <div class="card"><table class="people"><thead><tr><th>Name</th><th>Last opened</th><th>App version</th><th>Device</th><th>Prayers marked</th><th>Feature usage</th><th>Notifications</th><th>Opens</th><th>Yes</th><th>No</th><th>Last answer</th><th>First opened</th><th>IP address</th><th>Country</th><th>Opened as</th><th>App opens</th><th>Welcome popup</th><th>Tasbih</th><th>Settings</th><th>Qibla location</th><th>Checkmark tutorial</th><th>Calendar tutorial</th><th>Tasbih tutorial</th><th>Qibla tutorial</th><th>Show tutorial again</th><th>Set city</th></tr></thead><tbody id="prows"></tbody></table><div class="empty" id="pempty" hidden>No app opens recorded yet.</div></div>
 <div class="pager" id="ppager"></div>
 <h2 class="sec">Answers</h2>
 <div class="card"><table><thead><tr id="head"></tr></thead><tbody id="rows"></tbody></table><div class="empty" id="empty" hidden>No answers match.</div></div>
 <div class="pager" id="pager"></div>
 <div class="count" id="count"></div>
 <div class="card times-card" id="times"><h2>Prayer times</h2><div id="times-body" class="muted">Loading...</div></div>
 <details class="card access" id="access"><summary><span>Admin access</span><span id="access-status"></span></summary><div id="access-body"></div></details>
</main>
<script>
var ALL = __DATA__; var DATA = ALL.answers; var VISITS = ALL.visits; var TRACK = ALL.tracking==='selected'?'selected':'all'; var AUTH = __AUTH__; var CITIES = __CITIES__;
var state = {filter:'all', q:'', sort:'receivedAt', dir:-1, page:1, size:10, ppage:1, psize:10};
// Returns the slice for the current page and draws the pager controls into box.
function paginate(all, pk, sk, box, redraw){
 var size=state[sk], pages=Math.max(1,Math.ceil(all.length/size));
 if(state[pk]>pages)state[pk]=pages; if(state[pk]<1)state[pk]=1;
 var page=state[pk], from=(page-1)*size, items=all.slice(from,from+size);
 var b=$(box); b.textContent='';
 if(all.length<=10){return items}
 var info=el('span','pinfo',(from+1)+'\u2013'+(from+items.length)+' of '+all.length);
 var nav=el('div','pnav');
 function btn(label,target,on,dis){var x=el('button','pbtn'+(on?' on':''),label); x.disabled=!!dis;
  x.onclick=function(){state[pk]=target;redraw()}; nav.appendChild(x)}
 btn('\u2039',page-1,false,page<=1);
 var shown=[]; for(var i=1;i<=pages;i++){if(i===1||i===pages||Math.abs(i-page)<=1)shown.push(i)}
 var prev=0; shown.forEach(function(i){if(i-prev>1)nav.appendChild(el('span','pdots','\u2026')); btn(String(i),i,i===page,false); prev=i});
 btn('\u203A',page+1,false,page>=pages);
 var sel=el('select','psize'); [10,25,50,100].forEach(function(n){var o=el('option','',n+' / page'); o.value=n; if(n===size)o.selected=true; sel.appendChild(o)});
 sel.onchange=function(){state[sk]=+sel.value;state[pk]=1;redraw()};
 b.appendChild(info); b.appendChild(nav); b.appendChild(sel);
 return items}
var $ = function(id){return document.getElementById(id)};
function el(tag, cls, text){var e=document.createElement(tag); if(cls)e.className=cls; if(text!=null)e.textContent=text; return e}
function ago(d){var s=(Date.now()-d.getTime())/1000;
 if(s<60)return 'just now'; if(s<3600)return Math.floor(s/60)+' min ago';
 if(s<86400)return Math.floor(s/3600)+' h ago'; if(s<2592000)return Math.floor(s/86400)+' d ago';
 return d.toLocaleDateString()}
function device(ua){ua=ua||'';var m=ua.match(/OS (\d+)[_.](\d+)/);
 var base=/iPhone/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Mac/.test(ua)?'Mac':'Unknown';
 return base+(m&&base==='iPhone'?' (iOS '+m[1]+'.'+m[2]+')':'')}
var counts={}; DATA.forEach(function(a){var k=a.deviceId||a.ip; counts[k]=(counts[k]||0)+1});
var COLS=[['receivedAt','Time'],['name','Name'],['answer','Answer'],['ip','IP address'],['country','Country'],['standalone','Opened as'],['userAgent','Device']];

function visible(){var q=state.q.toLowerCase();
 var out=DATA.filter(function(a){
  if(state.filter!=='all'&&a.answer!==state.filter)return false;
  if(!q)return true;
  return [a.name,a.ip,a.country,a.userAgent,a.answer,device(a.userAgent)].join(' ').toLowerCase().indexOf(q)>-1});
 out.sort(function(a,b){var x=a[state.sort],y=b[state.sort];
  if(x===y)return 0; return (x>y?1:-1)*state.dir});
 return out}

function renderStats(){
 var people={}; DATA.forEach(function(a){people[a.deviceId||a.ip]=1}); VISITS.forEach(function(v){people[v.deviceId]=1});
 var box=$('stats'); box.textContent='';
 var d=el('div','stat'); d.appendChild(el('div','n',Object.keys(people).length)); d.appendChild(el('div','l','People using the app')); box.appendChild(d)}

function renderHead(){var h=$('head'); h.textContent='';
 COLS.forEach(function(c){var th=el('th',state.sort===c[0]?'sorted':'',c[1]);
  if(state.sort===c[0])th.setAttribute('data-arrow',state.dir>0?'▲':'▼');
  th.onclick=function(){state.page=1;if(state.sort===c[0])state.dir*=-1;else{state.sort=c[0];state.dir=c[0]==='receivedAt'?-1:1}render()};
  h.appendChild(th)})}

function renderRows(){var body=$('rows'); body.textContent=''; var all=visible(); var list=paginate(all,'page','size','pager',renderRows);
 list.forEach(function(a){var d=new Date(a.receivedAt),tr=el('tr'),k=a.deviceId||a.ip;
  var t=el('td','top'), left=el('div'); var nm=el('span','name',a.name||'(no name)'); left.appendChild(nm);
  if(counts[k]>1)left.appendChild(el('span','times','×'+counts[k]));
  t.appendChild(left); t.appendChild(el('span','badge '+(a.answer==='yes'?'b-yes':'b-no'),a.answer==='yes'?'Yes':'No'));
  var tm=el('td'); tm.setAttribute('data-l','Time'); tm.appendChild(el('div','',d.toLocaleString())); tm.appendChild(el('div','muted',ago(d)));
  var ip=el('td','mono',a.ip||'-'); ip.setAttribute('data-l','IP');
  var co=el('td','',a.country||'-'); co.setAttribute('data-l','Country');
  var op=el('td'); op.setAttribute('data-l','Opened as'); op.appendChild(el('span','badge '+(a.standalone?'b-pwa':'b-web'),a.standalone?'Installed app':'Browser'));
  var dv=el('td','muted',device(a.userAgent)); dv.setAttribute('data-l','Device'); dv.title=a.userAgent||'';
  // desktop order: Time, Name, Answer, IP, Country, Opened as, Device
  if(window.matchMedia('(max-width:700px)').matches){[t,tm,ip,co,op,dv].forEach(function(x){tr.appendChild(x)})}
  else{var n2=el('td'); n2.appendChild(left.cloneNode(true)); var an=el('td'); an.appendChild(el('span','badge '+(a.answer==='yes'?'b-yes':'b-no'),a.answer==='yes'?'Yes':'No'));
   [tm,n2,an,ip,co,op,dv].forEach(function(x){tr.appendChild(x)})}
  body.appendChild(tr)});
 $('empty').hidden=all.length>0;
 $('count').textContent=all.length===DATA.length?DATA.length+' answers':all.length+' of '+DATA.length+' answers match'}

// Every open, newest first. Shows the latest 3, with a toggle for the full log.
function opensCell(v){
 var log=(v.opens||(v.recent||[]).map(function(t){return {t:t,ip:''}})).slice().reverse();
 var box=el('div','opens'), open=false;
 var list=el('div'), tog=el('button','otoggle');
 function draw(){list.textContent=''; list.className=open?'opens-scroll':'';
  (open?log:log.slice(0,3)).forEach(function(o){var d=new Date(o.t),line=el('div','oline',d.toLocaleString());
   if(o.ip)line.title=o.ip; list.appendChild(line)});
  tog.textContent=open?'Show less':'Show all '+log.length; tog.hidden=log.length<=3}
 tog.onclick=function(){open=!open;draw()};
 draw(); box.appendChild(list); box.appendChild(tog); return box}

var EVENT_LABELS={hide_button:'Tapped \u201Chide\u201D in the popup',settings_off:'Turned off in Settings',settings_on:'Turned on in Settings',admin_popup_on:'Turned on by the admin',admin_popup_off:'Turned off by the admin',settings_open:'Opened Settings',setting_change:'Changed setting',tasbih_open:'Opened Tasbih',tasbih_count:'Counted',tasbih_reset:'Reset Tasbih',qibla_use:'Used Qibla',name_change:'Changed name',prayer_check:'Marked prayer',qibla_open:'Opened Qibla',notification_seen:'Saw prayer notifications',tutorial_done:'Finished the checkmark tutorial',tutorial_skip:'Skipped the checkmark tutorial',islamic_calendar_open:'Opened Islamic calendar',islamic_tutorial_done:'Finished the calendar tutorial',islamic_tutorial_skip:'Skipped the calendar tutorial',tasbih_tutorial_done:'Finished the tasbih tutorial',tasbih_tutorial_skip:'Skipped the tasbih tutorial',qibla_tutorial_done:'Finished the Qibla tutorial',qibla_tutorial_skip:'Skipped the Qibla tutorial'};
function popupCell(v){
 var box=el('div','opens'), off=!!v.popupOff, log=(v.events||[]).filter(function(e){return ['hide_button','settings_off','settings_on','admin_popup_on','admin_popup_off'].indexOf(e.type)>-1}).reverse(), open=false;
 if(v.hasPopup===false){box.appendChild(el('span','muted','n/a (iPhone only)')); return box}
 box.appendChild(el('span','badge '+(off?'b-no':'b-pwa'),off?'Off':'On'));
 if(AUTH.canConfigure){var sw=el('button','tbtn'+(off?'':' on'),off?'Turn on':'Turn off'); sw.type='button'; sw.style.marginLeft='.5rem';
  sw.title='Shown the next time they open the app on their iPhone';
  sw.onclick=function(){sw.disabled=true; apost('/api/admin/popup',{deviceId:v.deviceId,enabled:off}).then(function(j){
   if(j.ok){v.popupOff=j.popupOff; v.events=(v.events||[]).concat([{t:new Date().toISOString(),type:off?'admin_popup_on':'admin_popup_off'}]); renderPeople()} else {sw.disabled=false; alert(j.error||'Could not save')}})};
  box.appendChild(sw)} else box.appendChild(el('div','muted','Log in to switch it.'));
 var list=el('div'), tog=el('button','otoggle');
 function draw(){list.textContent=''; list.className=open?'opens-scroll':'';
  (open?log:log.slice(0,1)).forEach(function(e){var line=el('div','oline',new Date(e.t).toLocaleString()+' \u2013 '+(EVENT_LABELS[e.type]||e.type)); list.appendChild(line)});
  tog.textContent=open?'Show less':'Show all '+log.length; tog.hidden=log.length<=1}
 tog.onclick=function(){open=!open;draw()};
 draw(); box.appendChild(list); box.appendChild(tog); return box}

function logCell(v,types,summary){
 var box=el('div','opens'), log=(v.events||[]).filter(function(e){return types.indexOf(e.type)>-1}).reverse(), open=false;
 if(summary){var sm=summary(log); if(sm)box.appendChild(sm)}
 if(!log.length){box.appendChild(el('span','muted','Never')); return box}
 var list=el('div'), tog=el('button','otoggle');
 function draw(){list.textContent=''; list.className=open?'opens-scroll':'';
  (open?log:log.slice(0,3)).forEach(function(e){list.appendChild(el('div','oline',new Date(e.t).toLocaleString()+' \u2013 '+(EVENT_LABELS[e.type]||e.type)+(e.detail?': '+e.detail:'')))});
  tog.textContent=open?'Show less':'Show all '+log.length; tog.hidden=log.length<=3}
 tog.onclick=function(){open=!open;draw()};
 draw(); box.appendChild(list); box.appendChild(tog); return box}
function tasbihCell(v){return logCell(v,['tasbih_open','tasbih_count','tasbih_reset'],function(log){
 var opens=log.filter(function(e){return e.type==='tasbih_open'}).length, c=(v.settings||{}).tasbihCount;
 return el('div','',(opens?'Opened '+opens+'x':'')+(c!==undefined?(opens?' \u00B7 ':'')+'count now '+c:''))})}
function tutorialCell(v,doneType,skipType){doneType=doneType||'tutorial_done'; skipType=skipType||'tutorial_skip'; var log=(v.events||[]).filter(function(e){return e.type===doneType||e.type===skipType}).reverse(), box=el('div');
 if(!log.length){box.appendChild(el('span','badge b-web','Not yet')); return box}
 var last=log[0], ok=last.type===doneType;
 box.appendChild(el('span','badge '+(ok?'b-yes':'b-no'),ok?'Completed':'Skipped'));
 box.appendChild(el('div','muted',new Date(last.t).toLocaleString()+(last.detail?' \u00B7 '+last.detail:'')));
 return box}
/* What the person uses: counters from the server (older records are rebuilt from their event log). */
function usageOf(v){if(v.usage)return v.usage;
 var u={calendar:{n:0},tasbih:{opens:0,taps:0,resets:0},settings:{opens:0,changes:0},qibla:{opens:0,uses:0}};
 (v.events||[]).forEach(function(e){var t=e.type,d=e.detail||'',m;
  if(t==='islamic_calendar_open'){u.calendar.n++;u.calendar.last=e.t}
  else if(t==='tasbih_open'){u.tasbih.opens++;u.tasbih.last=e.t}
  else if(t==='tasbih_count'){m=/\+(\d+) taps/.exec(d);u.tasbih.taps+=m?+m[1]:0;u.tasbih.last=e.t}
  else if(t==='tasbih_reset'){u.tasbih.resets++;u.tasbih.last=e.t}
  else if(t==='settings_open'){u.settings.opens++;u.settings.last=e.t}
  else if(t==='setting_change'){u.settings.changes++;u.settings.last=e.t}
  else if(t==='qibla_open'){u.qibla.opens++;u.qibla.last=e.t}
  else if(t==='qibla_use'){u.qibla.uses++;u.qibla.last=e.t}});
 return u}
function usageLine(icon,label,text,last,dim){var d=el('div','use-line'+(dim?' dim':'')); d.appendChild(el('span','use-ico',icon)); d.appendChild(el('strong','',label+': ')); d.appendChild(document.createTextNode(text));
 if(last)d.appendChild(el('span','muted',' \u00B7 last '+ago(new Date(last)))); return d}
function usageCell(v){var u=usageOf(v),box=el('div','usage');
 box.appendChild(usageLine('\uD83D\uDCC5','Calendar page',u.calendar.n?'opened '+u.calendar.n+'\u00D7':'not used',u.calendar.last,!u.calendar.n));
 box.appendChild(usageLine('\uD83D\uDCFF','Tasbih',u.tasbih.opens?'opened '+u.tasbih.opens+'\u00D7 \u00B7 '+u.tasbih.taps+' taps \u00B7 '+u.tasbih.resets+' resets':'not used',u.tasbih.last,!u.tasbih.opens));
 box.appendChild(usageLine('\u2699\uFE0F','Settings',u.settings.opens?'opened '+u.settings.opens+'\u00D7 \u00B7 '+u.settings.changes+' changes':'not used',u.settings.last,!u.settings.opens));
 box.appendChild(usageLine('\uD83E\uDDED','Qibla',(u.qibla.opens||u.qibla.uses)?'opened '+u.qibla.opens+'\u00D7 \u00B7 location used '+u.qibla.uses+'\u00D7':'not used',u.qibla.last,!(u.qibla.opens||u.qibla.uses)));
 var st=v.settings||{}, city=v.city||st.cityName||st.city||'-', hist=v.cityHistory||[];
 var cl=usageLine('\uD83C\uDFD9\uFE0F','City',city,null,false); box.appendChild(cl);
 if(hist.length>1){var h=hist.slice(-5).map(function(e){return e.city+' ('+new Date(e.t).toLocaleDateString()+')'}).join(' \u2192 ');
  box.appendChild(el('div','muted','Changed '+(hist.length-1)+'\u00D7: '+(hist.length>5?'\u2026 \u2192 ':'')+h))}
 return box}
/* Sharing notifications for this person: waiting now, and the history sent -> delivered -> seen. */
var PRAYER_LABEL={fajr:'Fajr',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha'};
function fmtT(iso){return iso?new Date(iso).toLocaleString():'-'}
function notifLogOf(v){var log=(v.notificationLog||[]).slice();
 if(!log.length&&v.notifications)log=v.notifications.map(function(n){return {from:n.from,fromId:n.fromId,key:n.key,date:n.date,sentAt:n.sentAt,text:n.text,seenAt:n.t}});return log}
function notifCell(v){var log=notifLogOf(v).reverse(), pend=v.pending||[], open=false, box=el('div','opens');
 if(!v.sharingOn&&!log.length){box.appendChild(el('span','muted','Sharing is off \u2013 nothing scheduled')); return box}
 var seen=log.filter(function(e){return e.seenAt}).length, delivered=log.filter(function(e){return e.deliveredAt}).length;
 var chips=el('div','notif-chips');
 chips.appendChild(el('span','badge '+(pend.length?'b-no':'b-web'),'\u23F3 Waiting '+pend.length));
 chips.appendChild(el('span','badge b-web','Delivered '+delivered));
 chips.appendChild(el('span','badge b-pwa','\u2713 Seen '+seen));
 box.appendChild(chips);
 function byId(id){for(var i=0;i<VISITS.length;i++){if(VISITS[i].deviceId===id)return VISITS[i]}return null}
 if(pend.length){box.appendChild(el('div','notif-h','Scheduled \u2013 shown the next time they open the app'));
  pend.slice(0,5).forEach(function(n){var d=el('div','notif-line');
   d.appendChild(el('div','',(n.from||'Anonymous user')+' \u00B7 '+(PRAYER_LABEL[n.key]||n.key)+' '+n.date));
   d.appendChild(el('div','muted','sent '+fmtT(n.sentAt))); box.appendChild(d)});
  if(pend.length>5)box.appendChild(el('div','muted','and '+(pend.length-5)+' more'))}
 if(!log.length){return box}
 box.appendChild(el('div','notif-h','History'));
 var list=el('div'), tog=el('button','otoggle');
 function draw(){list.textContent=''; list.className=open?'opens-scroll':'';
  (open?log:log.slice(0,3)).forEach(function(n){var d=el('div','notif-line'), sender=byId(n.fromId);
   var status=n.seenAt?'\u2713 Seen'+(n.channel==='system'?' (system notification)':''):'Delivered, not shown';
   d.appendChild(el('div','',status+' \u00B7 From: '+(n.from||'Anonymous user')+(sender&&sender.name&&sender.name!==n.from?' (now '+sender.name+')':'')));
   d.appendChild(el('div','muted','sent '+fmtT(n.sentAt)+(n.deliveredAt?' \u2192 delivered '+fmtT(n.deliveredAt):'')+(n.seenAt?' \u2192 seen '+fmtT(n.seenAt):'')));
   d.appendChild(el('div','notif-text',n.text?'\u201C'+n.text+'\u201D':(PRAYER_LABEL[n.key]||n.key)+' '+n.date)); list.appendChild(d)});
  tog.textContent=open?'Show less':'Show all '+log.length; tog.hidden=log.length<=3}
 tog.onclick=function(){open=!open;draw()};
 draw(); box.appendChild(list); box.appendChild(tog); return box}
/* Set a person's city from here; it is applied the next time they open the app. */
function cityAdminCell(v){var box=el('div','city-admin');
 if(!AUTH.canConfigure){box.appendChild(el('span','muted','Log in to set the city.')); return box}
 var current=v.city||(v.settings&&(v.settings.cityName||v.settings.city))||'-';
 box.appendChild(el('div','','Now: '+current));
 if(v.pendingCity&&CITIES[v.pendingCity]){var q=el('div','city-queued','\u23F3 Queued: '+CITIES[v.pendingCity]+' \u2013 applied on their next open');
  var cancel=el('button','otoggle','Cancel'); cancel.type='button'; cancel.onclick=function(){apost('/api/admin/city',{deviceId:v.deviceId,city:''}).then(function(j){if(j.ok){v.pendingCity='';renderPeople()}else alert(j.error||'Could not save')})};
  q.appendChild(document.createTextNode(' ')); q.appendChild(cancel); box.appendChild(q)}
 var row=el('div','city-row'), sel=el('select','city-pick'); sel.appendChild(new Option('Choose a city\u2026',''));
 Object.keys(CITIES).forEach(function(code){sel.appendChild(new Option(CITIES[code],code))});
 var btn=el('button','tbtn','Set city'); btn.type='button';
 btn.onclick=function(){if(!sel.value)return; btn.disabled=true; apost('/api/admin/city',{deviceId:v.deviceId,city:sel.value}).then(function(j){
  if(j.ok){v.pendingCity=j.pendingCity;renderPeople()}else{btn.disabled=false;alert(j.error||'Could not save')}})};
 row.appendChild(sel); row.appendChild(btn); box.appendChild(row); return box}
var TUTS=[['welcome','Welcome'],['check','Checkmarks'],['tasbih','Tasbih'],['islamic','Calendar'],['qibla','Qibla']];
function tutorialAdminCell(v){var box=el('div','tut-admin');
 if(!AUTH.canConfigure){box.appendChild(el('span','muted','Log in to queue tutorials.')); return box}
 var pend=v.pendingTutorials||[], row=el('div','tut-btns');
 TUTS.forEach(function(t){var on=pend.indexOf(t[0])>-1, b=el('button','tbtn'+(on?' on':''),(on?'\u2713 ':'')+t[1]); b.type='button';
  b.title=on?'Queued \u2013 shown on their next open. Click to cancel.':'Show this tutorial again the next time they open the app';
  b.onclick=function(){b.disabled=true; apost('/api/admin/tutorial',{deviceId:v.deviceId,tutorial:t[0],on:!on}).then(function(j){
   if(j.ok){v.pendingTutorials=j.pending; renderPeople()} else {b.disabled=false; alert(j.error||'Could not save')}})};
  row.appendChild(b)});
 box.appendChild(row);
 box.appendChild(el('div','muted',pend.length?'\u2713 = shown the next time they open the app':'Tap one to show it on their next open'));
 return box}
var PRAYER_NAMES={fajr:'Fajr',dhuhr:'Dhuhr',asr:'Asr',maghrib:'Maghrib',isha:'Isha',duha:'Duha',tahajjud:'Tahajjud'}, OBLIGATORY=['fajr','dhuhr','asr','maghrib','isha'];
function prayedCell(v){var p=v.prayed||{}, days=Object.keys(p).filter(function(d){return p[d].length}).sort().reverse(), open=false, box=el('div','opens');
 if(!days.length){box.appendChild(el('span','muted','None')); return box}
 var list=el('div'), tog=el('button','otoggle');
 function draw(){list.textContent=''; list.className=open?'opens-scroll':'';
  (open?days:days.slice(0,3)).forEach(function(d){var names=p[d].map(function(k){return PRAYER_NAMES[k]||k}).join(', ');
   list.appendChild(el('div','oline',d+' \u2013 '+p[d].filter(function(k){return OBLIGATORY.indexOf(k)>-1}).length+'/5: '+names))});
  tog.textContent=open?'Show less':'Show all '+days.length+' days'; tog.hidden=days.length<=3}
 tog.onclick=function(){open=!open;draw()};
 draw(); box.appendChild(list); box.appendChild(tog); return box}
function qiblaCell(v){var log=(v.events||[]).filter(function(e){return e.type==='qibla_use'}).reverse(), open=false, box=el('div','opens');
 if(!log.length){box.appendChild(el('span','muted','Never')); return box}
 var list=el('div'), tog=el('button','otoggle');
 function line(e){var d=el('div','oline'); d.appendChild(document.createTextNode(new Date(e.t).toLocaleString()+' \u2013 '));
  var m=/^(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/.exec(e.detail||'');
  if(m){var a=el('a','',e.detail); a.href='https://www.google.com/maps?q='+m[1]+','+m[2]; a.target='_blank'; a.rel='noopener noreferrer'; d.appendChild(a)}
  else d.appendChild(document.createTextNode(e.detail||'')); return d}
 function draw(){list.textContent=''; list.className=open?'opens-scroll':'';
  (open?log:log.slice(0,3)).forEach(function(e){list.appendChild(line(e))});
  tog.textContent=open?'Show less':'Show all '+log.length; tog.hidden=log.length<=3}
 tog.onclick=function(){open=!open;draw()};
 draw(); box.appendChild(el('div','',log.length+' use'+(log.length>1?'s':''))); box.appendChild(list); box.appendChild(tog); return box}
var SETTING_NAMES={theme:'Theme',color:'Color',prayerNames:'Prayer names',language:'Language',city:'City',notes:'Forbidden/recommended notes',welcomePopup:'Welcome popup',prayerSharing:'Shares prayers with others',systemNotifications:'Desktop notifications'};
function settingsCell(v){return logCell(v,['settings_open','setting_change'],function(log){
 var box=el('div'), s=v.settings||{}, opens=log.filter(function(e){return e.type==='settings_open'}).length;
 box.appendChild(el('div','',opens?'Opened Settings '+opens+'x':'Settings not opened'));
 Object.keys(SETTING_NAMES).forEach(function(k){if(s[k]!==undefined&&s[k]!=='')box.appendChild(el('div','muted',SETTING_NAMES[k]+': '+s[k]))});
 return box})}

/* Every name a person has used, oldest first, with when each one was active. */
function nameHistoryBox(v){var h=v.nameHistory||[]; if(h.length<2)return null;
 var box=el('div','namehist'); box.appendChild(el('div','muted','Name history ('+h.length+'):'));
 h.forEach(function(e,i){var from=new Date(e.t).toLocaleString(), to=h[i+1]?new Date(h[i+1].t).toLocaleString():'now';
  var line=el('div','nh-line'); line.appendChild(el('span',i===h.length-1?'nh-now':'',e.name||'(name removed)'));
  line.appendChild(el('span','muted',' \u2013 '+from+' \u2192 '+to)); box.appendChild(line)});
 return box}
/* Pinned people stay at the top (saved in this browser). */
function getPins(){try{return JSON.parse(localStorage.getItem('adminPinned'))||[]}catch(e){return []}}
function setPins(a){try{localStorage.setItem('adminPinned',JSON.stringify(a))}catch(e){}}
function personRow(v,latest,tally,isPinned){var tr=el('tr'),la=latest[v.deviceId];
  function cell(label,node){var td=el('td'); td.setAttribute('data-l',label); td.appendChild(typeof node==='string'?document.createTextNode(node):node); tr.appendChild(td)}
  var nm=el('div','namebar'); nm.appendChild(el('span','name',(isPinned?'\uD83D\uDCCC ':'')+(v.name||'(no name yet)')));
  var pb=el('button','pinbtn'+(isPinned?' on':''),isPinned?'Unpin':'Pin to top'); pb.type='button';
  pb.onclick=function(){var p=getPins(),i=p.indexOf(v.deviceId); if(i>-1)p.splice(i,1); else p.push(v.deviceId); setPins(p); renderPeople()};
  nm.appendChild(pb);
  var unt=null;
  var isT=trackedNow(v), tb=el('button','trackbtn '+(isT?'on':'off'),isT?'Tracking: ON':'Tracking: OFF'); tb.type='button';
  tb.title=isT?'Click to stop tracking this person':'Click to start tracking this person';
  tb.onclick=function(){tb.disabled=true; apost('/api/admin/tracking',{deviceId:v.deviceId,tracked:!isT}).then(function(j){
   if(j.ok){v.tracked=j.tracked; renderTracking(); renderPeople()} else {tb.disabled=false; alert(j.error||'Could not save')}})};
  nm.appendChild(tb);
  if(!isT) unt=el('div','muted','Tracking is off \u2013 only name and device are kept, nothing else is collected. Takes effect on their next app open.');
  var nameBox=el('div'); nameBox.appendChild(nm); if(unt)nameBox.appendChild(unt); var nh=nameHistoryBox(v); if(nh)nameBox.appendChild(nh);
  cell('Name',nameBox);
  // The four things most wanted at a glance come first.
  var f=new Date(v.firstSeen),l=new Date(v.lastSeen);
  var ls=el('div'); ls.appendChild(el('div','',l.toLocaleString())); ls.appendChild(el('div','muted',ago(l))); cell('Last opened',ls);
  cell('App version',el('span','badge b-pwa',v.version?'v'+v.version:'-'));
  var dv=el('span','',device(v.userAgent)); dv.title=v.userAgent||''; cell('Device',dv);
  cell('Prayers marked',prayedCell(v));
  cell('Feature usage',usageCell(v));
  cell('Notifications',notifCell(v));
  cell('Opens',el('span','badge b-pwa',String(v.count)));
  var tl=tally[v.deviceId]||{yes:0,no:0};
  cell('Yes',el('span','badge b-yes',String(tl.yes)));
  cell('No',el('span','badge b-no',String(tl.no)));
  var lac=el('div');
  if(la){lac.appendChild(el('span','badge '+(la.answer==='yes'?'b-yes':'b-no'),la.answer==='yes'?'Yes':'No'));
   var lt=new Date(la.receivedAt); lac.appendChild(el('div','muted',lt.toLocaleString())); lac.appendChild(el('div','muted',ago(lt)))}
  else lac.appendChild(document.createTextNode('-'));
  cell('Last answer',lac);
  cell('First opened',f.toLocaleDateString());
  cell('IP',el('span','mono',v.ip||'-'));
  cell('Country',v.country||'-');
  cell('Opened as',el('span','badge '+(v.standalone?'b-pwa':'b-web'),v.standalone?'Installed app':'Browser'));
  cell('App opens',opensCell(v));
  cell('Welcome popup',popupCell(v));
  cell('Tasbih',tasbihCell(v));
  cell('Settings',settingsCell(v));
  cell('Qibla location',qiblaCell(v));
  cell('Checkmark tutorial',tutorialCell(v));
  cell('Calendar tutorial',tutorialCell(v,'islamic_tutorial_done','islamic_tutorial_skip'));
  cell('Tasbih tutorial',tutorialCell(v,'tasbih_tutorial_done','tasbih_tutorial_skip'));
  cell('Qibla tutorial',tutorialCell(v,'qibla_tutorial_done','qibla_tutorial_skip'));
  cell('Show tutorial again',tutorialAdminCell(v));
  cell('Set city',cityAdminCell(v));
  return tr}

function renderPeople(){var body=$('prows'); body.textContent='';
 var q=state.q.toLowerCase(), latest={}, tally={};
 DATA.forEach(function(a){var k=a.deviceId||a.ip; if(!latest[k]||a.receivedAt>latest[k].receivedAt)latest[k]=a;
  var t=tally[k]||(tally[k]={yes:0,no:0}); if(a.answer==='yes')t.yes++; else t.no++});
 var matches=VISITS.filter(function(v){return !q||[v.name,(v.nameHistory||[]).map(function(e){return e.name}).join(' '),v.ip,v.country,v.userAgent,device(v.userAgent)].join(' ').toLowerCase().indexOf(q)>-1});
 var pins=getPins();
 var pinned=matches.filter(function(v){return pins.indexOf(v.deviceId)>-1}).sort(function(a,b){return pins.indexOf(b.deviceId)-pins.indexOf(a.deviceId)});
 var rest=matches.filter(function(v){return pins.indexOf(v.deviceId)<0});
 var pb=$('pinrows'); pb.textContent=''; pinned.forEach(function(v){pb.appendChild(personRow(v,latest,tally,true))});
 $('pinhead').hidden=$('pinbox').hidden=!pinned.length;
 var list=paginate(rest,'ppage','psize','ppager',renderPeople);
 list.forEach(function(v){body.appendChild(personRow(v,latest,tally,false))});
 $('pempty').hidden=matches.length>0}

function render(){renderStats();renderTracking();renderPeople();renderHead();renderRows();$('upd').textContent='Updated '+new Date().toLocaleTimeString()}

$('q').oninput=function(e){state.q=e.target.value;state.page=1;state.ppage=1;renderRows();renderPeople()};
$('seg').onclick=function(e){var f=e.target.getAttribute('data-f'); if(!f)return; state.filter=f; state.page=1;
 Array.prototype.forEach.call($('seg').children,function(b){b.classList.toggle('on',b===e.target)}); renderRows()};
$('refresh').onclick=function(){location.reload()};
$('csv').onclick=function(){var rows=[['Time (UTC)','Name','Answer','IP','Country','Opened as','User agent']];
 visible().forEach(function(a){rows.push([a.receivedAt,a.name,a.answer,a.ip,a.country,a.standalone?'app':'browser',a.userAgent])});
 var csv=rows.map(function(r){return r.map(function(v){v=String(v==null?'':v); if(/^[=+\-@]/.test(v))v="'"+v; return '"'+v.replace(/"/g,'""')+'"'}).join(',')}).join('\r\n');
 var a=document.createElement('a'); a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv'})); a.download='answers.csv'; a.click()};
window.matchMedia('(max-width:700px)').addEventListener('change',renderRows);

/* ---- Access settings: login email/password and public or private ---- */
function apost(path,body){return fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 .then(function(r){return r.json().catch(function(){return {}}).then(function(j){j.httpStatus=r.status;return j})})}
function field(id,label,type,ph){var w=el('div'),l=el('label','',label),i=el('input'); i.id=id; i.type=type; i.placeholder=ph||''; i.autocomplete=type==='password'?'new-password':'off'; w.appendChild(l); w.appendChild(i); return w}
function renderAccess(){
 var box=$('access-body'); box.textContent='';
 var badge=el('span','badge '+(AUTH.public?'b-no':'b-pwa'),AUTH.public?'Public':'Private'); var ss=$('access-status'); ss.textContent=''; ss.appendChild(badge);
 var st=el('div','acc-row');
 st.appendChild(el('span','muted',AUTH.public?'Public \u2013 anyone with the link can view':'Private \u2013 login required'));
 if(AUTH.loggedIn) st.appendChild(el('span','muted','Logged in'+(AUTH.email?' as '+AUTH.email:'')));
 box.appendChild(st);
 if(!AUTH.canConfigure){
  box.appendChild(el('p','muted','Log in to change the admin email, password or visibility.'));
  var a=el('a','abtn','Log in'); a.href='/admin?login=1'; a.style.display='inline-block'; a.style.textDecoration='none'; box.appendChild(a); return}
 if(!AUTH.hasCredentials) box.appendChild(el('div','awarn','No login is set yet. Anyone who opens this page can set one, so choose an email and password now.'));
 var msg=el('div','amsg');
 var row=el('div','acc-row');
 var pub=el('button','abtn alt',AUTH.public?'Make private (require login)':'Make public (no login)');
 pub.onclick=function(){pub.disabled=true; apost('/api/admin/settings',{public:!AUTH.public}).then(function(j){
   if(j.ok){AUTH.public=j.public; renderAccess()} else {pub.disabled=false; msg.className='amsg err'; msg.textContent=j.error||'Could not save'}})};
 row.appendChild(pub);
 if(AUTH.loggedIn){var out=el('button','abtn alt','Log out'); out.onclick=function(){apost('/api/admin/logout',{}).then(function(){location.href='/admin?login=1'})}; row.appendChild(out)}
 box.appendChild(row);
 box.appendChild(el('div','sec-sub muted',AUTH.hasCredentials?'Change the login':'Create a login'));
 var form=el('div','acc-form');
 form.appendChild(field('a-email','Email','email',AUTH.email||'you@example.com'));
 form.appendChild(field('a-new',AUTH.hasCredentials?'New password (leave empty to keep)':'Password (min 8 characters)','password'));
 if(AUTH.hasCredentials) form.appendChild(field('a-cur','Current password','password'));
 box.appendChild(form);
 var save=el('button','abtn',AUTH.hasCredentials?'Save login':'Create login'); save.style.marginTop='.7rem';
 save.onclick=function(){save.disabled=true; msg.className='amsg'; msg.textContent='Saving...';
  apost('/api/admin/settings',{email:$('a-email').value,newPassword:$('a-new').value,currentPassword:$('a-cur')?$('a-cur').value:''}).then(function(j){
   save.disabled=false;
   if(j.ok){AUTH.hasCredentials=true; AUTH.loggedIn=true; AUTH.email=j.email; AUTH.public=j.public; renderAccess(); var m=$('access').querySelector('.amsg'); if(m){m.className='amsg ok'; m.textContent='Saved. You are logged in.'}}
   else {msg.className='amsg err'; msg.textContent=j.error||'Could not save'}})};
 box.appendChild(save); box.appendChild(msg);
 if(AUTH.recoveryLogin) box.appendChild(el('p','muted','The Cloudflare secrets ADMIN_USER / ADMIN_PASSWORD also work as a recovery login.'));
}
/* ---- Tracking: everyone, or only the people chosen here ---- */
function trackedNow(v){return TRACK==='selected'?v.tracked===true:v.tracked!==false}
function trackedCount(){return VISITS.filter(trackedNow).length}
function renderTracking(){
 var box=$('tracking-body'); box.textContent=''; var sel=TRACK==='selected';
 var st=el('div','tl'); st.appendChild(el('strong','','Mode')); st.appendChild(el('span','badge '+(sel?'b-pwa':'b-ok'),sel?'Only people I choose':'Everyone')); box.appendChild(st);
 box.appendChild(el('p','muted',sel
  ? trackedCount()+' of '+VISITS.length+' people are tracked. Everyone else keeps only a name and device (saved at most once a day) and sends no activity, so it costs almost nothing. Pick people with the button on their card below.'
  : trackedCount()+' of '+VISITS.length+' people are tracked (opens, activity, prayers, notifications). New people are tracked too. Use the Tracking button on a card to switch one person off.'));
 var row=el('div','acc-row'), m=el('div','amsg');
 var sw=el('button','abtn alt',sel?'Mode: track everyone':'Mode: only people I choose');
 sw.onclick=function(){
  if(!sel&&!confirm('Only the people you switch on will be tracked, and new people will not be. People are not changed by this switch, so check the Tracking button on each card. Continue?'))return;
  sw.disabled=true; apost('/api/admin/tracking',{mode:sel?'all':'selected'}).then(function(j){
   if(j.ok){TRACK=j.mode; renderTracking(); renderPeople()} else {sw.disabled=false; m.className='amsg err'; m.textContent=j.error||'Could not save'}})};
 row.appendChild(sw);
 {
  [['Track all listed',true],['Track none',false]].forEach(function(x){
   var b=el('button','abtn alt',x[0]); b.onclick=function(){b.disabled=true; apost('/api/admin/tracking',{all:x[1]}).then(function(j){
    if(j.ok){VISITS.forEach(function(v){v.tracked=x[1]}); renderTracking(); renderPeople()} else {b.disabled=false; m.className='amsg err'; m.textContent=j.error||'Could not save'}})};
   row.appendChild(b)})}
 box.appendChild(row); box.appendChild(m);
}

/* ---- Prayer-time tables: GitHub Action status and "fetch now" ---- */
function tmAgo(iso){return iso?fmtT(iso)+' ('+ago(new Date(iso))+')':'-'}
function tmBadge(run){
 if(run.status!=='completed') return el('span','badge b-pwa','Running');
 if(run.conclusion==='success') return el('span','badge b-ok','Succeeded');
 return el('span','badge b-bad',run.conclusion==='cancelled'?'Cancelled':'Failed')}
function tmLine(label,node){var d=el('div','tl'); d.appendChild(el('strong','',label)); if(typeof node==='string')d.appendChild(el('span','',node)); else d.appendChild(node); return d}
function renderTimes(st,msg){
 var box=$('times-body'); box.textContent=''; box.className='';
 if(!st){box.className='muted'; box.textContent=msg||'Could not load.'; return}
 var live=st.live&&st.live.updatedAt, gh=st.github&&st.github.updatedAt, run=st.runs[0];
 var synced=live&&gh&&live===gh;
 var state=el('span','badge '+(!gh?'b-no':synced?'b-ok':'b-pwa'), !gh?'Unknown':synced?'Live app is up to date':'Deploying...');
 box.appendChild(tmLine('Tables in the live app',live?tmAgo(live):'No record yet'));
 box.appendChild(tmLine('Tables on GitHub',gh?tmAgo(gh):'Could not read'));
 box.appendChild(tmLine('Status',state));
 if(st.live&&st.live.cities) box.appendChild(tmLine('Cities',String(st.live.cities)));
 if(run){
  var r=el('span'); r.appendChild(tmBadge(run)); r.appendChild(document.createTextNode(' '+(run.event==='schedule'?'Scheduled (1 January)':'Started manually')+' \u2013 '+tmAgo(run.createdAt)+' '));
  var a=el('a','','Open on GitHub'); a.href=run.url; a.target='_blank'; a.rel='noopener'; r.appendChild(a);
  box.appendChild(tmLine('Last Action run',r));
  if(run.status==='completed'&&run.conclusion==='success'&&live&&Date.parse(live)<Date.parse(run.createdAt)-60000)
   box.appendChild(el('p','muted','The last run finished but found nothing new. grandmufti.bg is probably still serving the same calendar, so the tables were left as they are.'));
 } else box.appendChild(tmLine('Last Action run',st.githubError||'No runs yet'));
 if(st.githubError&&run) box.appendChild(el('p','muted',st.githubError));
 if(st.runs.length>1){var rs=el('div','runs'); st.runs.forEach(function(x){var l=el('div','rl'); l.appendChild(tmBadge(x)); l.appendChild(el('span','muted',(x.event==='schedule'?'scheduled':'manual')+' \u2013 '+fmtT(x.createdAt))); rs.appendChild(l)}); box.appendChild(rs)}
 var m=el('div','amsg'), row=el('div','acc-row'); row.style.marginTop='.8rem';
 var go=el('button','abtn','Fetch latest times from grandmufti.bg');
 var running=run&&run.status!=='completed';
 if(running||!st.canRun) go.disabled=true;
 go.onclick=function(){if(!confirm('Fetch the prayer times from grandmufti.bg now? If they changed, the app updates itself in a few minutes.'))return;
  go.disabled=true; m.className='amsg'; m.textContent='Starting...';
  apost('/api/admin/times',{action:'run'}).then(function(j){
   if(j.ok){m.className='amsg ok'; m.textContent='Started. The Action takes about a minute; this refreshes by itself.'; pollTimes(12)}
   else {go.disabled=false; m.className='amsg err'; m.textContent=j.error||'Could not start'}})};
 var rf=el('button','abtn alt','Refresh status'); rf.onclick=function(){loadTimes()};
 row.appendChild(go); row.appendChild(rf); box.appendChild(row); box.appendChild(m);
 if(!st.canRun) box.appendChild(el('p','muted','To use the button, add a GITHUB_TOKEN secret to this Worker in Cloudflare (a GitHub token with Actions: read and write on '+st.repo+'). Status above works without it.'));
}
function loadTimes(){return apost('/api/admin/times',{}).then(function(j){if(j.ok)renderTimes(j); else renderTimes(null,j.error||'Could not load')}).catch(function(){renderTimes(null,'Network error')})}
function pollTimes(n){if(n<=0)return; setTimeout(function(){loadTimes().then(function(){pollTimes(n-1)})},10000)}
loadTimes();

renderAccess();
if(!AUTH.hasCredentials)$('access').open=true; /* open it when no login exists yet */
render();
</script></body></html>`;

// Shown instead of the panel when a login is required.
const LOGIN_HTML = String.raw`<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<meta name="color-scheme" content="light dark">
<title>Admin login</title>
<style>
:root{--primary:#2e8b57;--bg:#f2f4f3;--surface:#fff;--text:#1a1f1c;--muted:#6b7280;--border:#e3e7e3;--err:#e11d48}
@media (prefers-color-scheme:dark){:root{--bg:#0c100e;--surface:#161e1a;--text:#f2f5f2;--muted:#94a49d;--border:#313d37;--err:#fb7195}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--text);font:15px/1.45 'Helvetica Neue',Helvetica,Arial,sans-serif;padding:1rem}
form{width:100%;max-width:360px;background:var(--surface);border:1px solid var(--border);border-radius:1rem;padding:1.6rem;box-shadow:0 8px 24px rgba(15,40,25,.12)}
h1{margin:0 0 1rem;font-size:1.3rem;color:var(--primary)}
label{display:block;color:var(--muted);font-size:.75rem;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin:.8rem 0 .25rem}
input{width:100%;padding:.7em .9em;border:1px solid var(--border);border-radius:.7rem;background:var(--surface);color:var(--text);font:inherit}
input:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 3px rgba(46,139,87,.2)}
button{width:100%;margin-top:1.2rem;border:0;border-radius:999px;padding:.75em;background:var(--primary);color:#fff;font:inherit;font-weight:700;cursor:pointer}
button:disabled{opacity:.5}
#err{color:var(--err);font-size:.88rem;margin-top:.8rem;min-height:1.2em}
</style></head>
<body>
<form id="f">
 <h1>Admin login</h1>
 <label for="e">Email</label><input id="e" type="text" autocomplete="username" required>
 <label for="p">Password</label><input id="p" type="password" autocomplete="current-password" required>
 <button id="b" type="submit">Log in</button>
 <div id="err"></div>
</form>
<script>
document.getElementById('f').onsubmit=function(ev){ev.preventDefault();
 var b=document.getElementById('b'),err=document.getElementById('err'); b.disabled=true; err.textContent='';
 fetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:document.getElementById('e').value,password:document.getElementById('p').value})})
 .then(function(r){return r.json().catch(function(){return {}}).then(function(j){
  if(j.ok){location.href='/admin'} else {b.disabled=false; err.textContent=j.error||'Login failed'}})})
 .catch(function(){b.disabled=false; err.textContent='Network error'})};
</script></body></html>`;
