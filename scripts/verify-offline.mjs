// The PWA's offline gate. Serves a production build, loads it and plays one
// bundled scenario, which is what makes the service worker
// (src/platform/serviceWorker.js) keep it; then **stops the server** and
// checks the startup screen comes back with every card, that scenario starts
// again (and by a `?scenario=` link), and one never played does not. Then
// Exile III, which has a route of its own: never played (it says so), already
// converted, and converted by an older build. Then a deploy soon after a visit, and a
// connection that is up but carries nothing. The dev server has no worker, so this needs a build:
//   npx vite build --outDir /tmp/boe-site
//   node scripts/verify-offline.mjs /tmp/boe-site      # serves it on :4173
//
// Stopping the server, not Playwright's `context.setOffline`: that cuts the
// page off but not the worker's own fetches, so with it a scenario never
// cached still loads "offline", straight through the worker.
import { chromium } from 'playwright';
import {
  cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const SHOTS = process.env.SHOTS_DIR ?? '/tmp/exile-shots';
mkdirSync(SHOTS, { recursive: true });
const outDir = process.argv[2] ?? '/tmp/boe-site';
const port = process.env.PORT ?? '4173';
const url = `http://localhost:${port}/blades-of-exile-ts/`;

// The published site won't serve every file in a build, and the worker's
// install (`cache.addAll`) fails whole on a single 404 — so a precache entry
// GitHub Pages can't serve leaves the real site with no worker. That happened: `data/dialogs/.gitignore` was listed for
// seven weeks. Pages serves no dotfiles, and under Jekyll (no `.nojekyll`)
// nothing starting with `_` either.
const sw = readFileSync(join(outDir, 'sw.js'), 'utf8');
const precache = JSON.parse(/const PRECACHE = \/\*\* @type \{string\[\]\} \*\/ \((\[.*?\])\);/s.exec(sw)?.[1] ?? 'null');
if (!Array.isArray(precache)) throw new Error(`${outDir}/sw.js: no PRECACHE list`);
let jekyll = true;
try { readFileSync(join(outDir, '.nojekyll')); jekyll = false; } catch { /* Pages runs Jekyll */ }
const unservable = precache.filter((p) => p.split('/').some((seg) => seg.startsWith('.') || (jekyll && seg.startsWith('_'))));
if (unservable.length > 0) {
  console.error(`FAIL: the worker precaches files GitHub Pages won't serve: ${unservable.join(', ')}`);
  process.exit(1);
}

// Served the way GitHub Pages does: every file reusable for ten minutes, no
// dotfiles. `site` is what's published, so a test can deploy another build;
// with `stalled`, connections open and nothing ever comes back.
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.gif': 'image/gif', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json',
};
const BASE = '/blades-of-exile-ts/';
let site = outDir;
let stalled = false;
const server = createServer((req, res) => {
  if (stalled) return;
  const path = decodeURIComponent(req.url.split('?')[0]);
  const rel = normalize(path.slice(BASE.length) || 'index.html');
  const file = join(site, rel);
  const ok = path.startsWith(BASE) && !rel.split('/').some((seg) => seg.startsWith('.'))
    && existsSync(file) && statSync(file).isFile();
  if (!ok) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'max-age=600' });
  res.end(readFileSync(file));
});
const startServer = () => new Promise((res, rej) => { server.once('error', rej).listen(Number(port), res); });
const stopServer = () => new Promise((res) => { server.close(res); server.closeAllConnections(); });
await startServer();

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const context = await browser.newContext({ viewport: { width: 1280, height: 960 } });
const page = await context.newPage();
let errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
page.on('requestfailed', (r) => errors.push(`request failed: ${r.url()} (${r.failure()?.errorText})`));
// Chromium logs a 404 without saying which URL, so 404s are judged by their
// responses instead: offline, only one kind is expected. A library preview
// is kept only once shown, and the startup screen shows each lazily, so those
// never scrolled to come back 404 (the card drops them).
const EXPECTED_404 = [/\/library\/previews\//];
let notFound = [];
page.on('response', (r) => { if (r.status() === 404) notFound.push(r.url()); });
const realErrors = () => [
  ...errors.filter((e) => !e.includes('status of 404')),
  ...notFound.filter((u) => !EXPECTED_404.some((re) => re.test(u))).map((u) => `404: ${u}`),
];
const failures = [];
const check = (ok, what) => { if (!ok) failures.push(what); };

/**
 * From the startup screen, a new game into the start town. The first time,
 * a party is made on the way in (new-party.xml, then the party editor); after
 * that the party in memory goes straight in. Either way the intro comes up.
 */
const newGame = async (title) => {
  await page.waitForSelector('.startup .startup-choice', { timeout: 30000 });
  await page.locator('.startup .startup-choice', { hasText: title }).first().click();
  for (;;) {
    const up = await (await page.waitForFunction(() => {
      const names = window.__dialogs?.active?.def?.byName;
      return ['okay', 'delete6', 'str1'].find((n) => names?.has(n));
    }, null, { timeout: 30000 })).jsonValue();
    await page.keyboard.press('Enter'); // Create; the editor's Done; the intro's Done
    if (up === 'str1') break;
    await page.waitForFunction((n) => !window.__dialogs?.active?.def?.byName.has(n), up);
  }
  await page.waitForTimeout(600);
  return page.evaluate(() => ({ inTown: window.__session.inTown, town: window.__session.univ.town?.record.name }));
};
const cacheNames = () => page.evaluate(() => caches.keys());

// 1. Online: the worker installs and takes the page; Valley is played.
await page.goto(url);
await page.waitForSelector('.startup .startup-choice', { timeout: 30000 });
await page.evaluate(async () => {
  await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller) {
    await new Promise((res) => navigator.serviceWorker.addEventListener('controllerchange', res, { once: true }));
  }
});
const online = await newGame('Valley of Dying Things');
check(online.inTown, 'online: the new Valley game did not start in its town');
// The rest of Valley downloads after the files the game asked for first.
check(await page.evaluate(async () => {
  for (let i = 0; i < 150; i++) {
    const name = (await caches.keys()).find((n) => n.startsWith('boe-scenario-valleydy-'));
    if (name !== undefined && (await (await caches.open(name)).keys()).length > 50) return true;
    await new Promise((r) => { setTimeout(r, 200); });
  }
  return false;
}), 'online: Valley was not kept');
const cached = await cacheNames();
console.log('CACHES:', cached.join(', '));
check(!cached.some((n) => /^boe-scenario-(?!valleydy-)/.test(n)), 'a scenario never played was cached');
check(!await page.evaluate(async () => (await (await caches.open('boe-runtime-1')).keys()).some((r) => r.url.endsWith('.EXE'))),
  'the Exile III installer was cached without Exile III being played');

// 2. Offline: the startup screen, every card, and Valley again.
await stopServer();
errors = [];
notFound = [];
await page.goto(url);
await page.waitForSelector('.startup .startup-choice', { timeout: 30000 });
const cards = await page.evaluate(() => [...document.querySelectorAll('.startup-card strong')].map((e) => e.textContent));
await page.screenshot({ path: `${SHOTS}/offline-00-startup.png` });
console.log('CARDS:', JSON.stringify(cards));
check(['Valley of Dying Things', 'A Small Rebellion', 'The Za-Khazi Run', 'Bandit Busywork']
  .every((t) => cards.includes(t)), 'offline: a bundled scenario is missing from the startup screen');
const offline = await newGame('Valley of Dying Things');
await page.screenshot({ path: `${SHOTS}/offline-01-start-town.png` });
console.log('OFFLINE START TOWN:', JSON.stringify(offline));
check(offline.inTown, 'offline: the new Valley game did not start in its town');

// A page's query string isn't part of what was cached; it still loads.
await page.goto(`${url}?scenario=valleydy`);
await page.waitForFunction(() => window.__session?.inTown, null, { timeout: 30000 });
await page.screenshot({ path: `${SHOTS}/offline-02-query.png` });
check(realErrors().length === 0, `offline: ${realErrors().join(' | ')}`);
console.log('LIBRARY PREVIEWS NOT KEPT (404 offline):', notFound.filter((u) => u.includes('/library/previews/')).length);

// 3. Offline, a scenario never played: not there, and the page says so.
errors = [];
await page.goto(`${url}?scenario=stealth`);
await page.waitForTimeout(3000);
const unplayed = await page.evaluate(() => ({
  started: window.__session?.inTown === true, status: document.getElementById('status')?.textContent,
}));
await page.screenshot({ path: `${SHOTS}/offline-03-unplayed.png` });
console.log('UNPLAYED OFFLINE:', JSON.stringify(unplayed));
check(!unplayed.started, 'offline: a scenario never played started anyway');
check(/isn't saved for offline play/.test(unplayed.status ?? ''), `offline: a scenario never played said "${unplayed.status}"`);

// …and the same by its card, from the startup screen the link goes back to.
await page.click('#status a');
await page.waitForSelector('.startup .startup-choice', { timeout: 30000 });
await page.locator('.startup .startup-choice', { hasText: 'A Small Rebellion' }).first().click();
await page.waitForFunction(() => /isn't saved for offline play/.test(document.getElementById('status')?.textContent ?? ''),
  null, { timeout: 30000 }).catch(() => failures.push('offline: an unplayed card did not say it is not saved'));

// 4. Exile III. Never played online, it isn't there offline and says so.
// Played once, it starts offline from the converted copy alone, with the
// installer gone, and still does when another build made that copy.
const exile3 = async (what) => {
  await page.goto(`${url}?scenario=exile3`);
  await page.waitForFunction(() => window.__session || /Error|isn't saved/.test(document.getElementById('status')?.textContent ?? ''),
    null, { timeout: 90000 }).catch(() => {});
  const got = await page.evaluate(() => ({
    started: window.__session !== undefined, status: document.getElementById('status')?.textContent,
    statusSeen: document.getElementById('status')?.checkVisibility() === true,
  }));
  console.log(`EXILE III, ${what}:`, JSON.stringify(got));
  return got;
};
// The HTTP cache as well, which would otherwise stand in for the network.
const clearHttpCache = async () => (await context.newCDPSession(page)).send('Network.clearBrowserCache');
const dropInstaller = async () => {
  await page.evaluate(() => caches.delete('boe-runtime-1'));
  await clearHttpCache();
};
const ageConversion = () => page.evaluate(() => new Promise((res, rej) => {
  const open = indexedDB.open('exile-js-scenarios');
  open.onerror = () => rej(open.error);
  open.onsuccess = () => {
    const tx = open.result.transaction('scenarios', 'readwrite');
    const store = tx.objectStore('scenarios');
    const get = store.get('exile3');
    get.onsuccess = () => store.put({ ...get.result, fileName: 'exile3-older.boes' });
    tx.oncomplete = () => { open.result.close(); res(); };
    tx.onerror = () => rej(tx.error);
  };
}));
const never = await exile3('offline, never played');
await page.screenshot({ path: `${SHOTS}/offline-04-exile3-unplayed.png` });
check(!never.started && never.statusSeen && /isn't saved for offline play/.test(never.status ?? ''),
  'offline: Exile III, never played, did not say it is not saved');
await startServer();
check((await exile3('online')).started, 'online: Exile III did not start');
await stopServer();
await dropInstaller();
check((await exile3('offline, converted')).started, 'offline: Exile III, already converted, did not start');
await page.goto(url);
await ageConversion();
check((await exile3('offline, an older conversion')).started, 'offline: an older build\'s Exile III did not start');

// 5. A deploy within ten minutes of a visit: the HTTP cache still holds the
// old build's page when the new worker takes over. Offline has to be the new
// build, whole.
await startServer();
await page.goto(url);
await page.waitForSelector('.startup .startup-choice', { timeout: 30000 });
const next = mkdtempSync(join(tmpdir(), 'boe-next-'));
cpSync(outDir, next, { recursive: true });
const main = readdirSync(join(next, 'assets')).find((f) => /^main-.*\.js$/.test(f));
renameSync(join(next, 'assets', main), join(next, 'assets', 'main-NEXT.js'));
const rename = (file) => writeFileSync(file, readFileSync(file, 'utf8').replaceAll(main, 'main-NEXT.js'));
rename(join(next, 'index.html'));
for (const f of readdirSync(join(next, 'assets')).filter((n) => n.endsWith('.js'))) rename(join(next, 'assets', f));
writeFileSync(join(next, 'sw.js'), readFileSync(join(next, 'sw.js'), 'utf8')
  .replaceAll(main, 'main-NEXT.js').replace(/const VERSION = '\w+'/, "const VERSION = 'next'"));
site = next;
// Polled inside the page: `waitForFunction` takes an async predicate's promise
// for a yes. The old build's cache goes when the new worker takes over.
const updated = await page.evaluate(async () => {
  await (await navigator.serviceWorker.getRegistration()).update();
  for (let i = 0; i < 150; i++) {
    const names = (await caches.keys()).filter((n) => n.startsWith('boe-precache-'));
    if (names.length === 1 && names[0] === 'boe-precache-next') return true;
    await new Promise((r) => { setTimeout(r, 200); });
  }
  return false;
});
check(updated, 'the new build\'s worker did not take over');
await page.goto(url);
await page.waitForSelector('.startup .startup-choice', { timeout: 30000 });
await stopServer();
await clearHttpCache();
await page.goto(url);
const redeployed = await page.waitForSelector('.startup .startup-choice', { timeout: 15000 }).then(() => true, () => false);
const script = await page.evaluate(() => document.querySelector('script[type=module]')?.src);
console.log('AFTER A DEPLOY, OFFLINE:', redeployed, script);
check(redeployed && /main-NEXT/.test(script ?? ''), 'offline after a deploy: the startup screen did not come up as the new build');

// 6. A connection that carries nothing: the cached page, after a short wait.
await startServer();
stalled = true;
const began = Date.now();
const up = await page.goto(url, { timeout: 20000, waitUntil: 'commit' }) // previews never shown stay pending
  .then(() => page.waitForSelector('.startup .startup-choice', { timeout: 20000 })).then(() => true, () => false);
console.log('STALLED NETWORK:', up, `${Date.now() - began} ms`);
check(up, 'stalled network: the startup screen did not come up');
await stopServer();
rmSync(next, { recursive: true, force: true });

await browser.close();
if (failures.length) {
  console.log('FAIL offline:\n  ' + failures.join('\n  '));
  process.exit(1);
}
console.log('OK offline: a scenario played online plays offline, by the startup screen and by link; one never played is not cached; '
  + 'Exile III, a fresh deploy and a stalled network are survived too');
