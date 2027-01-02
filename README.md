# Календарче за Намаз (Kalendarche za Namaz)

A Progressive Web App (PWA) that shows daily Muslim prayer (namaz) times for 48 towns and cities in Bulgaria, following the Bulgarian Grand Mufti's calendar and calculation method (the Diyanet convention). Around the prayer times it offers a tasbih counter, a Qibla compass, an Islamic calendar of special days, per-prayer "I prayed it" checkmarks, optional prayer sharing with notifications, and a private admin panel.

The frontend is plain HTML/CSS/JavaScript with **no build step and no npm dependencies**. A small **Cloudflare Worker** (`src/worker.js`) serves it, stores data in **Cloudflare KV**, and hosts the admin panel.

---

## Table of contents

1. [What the app does](#what-the-app-does)
2. [Architecture at a glance](#architecture-at-a-glance)
3. [Repository layout](#repository-layout)
4. [How the app works (frontend)](#how-the-app-works-frontend)
5. [The backend (Worker + KV)](#the-backend-worker--kv)
6. [The admin panel](#the-admin-panel)
7. [Running it locally](#running-it-locally)
8. [Hosting it on Cloudflare](#hosting-it-on-cloudflare)
9. [Deploying changes and versioning](#deploying-changes-and-versioning)
10. [Yearly maintenance checklist](#yearly-maintenance-checklist)
11. [Automatic updates](#automatic-updates)
12. [Forcing things on every device](#forcing-things-on-every-device)
13. [Privacy and data collected](#privacy-and-data-collected)
14. [Troubleshooting](#troubleshooting)
15. [Known issues & limitations](#known-issues--limitations)
16. [Code style](#code-style)

---

## What the app does

| Area | What users get |
|---|---|
| **Prayer times** | Swipeable day cards (about one year, starting yesterday) with Fajr, sunrise, Duha, Dhuhr (Jumu'ah on Fridays), Asr, Maghrib, Isha/Witr and Tahajjud, each with its start **and** end time. A live "сега" (now) marker follows the current prayer. 48 cities. |
| **Special days** | Fridays (gold, Jumu'ah), Ramadan (violet), Eid (rose) and White Days for fasting (teal) get their own card style and a ribbon. |
| **Forbidden / recommended times** | Optional notes (off by default) showing when voluntary prayer is forbidden and the best time for Isha/Witr. |
| **"I prayed it" checkmarks** | A circle next to each prayer; confetti when you tick one. Stored on the device. |
| **Tasbih** | A full-page counter with reset. The count is saved on the device. |
| **Qibla** | A compass page that uses the phone's location and motion sensors to point to the Kaaba. |
| **Islamic days** | A calendar page with Eid, Ramadan, Mawlid, Isra and Mi'raj, Laylat al-Qadr, Ashura, Arafah, White Days and more, each with "what to do". |
| **Prayer sharing** | On by default: people who have it on see a notification when others complete a prayer. Optional desktop (system) notifications. |
| **Personalisation** | Light/dark/system mode, 10 colour themes, Bulgarian/English, prayer-name styles, your name. |
| **Onboarding** | A welcome card and four short tutorials (one per app open, always skippable). |
| **PWA** | Installable, works offline (service worker), install instructions for iPhone. |
| **Admin panel** | Private dashboard of people, their usage, notifications and remote controls. |

Languages: Bulgarian (default) and English. City list: see the `<select id="selected-city">` in `index.html`.

---

## Architecture at a glance

```
 Browser / installed PWA                         Cloudflare
 ┌───────────────────────────────┐   HTTPS   ┌────────────────────────────────┐
 │ index.html + app.js + ...     │◄─────────►│ Worker  (src/worker.js)        │
 │ service-worker.js (offline)   │           │  • serves static files         │
 │ localStorage (settings, tasbih│           │    (assets binding = repo root)│
 │   count, prayer checkmarks…)  │           │  • /api/*  and /admin          │
 └───────────────────────────────┘           │                                │
            ▲                                │  KV namespace "ANSWERS"        │
            │ reads /time-table/<city>.json  │   answers, visits, feed, admin │
            └────────────────────────────────┴────────────────────────────────┘
                                   ▲
                GitHub repo ───────┘  (push → Cloudflare builds and deploys)
                  └─ .github/workflows/update-prayer-times.yml  (yearly data refresh)
```

* **Static assets** (HTML, JS, CSS, images, `time-table/*.json`) are served straight from the repo root by Cloudflare's static-assets feature.
* **Only `/api/*` and `/admin` run the Worker first** (`run_worker_first` in `wrangler.jsonc`); everything else never touches the Worker code.
* **Prayer times are read from JSON files in the browser.** No server is involved in showing times, so the core app works offline.
* **Everything that needs a server** (tracking, admin panel, prayer-sharing feed, remote tutorials/popup/city) goes through the Worker and KV.

---

## Repository layout

```
index.html               Page markup: header, settings page, tasbih/Qibla/Islamic pages, splash screen
style.css                All styles (themes, dark mode, day cards, pages, notifications, tutorials…)
app.js                   Core: translations, prayer-time maths, day cards, settings, themes, city, checkmarks
version.js               window.APP_VERSION = '1.NNN'  (stamped on every commit by a git hook)
hijri.js                 Shared Hijri-date helper (Umm al-Qura, aligned to the official Bulgarian dates)
islamic.js               Islamic calendar page (special days, filters, "what to do")
tasbih.js                Tasbih counter page
qibla.js                 Qibla compass page
prayer-feed.js           Prayer sharing: send, poll, notification cards, desktop notifications
onboarding.js            Scheduler: one onboarding item per app open + the tutorial builder
welcome-tutorial.js      Welcome card            (order 1)
tutorial.js              "Mark your prayers" tutorial   (order 2)
tasbih-tutorial.js       Tasbih tutorial         (order 3)
islamic-tutorial.js      Islamic calendar tutorial (order 4)
qibla-tutorial.js        Qibla tutorial          (order 5)
love-popup.js            Visit/usage tracking for all devices + the iPhone-only "love" popup
service-worker.js        Offline caching (network-first app shell, stale-while-revalidate data)
manifest.json            PWA manifest      (new-manifest.json differs only in its icon list)
fallback.html            Offline fallback page
privacy-policy.html      Public privacy policy
time-table/              48 files, <city>-time.json: the prayer times (keyed by month/day, no year)
images/, images-rounded/ App icons
.well-known/assetlinks.json   Links the site to the Android (Trusted Web Activity) app
src/worker.js            The Cloudflare Worker: API, KV storage, login, admin page
wrangler.jsonc           Worker + assets + KV configuration
.assetsignore            Files that must NOT be published as static assets (src/, README, config…)
.github/workflows/update-prayer-times.yml   Yearly prayer-table refresh
.prettierrc              Formatting rules
.claude/launch.json      Local preview config (npx serve on port 5192)
```

There is no `package.json`; Node is only needed for `npx` tools (serve, wrangler).

---

## How the app works (frontend)

### Start-up
`index.html` loads, in this order: `version.js`, `hijri.js`, `app.js`, then the feature scripts (`tasbih.js`, the tutorials, `qibla.js`, `islamic.js`, `prayer-feed.js`) and finally `love-popup.js`. A splash screen (inline in `index.html`) greets the person by name and language and fades out after about 2.2 s or when the page has loaded.

`app.js` waits for `DOMContentLoaded`, applies translations and settings, fetches the selected city's JSON, builds the Swiper and renders the day cards.

### Prayer times and derived times
Each city file (`time-table/sofia-time.json`) looks like this — keyed by **month** then **day**, with no year, so it is reused every year:

```json
{ "1": { "1": { "down": "6:14", "sunrise": "7:50", "dhuhr": "12:35",
                "asr": "14:49", "maghrib": "17:10", "isha": "18:39" }, "2": { … } }, "2": { … } }
```

`app.js` derives everything else from those six times:

* **Duha** starts 45 minutes after sunrise (`DUHA_MINUTES_AFTER_SUNRISE`) and ends 15 minutes before Dhuhr (`DUHA_ENDS_MINUTES_BEFORE_DHUHR`), which is also when the midday forbidden window starts.
* **Forbidden times:** after Fajr until 15 minutes after sunrise, from 15 minutes before Dhuhr to Dhuhr (not shown on Fridays), and after Asr until Maghrib.
* **Tahajjud** is the last third of the night (Maghrib → next Fajr); the **night midpoint** and **first third** feed the recommended-time note for Isha/Witr.
* **Jumu'ah** replaces Dhuhr on Fridays.
* The rolling year starts **yesterday** and covers 365 days, so "today" is always the second slide. Every slide's height is measured; when the optional notes make a day taller than the screen, the card is shrunk (CSS `zoom`) just enough to fit, because cards deliberately do not scroll.

### Special-day card styles
A card can carry one ribbon and frame colour, chosen in this priority: **Eid** (rose) › **Friday/Jumu'ah** (gold) › **Ramadan** (violet) › **White Day** (teal). Ramadan and Eid come from `RAMADAN_PERIODS` in `app.js` (official Bulgarian dates). White Days (13–15 of each Hijri month, except Ramadan and Dhu al-Hijjah) come from `hijri.js`. The Friday prayer row stays gold even on Eid.

### Hijri dates
`hijri.js` uses the browser's built-in Umm al-Qura calendar and shifts it by up to ±2 days per Hijri year so Ramadan 1 and Shawwal 1 match the entries in `RAMADAN_PERIODS`. **If a year is missing from `RAMADAN_PERIODS`, Hijri dates for that year are unshifted and may be off by a day.**

### Settings (its own full-screen page)
Theme mode, colour theme (10: green, blue, teal, purple, amber, rose, indigo, sky, orange, pink), prayer-name style (default, Arabic, descriptive), show/hide forbidden & recommended notes, prayer sharing, desktop notifications (when the browser supports them), your name, language, and the app version. Colours were audited so text keeps at least 4.5:1 contrast in every theme and in light and dark mode; when you add colours, use the existing `--color-primary-strong` (fill behind white text) and `--color-primary-text` (coloured text) variables.

### City
The default city is **Гоце Делчев** (`gotzedelchev`). A one-time, versioned switch (`CITY_DEFAULT_VERSION` in `app.js`) moves every device to it; afterwards people can change it freely. The admin panel can also set a person's city remotely (see below).

### Prayer checkmarks
Ticking the circle next to Fajr, Dhuhr/Jumu'ah, Asr, Maghrib, Isha (and Duha/Tahajjud) saves `{date: [prayers]}` in `localStorage` (`prayedLog`, pruned after about a year), plays confetti and a "MashaAllah" bubble (bigger when all five are ticked), and reports the tick to the server for the admin panel and the sharing feed.

### Tasbih, Qibla, Islamic days
* **Tasbih** (`tasbih.js`): count saved in `localStorage` (`tasbih-count`); taps are batched into one server event after a pause.
* **Qibla** (`qibla.js`): asks for location (once you tap the button), computes the great-circle bearing to the Kaaba, listens to device orientation (iOS asks for motion permission from the tap) and rotates the dial. The coordinates are sent to the server for the admin panel — the start screen tells the user so.
* **Islamic days** (`islamic.js`): scans the next ~13 months with `HijriUtil` and lists each special day with what to do and what to avoid. Texts are in the file (Bulgarian and English).

### Onboarding (welcome + four tutorials)
`onboarding.js` runs **one** item per app open, in order: welcome → prayer checkmarks → tasbih → Islamic calendar → Qibla. Each is a single short card that can always be skipped. An item is "done" when its `localStorage` key holds its current version; raising the version number shows it again to everyone. The admin can also queue any tutorial for a single person (it is handed over with the next app-open report).

| Item | `localStorage` key | Version constant |
|---|---|---|
| Welcome | `whatsnew-v3-seen` | `'1'` in `welcome-tutorial.js` |
| Checkmarks | `tutorial-prayed-seen` | `version: '2'` in `tutorial.js` |
| Tasbih | `tutorial-tasbih-seen` | `version: '1'` |
| Islamic calendar | `tutorial-islamic-seen` | `version: '1'` |
| Qibla | `tutorial-qibla-seen` | `version: '1'` |

### The iPhone "love" popup
`love-popup.js` (iPhone/iPod only) asks for a name and the question "Обичаш ли ме все още?". The answer is sent to the server. **Whether it shows is decided by the admin panel** (per person); a device that cannot reach the server uses the last answer it saved. The popup also has a "don't show again" button, which switches it off for that person until the admin turns it back on. Tracking in the same file runs on **every** device, not just iPhones.

### Prayer sharing and notifications
Sharing is **on by default**. When a person ticks one of the five obligatory prayers, `prayer-feed.js` posts it to the server (name if set, otherwise "Анонимен потребител"). Every person with sharing on asks the server for new entries when the app opens, when they return to it, and every 30 seconds while it stays open, and shows one card per prayer ("Ана отбеляза, че е изпълнил молитвата Сабах"). Cards can be dismissed by tap, swipe, ✕ or "Скрий всички". On wide screens they appear top-right.

Optional **system notifications** (Settings → Известия на компютъра) use the browser's Notification API, so a notification can pop up while the tab is in the background (desktop browsers only; the tab must stay open). Nothing is delivered when the app is closed — there is no push service.

### Offline and updates
`service-worker.js` precaches the app shell and all 48 city files. Files listed in `APP_SHELL_PATHS` are fetched **network-first** (so a new deploy is picked up on the next load and the cache is only a fallback); time tables are **stale-while-revalidate**. **When you add a new script/CSS file, add it to `APP_SHELL_PATHS` in `service-worker.js`** (otherwise it is not cached for offline use).

### `localStorage` keys used
`themeMode`, `colorTheme`, `prayerNameStyle`, `appLanguage`, `selectedCity`, `cityDefaultVersion`, `show-time-notes`, `prayedLog`, `tasbih-count`, `love-popup-name`, `love-popup-device` (random anonymous device id), `love-popup-enabled`, `prayerSharing`, `prayerSharingNotice`, `feedLastSeen`, `systemNotifications`, `cookieConsent`, plus the tutorial keys above.

---

## The backend (Worker + KV)

`src/worker.js` is a single ES-module Worker. Requests that are not `/api/*` or `/admin` fall through to static assets (`env.ASSETS`).

### Endpoints

| Method & path | Purpose |
|---|---|
| `POST /api/answer` | The love-popup answer (yes/no), with IP, country and device. |
| `POST /api/visit` | One call per app open: counts opens, stores device info, version, settings, city, prayer marks; **returns** tutorials queued by the admin, the popup on/off state and a city set by the admin. |
| `POST /api/event` | Usage events (tasbih, settings, calendar, Qibla, tutorials, name changes, prayer ticks, notifications seen…). Also updates per-person usage counters. |
| `POST /api/feed/optin` | Turn sharing on/off for a device (off deletes what it shared). |
| `POST /api/feed` · `GET /api/feed` | Share/un-share a prayer · read what others shared (no device ids are ever returned). |
| `GET /admin` | The admin page (login page, or the panel when allowed). |
| `GET /api/answers` | All data as JSON. Always requires login (session cookie or HTTP Basic). |
| `POST /api/admin/login` · `/logout` | Email + password login; 7-day session cookie (HttpOnly, Secure, SameSite=Strict). |
| `POST /api/admin/settings` | Change the login email/password or make the panel public/private. |
| `POST /api/admin/tutorial` · `/popup` · `/city` | Queue a tutorial, switch the popup, or set a city for one person. |

Admin POSTs check the `Origin` header (same-origin only) and need a login once one exists.

### KV data model (binding `ANSWERS`)

| Key | Value |
|---|---|
| `<ISO time>-<random>` | One love-popup answer. |
| `visit:<deviceId>` | A person: name and name history, IP, country, device, version, counts, every open (last 5000), events (last 400), settings snapshot, usage counters, city and city history, prayer marks, notification log, queued tutorials/city, popup state. |
| `feedopt:<deviceId>` | Present when the device has sharing on. |
| `feed:<date>:<prayer>:<deviceId>` | A shared prayer (`{n: name, t: time}`), expires after 2 days, deleted when un-ticked. |
| `config:admin` | Admin login email, salted PBKDF2 password hash, public/private flag. |
| `session:<sha256>` | A logged-in session (7-day TTL). |
| `rl:<ip>` | Failed-login counter (15-minute TTL; 8 failures block that IP). |

Caps keep records bounded (events 400, opens 5000, name history 50, notification log 100, city history 30). KV is eventually consistent, so an admin change may take a moment to be visible in another region.

---

## The admin panel

Open `https://<your-worker-url>/admin`.

**Access** (collapsible section at the bottom of the page)
* A login email + password can be created there (password ≥ 8 characters, stored only as a salted PBKDF2-SHA256 hash). Once a login exists, only a logged-in admin can change settings — even while the page is public.
* **Public / Private:** public means anyone with the link can *view* the page (they still cannot change anything); private shows a login page. The initial state comes from `ADMIN_PUBLIC` in `wrangler.jsonc`; after that, the panel's own choice wins.
* Secrets `ADMIN_USER` / `ADMIN_PASSWORD` (set in Cloudflare) always work as a recovery login.
* **First-time warning:** until a login exists, anyone who opens the page can create one. Create yours straight after the first deploy.

**People** (one card per device; pin people to the top — pins are saved in your browser)
* Last opened, app version, device, prayers marked, **feature usage** (calendar, tasbih, settings, Qibla, city and city history), **notifications** (⏳ waiting now, and sent → delivered → seen history), opens, yes/no answers, IP and country, every app open, welcome popup state, tasbih, settings, Qibla locations, and tutorial completion.
* **Controls:** show a tutorial again on their next open, switch the iPhone popup on/off, set their city (applied on next open).
* Name history shows every name a person used.

**Tracking** (card under the top number, plus a button on every person's card)
* Every person's card has a **Tracking: ON / OFF** button. Switching a person OFF stops all activity collection for them (opens, activity, prayers, notifications); ON resumes it. It takes effect on their next app open, and their old data is kept.
* **Mode** decides the default for people you have not touched:
  * **Everyone** (default): everyone is tracked, new people too, except people you switched OFF.
  * **Only people I choose:** only people switched ON are tracked; new people start untracked.
* An untracked device keeps just a tiny record (id, name, device, last seen, written at most once a day) so you can find it and switch it on, and its app stops sending activity altogether, which saves Worker and KV usage.
* *Track all listed* / *Track none* switch everyone in the list at once.
* Things that are features, not tracking, still work for untracked people: the welcome popup and its on/off switch, tutorials and city set from the admin, and prayer sharing itself. Their sharing-notification delivery/seen history is not recorded. The yes/no answers are unaffected.
* KV: `config:tracking` (`{mode}`) and a `tracked` flag on each `visit:<deviceId>` record (the app remembers the answer in `localStorage.trackingOff`).

**Prayer times** (card above *Admin access*)
* Shows when the tables **in the live app** and **on GitHub** were last changed (read from `time-table/meta.json`, which the Action rewrites whenever it commits), a badge *Live app is up to date* / *Deploying...*, the last Action run (succeeded / failed / running, scheduled or manual, link to GitHub) and the last few runs. If the last run succeeded but the tables did not change, it says grandmufti.bg had nothing new.
* **Fetch latest times from grandmufti.bg** starts the same GitHub Action on demand. It needs the `GITHUB_TOKEN` secret (below); without it the card is a read-only status view. Only one run can be active, and requests are limited to one per minute. If the times changed, the Action commits them and Cloudflare redeploys within a few minutes; the card refreshes itself meanwhile.
* Setup: create a GitHub fine-grained personal access token limited to this repository with **Actions: Read and write** and **Contents: Read**, then add it as a Worker secret named `GITHUB_TOKEN` (`npx wrangler secret put GITHUB_TOKEN`, or Dashboard → Worker → Settings → Variables and Secrets). Optional variable `GITHUB_REPO` (`owner/name`) if the repo ever moves. Never put the token in the repo.

The page's top number is the count of people using the app.

---

## Running it locally

**Frontend only** (prayer times, settings, tasbih, Qibla, Islamic days — no tracking/admin/sharing, because `/api/*` does not exist):

```bash
npx serve .            # or:  python3 -m http.server 8000
```

**Full stack** with the Worker and a local KV, using Cloudflare's Wrangler (this is the standard Wrangler workflow; it was not run as part of writing this README):

```bash
npx wrangler dev
```

Then open the printed URL. Wrangler keeps a local, throw-away KV, so the admin panel starts empty (no login yet: create one).

Tips
* Geolocation, motion sensors, notifications and the service worker need **HTTPS or `localhost`**.
* The service worker caches aggressively; while developing use DevTools → Application → "Update on reload", or unregister it.
* Test pages on a phone-sized window; most users are on phones.
* Append `?login=1` to `/admin` to force the login page even when the panel is public.

---

## Hosting it on Cloudflare

The app runs as a **Cloudflare Worker with static assets** (not Cloudflare Pages: Pages projects cannot have the KV binding this app needs).

### Current production setup
* Worker name `kalendarche-za-namaz` → `https://kalendarche-za-namaz.<account-subdomain>.workers.dev`.
* Connected to the GitHub repo **`path-to-paradise/kalendarche-za-namaz`** through Cloudflare *Workers Builds* (Worker → Settings → Builds). Build command: empty. Deploy command: `npx wrangler deploy`.
* A KV namespace bound as `ANSWERS` (its id is in `wrangler.jsonc`).

### Setting it up from scratch
1. **Cloudflare account** → install and log in: `npx wrangler login`.
2. **Create the KV namespace:** `npx wrangler kv namespace create ANSWERS` and copy the printed id into `kv_namespaces[0].id` in `wrangler.jsonc`.
3. **Check `wrangler.jsonc`:**
   ```jsonc
   {
     "name": "kalendarche-za-namaz",          // must match the Worker's name in the dashboard
     "main": "src/worker.js",
     "compatibility_date": "2025-01-01",
     "assets": { "directory": ".", "binding": "ASSETS", "run_worker_first": ["/api/*", "/admin"] },
     "vars": { "ADMIN_PUBLIC": "true" },     // starting value only; the admin panel overrides it
     "kv_namespaces": [{ "binding": "ANSWERS", "id": "<your namespace id>" }]
   }
   ```
   `.assetsignore` keeps `src/`, `README.md`, `wrangler.jsonc` and other non-site files out of the published assets.
4. **Deploy once:** `npx wrangler deploy`.
5. **(Optional) recovery secrets:** `npx wrangler secret put ADMIN_USER` and `ADMIN_PASSWORD` (or Dashboard → Worker → Settings → Variables and Secrets). Never put these in the repo.
6. **Create the admin login:** open `/admin` and create an email + password under *Admin access*, then switch the panel to private if you want.
7. **Auto-deploy from GitHub:** Dashboard → Worker → Settings → Builds → Connect to Git → choose the repo and branch `main`. Every push then builds and deploys.
8. **(Optional) custom domain:** Worker → Settings → Domains & Routes → add a custom domain. Keep `.well-known/assetlinks.json` reachable at `/.well-known/assetlinks.json` if you use the Android (TWA) app, and check that URL after deploying.

After changing the repo connection or Worker name, make sure the dashboard name and `name` in `wrangler.jsonc` still match, or deploys will fail or create a second Worker.

---

## Deploying changes and versioning

1. Edit, test locally, commit, `git push` to `main`. Cloudflare builds and deploys automatically (if connected, see above).
2. Users get the new version on their next open: the app shell is network-first, and the service worker takes over immediately.
3. If you add a new file that the app loads, list it in `APP_SHELL_PATHS` in `service-worker.js`.

**App version stamp.** `version.js` holds `window.APP_VERSION = '1.N'`, where N is the commit number. It is shown in Settings and reported to the admin panel so you can see who runs which version. A local git hook writes it on every commit. The hook is **not stored in git**, so recreate it on any new machine:

```sh
#!/bin/sh
# .git/hooks/pre-commit  (make it executable: chmod +x .git/hooks/pre-commit)
n=$(( $(git rev-list --count HEAD 2>/dev/null || echo 0) + 1 ))
printf "window.APP_VERSION = '1.%s';\n" "$n" > version.js
git add version.js
```

Without the hook the app still works; the version number just stops increasing.

---

## Yearly maintenance checklist

Do this every January (most of step 1 is automated, see the next section):

1. **Prayer tables (`time-table/*.json`).** The GitHub Action below refreshes them on 1 January from grandmufti.bg. Check that it ran (Actions tab) and that the commit landed. If the Mufti's site had not published the new year yet, the run changes nothing: re-run it manually (*Actions → Update prayer time tables → Run workflow*) once the calendar is published. Spot-check a city against the published calendar.
2. **Ramadan and Eid dates.** These depend on moon sighting and are announced late. Add the next year to `RAMADAN_PERIODS` near the top of `app.js`:
   ```js
   { start: new Date(2028, 0, 28), end: new Date(2028, 1, 25), eidStart: new Date(2028, 1, 26), eidDays: 2 }
   ```
   Use estimates early (mark them with a comment) and correct them when the office announces the official dates. The same list aligns the Hijri calendar, so a missing year can make Hijri dates off by a day. **The rolling year already reaches Ramadan 1449 (≈ late January 2028), so add it early.**
3. **Leap years.** Tables may lack 29 February; the app falls back to 28 February automatically (see [Known issues](#known-issues--limitations)), so no action is needed.
4. **Year in titles.** The page title and `pageTitle` strings (both languages) in `app.js` and `index.html` still say "2025"; update or remove the year.
5. **Optional forced refreshes:** raise `CITY_DEFAULT_VERSION` (city) or a tutorial's version number only if you want to force something on everyone (see below).
6. **Verify:** open the deployed site, check today's times against the official calendar, open `/admin`, and check the "App version" of recent visitors.

---

## Automatic updates

### 1. Automatic deploys (code)
Workers Builds (see [Hosting](#hosting-it-on-cloudflare), step 7) deploys every push to `main`. This also deploys commits made by the GitHub Action below, because Cloudflare listens to pushes, whoever makes them.

### 2. Automatic yearly prayer tables (data)
`.github/workflows/update-prayer-times.yml` runs on GitHub's servers at **01:00 UTC on 1 January** (03:00 in Sofia) and can be started by hand (*Run workflow*). It:

1. checks out this repo and the converter repo `path-to-paradise/convert-grantmufti-prayer-table-to-json`,
2. runs the converter, which downloads the current calendar from grandmufti.bg into JSON,
3. **validates** every city (12 months, at least 28 days each, every time `H:MM`), failing the whole run if anything is off,
4. copies the files into `time-table/` and, only if something changed, writes `time-table/meta.json` (timestamp, trigger, run id) and commits and pushes "Update prayer time tables for <year>".

You can watch all of this, and start a run, from the **Prayer times** card in the admin panel (see above).

Requirements and caveats
* GitHub Actions must be enabled for the repository, and the workflow needs write access (`permissions: contents: write` is declared in the file; if pushes are rejected, check *Settings → Actions → General → Workflow permissions*).
* The converter repo must exist and stay accessible.
* GitHub **disables scheduled workflows in a public repository after 60 days without repository activity** — re-enable it in the Actions tab if that ever happens, and check the run each January.
* The converter returns whatever year the Mufti's site serves. If the new calendar is published after 1 January, the run quietly changes nothing; run it again later, or add more cron dates (for example `'0 1 5 1 *'` and `'0 1 15 1 *'`) next to the existing one.

### 3. What is **not** automatic
* Ramadan/Eid dates (`RAMADAN_PERIODS`) — they need a human, because they depend on the official announcement.
* The year in the page title.
* Anything in the Cloudflare dashboard (secrets, domains).

### 4. How users get updates
The service worker fetches the app shell network-first, so users pick up a new deploy the next time they open the app online. Offline users keep working with the last cached copy.

---

## Forcing things on every device

| Goal | How |
|---|---|
| Put everyone on a city | Raise `CITY_DEFAULT_VERSION` in `app.js` (and change `DEFAULT_CITY` if needed). Runs once per device on its next open. |
| Show a tutorial/welcome again to everyone | Raise that item's version (table above). |
| Set one person's city / tutorial / popup | Admin panel → the person's card. Applied on their next open. |
| Show everyone a new onboarding item | Add a file like the existing tutorials using `Onboarding.createTutorial` and register it with the next `order`. |

---

## Privacy and data collected

The app records, for every device (an anonymous random id; no accounts): time and IP of each open, country, device/browser, installed-vs-browser, app version, name if given (and its history), settings, city (and history), which pages were opened, tasbih counts, prayer ticks, tutorial progress, Qibla locations when the user uses the compass, which sharing notifications were shown, and (iPhone) the popup answers. With prayer sharing on (the default), the prayer, the name (or "Анонимен потребител") and the time are shown to other people who also have it on; switching it off deletes what was shared.

`privacy-policy.html` describes this and must be kept in sync with the code. **Prayer activity is sensitive religious information**; in the EU/Bulgaria such data normally needs a person's clear, informed opt-in. Before going public, consider making sharing opt-in, adding a one-time notice, and reviewing the cookie/consent text (Google Analytics only loads after the user accepts the banner, `GA_MEASUREMENT_ID` in `app.js`).

---

## Troubleshooting

| Problem | What to check |
|---|---|
| Blank screen / "Cannot read properties of undefined (reading 'down')" | A day is missing in a `time-table` file other than 29 February (which is handled). Check that file's JSON. |
| Changes don't appear | Hard-refresh; unregister the service worker; confirm the deploy finished in Cloudflare (Worker → Deployments) and that the newest version has 100% of traffic. |
| Deploy fails: "Bindings cannot be added to a Worker that only has static assets" | You created a Pages project or the Worker has no `main`. Use the Worker + `wrangler.jsonc` setup above. |
| Push from a machine is rejected (403) | That GitHub account has no write access to the connected repo; push from an account that does. |
| `/admin` is blank or says "Log in first" | A login exists now: use *Log in* (or the recovery secrets). |
| Locked out of the admin | Log in with the `ADMIN_USER`/`ADMIN_PASSWORD` secrets. If those are not set, delete the KV key `config:admin` (Dashboard → KV → ANSWERS) to reset the login; the panel then falls back to `ADMIN_PUBLIC` in `wrangler.jsonc` (public if it is `"true"`), so set a new login immediately. |
| No notifications appear | Sharing must be on in both people's Settings; notifications arrive within 30 s while the app is open; desktop notifications need the browser permission. |
| Qibla compass does not move | Needs HTTPS, location permission and (on iPhone) "Motion & Orientation" permission; desktops usually have no compass. |
| Hijri dates off by a day | Add the missing year to `RAMADAN_PERIODS`. |
| The yearly workflow did not run | Actions tab → check it is enabled; run it manually. |
| Everyone suddenly sees the tutorial/city reset | A version constant was raised (see *Forcing things*). |

---

## Known issues & limitations

* **29 February is missing from the time tables (handled in code).** The Mufti tables have no 29 February, but 2028 is a leap year. `getDayTimes()` in `app.js` falls back to the closest earlier day of the month (28 February), so the app renders 29 February 2028 with 28 February's times (about a minute off). If a future table does include the 29th, it is used automatically.
* **No real push notifications.** Notifications appear while the app is open (including a background tab). Reaching people with the app closed would need Web Push and a push service.
* **No accounts.** People are anonymous device ids; prayer sharing is a single community feed open to anyone who has it on, and names are whatever people type.
* **Tracking applies to every device**, including the admin tooling described above; see Privacy.
* The admin page is public by default until a login is created (an intentionally temporary starting state).
* Stored records are capped (see the KV table), so very active people lose their oldest log entries.
* `wrangler dev` is documented but was not run while writing this README.

---

## Code style

Formatted with [Prettier](https://prettier.io/) (`.prettierrc`: 4 spaces, single quotes, no trailing commas, semicolons). The frontend uses plain browser JavaScript (no modules, no transpiling), so keep to features supported by current Safari, Chrome, Firefox and Edge. The admin page in `src/worker.js` is one big template literal: do not use backticks or `${}` inside its client-side script.
