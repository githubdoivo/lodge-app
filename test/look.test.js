// The preview look (?look=next): the app is a house, and a lit window is something happening (idea shown to Ivo 23 Dec 2026).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { webkit, devices } from 'playwright';

const { startWorker } = await import('./harness.js');
const WAIT = process.env.CI ? 25000 : 6000;
let w, browser;
before(async () => { w = await startWorker({ ownerName: 'Alice Moreira' }); browser = await webkit.launch(); });
after(async () => { await browser?.close(); await w?.close(); });

const set = (key, value) => w.db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)').run(key, value);
const quiet = () => { for (const t of ['plaza_posts', 'messages', 'consequences']) w.db.prepare(`DELETE FROM ${t}`).run(); set('voting_status_furnished', 'closed'); set('voting_status_swamp', 'closed'); };
const party = () => {
  quiet(); set('voting_status_furnished', 'registration');
  w.db.prepare("INSERT INTO plaza_posts (author_id, type, text) VALUES (1, 'announcement', 'jantar às nove')").run();
  w.db.prepare("INSERT INTO messages (user_id, pseudonym, text) VALUES (1, 'ruggremlin', 'alguém trouxe gelo?')").run();
  w.db.prepare("INSERT INTO consequences (user_id, text, day, status, revealed_at) VALUES (1, 'dançar em cima da mesa', date('now'), 'used', datetime('now'))").run();
};
async function open({ look = '?look=next', lang = 'pt', mode = 'light', signedIn = true, path = '/', ...ctx } = {}) {
  const context = await browser.newContext(ctx.viewport ? ctx : { ...devices['iPhone 13'], ...ctx });
  await context.addInitScript(([l, m, key]) => { localStorage.setItem('appivo_lang', localStorage.getItem('appivo_lang') || l); localStorage.setItem('appivo_mode', localStorage.getItem('appivo_mode') || m); if (key) localStorage.setItem('appivo_token', key); }, [lang, mode, signedIn ? w.ownerKey : null]);
  const page = await context.newPage(); page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  w.db.prepare('UPDATE users SET tutorial_seen = 1').run();
  await page.goto(w.base + path + look);
  await page.waitForSelector(path === '/settings.html' ? '#admin-content:not(.hidden)' : signedIn ? '#app:not(.hidden)' : '#login:not(.hidden)', { timeout: WAIT });
  return page;
}
const lit = (page) => page.locator('.window.is-lit').evaluateAll((l) => l.map((b) => b.dataset.window).sort());
const litIs = (page, want) => page.waitForFunction((k) => [...document.querySelectorAll('.window.is-lit')].map((b) => b.dataset.window).sort().join() === k, want.sort().join(), { timeout: WAIT });

test('the house shows only to whoever asked for it, is remembered, and ?look=live goes back whole', async () => {
  const page = await open({ look: '' });
  assert.equal(await page.locator('.house, .door-house').count(), 0); assert.equal(await page.locator('.tabs').isVisible(), true); assert.equal(await page.locator('#tab-plaza').isVisible(), true);
  await page.goto(w.base + '/?look=next'); await page.waitForSelector('.house .window', { timeout: WAIT }); assert.equal(await page.locator('.tabs').isVisible(), false);
  await page.goto(w.base + '/'); await page.waitForSelector('.house .window', { timeout: WAIT });
  await page.goto(w.base + '/?look=live'); await page.waitForSelector('#app:not(.hidden)', { timeout: WAIT }); assert.equal(await page.locator('.house').count(), 0); assert.equal(await page.locator('#tab-plaza').isVisible(), true);
  await page.context().close();
});

test('a window is lit only while something is happening in its room, and it is said in words too', async () => {
  quiet(); const page = await open(); await page.waitForTimeout(500);
  assert.deepEqual(await lit(page), []); assert.match(await page.locator('.house-say').textContent(), /a casa dorme/);
  party(); await page.reload(); await litIs(page, ['plaza', 'chat', 'rata', 'outfit']);
  assert.match(await page.locator('.house-say').textContent(), /quatro janelas acesas.*há inscrições no snatch/);
  assert.equal(await page.locator('[data-window=chat]').getAttribute('aria-label'), 'plaza, janela acesa'); assert.equal(await page.locator('[data-window=memo]').getAttribute('aria-label'), 'memo, às escuras');
  // old news lets the window go dark again
  w.db.prepare("UPDATE plaza_posts SET created_at = datetime('now', '-3 days')").run(); w.db.prepare("UPDATE messages SET created_at = datetime('now', '-1 day')").run(); w.db.prepare("UPDATE consequences SET revealed_at = datetime('now', '-1 day')").run(); set('voting_status_furnished', 'open');
  await page.reload(); await litIs(page, ['outfit']); assert.match(await page.locator('.house-say').textContent(), /a votação está aberta/);
  assert.deepEqual(page.errors, []); await page.context().close();
});

test('tapping a window goes into its room, and the phone\'s own back comes out to the house', async () => {
  party(); const page = await open(); await litIs(page, ['plaza', 'chat', 'rata', 'outfit']);
  for (const [id, name] of [['plaza', 'wall'], ['chat', 'plaza'], ['memo', 'memo'], ['rata', 'rata'], ['outfit', 'snatch']]) {
    await page.locator(`[data-window=${id}]`).tap(); assert.equal(await page.locator('.room-name').textContent(), name); assert.equal(await page.locator(`#tab-${id}`).isVisible(), true); assert.equal(await page.locator('.house').isVisible(), false);
    if (id === 'chat' || id === 'rata') await page.goBack(); else await page.locator('.to-house').tap();
    await page.waitForFunction(() => document.documentElement.dataset.room === 'home', null, { timeout: WAIT }); assert.equal(await page.locator('.tab-panel:visible').count(), 0);
  }
  assert.equal(new URL(page.url()).pathname, '/'); assert.deepEqual(page.errors, []); await page.context().close();
});

test('a notification still lands in its room, and the house is one step back', async () => {
  party(); const page = await open({ look: '?look=next&tab=chat' });
  await page.waitForFunction(() => document.documentElement.dataset.room === 'chat', null, { timeout: WAIT }); assert.equal(await page.locator('#tab-chat').isVisible(), true);
  await page.locator('.to-house').tap(); await page.waitForFunction(() => document.documentElement.dataset.room === 'home', null, { timeout: WAIT }); await page.context().close();
});

test('what guests write is only ever text, inside the house too', async () => {
  party(); w.db.prepare('INSERT INTO messages (user_id, pseudonym, text) VALUES (1, ?, ?)').run('<b>x</b>', '<img src=x onerror="window.pwned=1">');
  const page = await open(); await page.locator('[data-window=chat]').tap(); await page.waitForSelector('.chat-msg', { timeout: WAIT }); await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.pwned), undefined); assert.equal(await page.locator('.chat-msg img, .house img').count(), 0); await page.context().close();
});

test('the front door: the key still signs in, the wrong one still says so, and the words follow the language', async () => {
  quiet(); const page = await open({ signedIn: false }); assert.equal(await page.locator('.door-house .house-drawing').isVisible(), true);
  await page.fill('#token-input', 'not-a-key'); await page.click('#login-submit-btn'); await page.waitForFunction(() => document.getElementById('login-error').textContent.trim(), null, { timeout: WAIT });
  await page.click('#login-lang-toggle'); assert.equal(await page.locator('.hello').textContent(), 'welcome');
  await page.fill('#token-input', w.ownerKey); await page.click('#login-submit-btn'); await page.waitForSelector('.house .window', { timeout: WAIT }); assert.match(await page.locator('.house-say').textContent(), /the house is asleep/);
  await page.locator('#lang-toggle').click(); assert.match(await page.locator('.house-say').textContent(), /a casa dorme/); await page.context().close();
});

test('the sun is the switch for the night, and the whole page follows', async () => {
  quiet(); const page = await open(); const sky = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const day = await sky(); await page.locator('#theme-toggle').tap(); const night = await sky(); assert.notEqual(day, night);
  assert.equal(await page.locator('meta[name=theme-color]').first().getAttribute('content'), night); await page.context().close();
});

// contrast of every visible word against the nearest painted ground (WCAG AA)
const AUDIT = () => {
  const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const rgb = (s) => { const n = s.match(/[\d.]+/g).map(Number); return s.startsWith('color(') ? [n[0] * 255, n[1] * 255, n[2] * 255, n[3] ?? 1] : [n[0], n[1], n[2], n[3] ?? 1]; }, bad = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('sideways ' + document.documentElement.scrollWidth);
  for (const e of document.querySelectorAll('body *')) {
    const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!r.width || c.visibility === 'hidden' || e.closest('svg, .autofill-anchor')) continue;
    const words = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    if (words && (r.left < -1 || r.right > innerWidth + 1)) bad.push('cut: ' + e.textContent.trim().slice(0, 24));
    if (e.matches('button, a, input:not([type=file]):not([type=checkbox])') && (r.height < 43.5) && !e.matches('.plaza-byline *, .account-token')) bad.push(`small ${Math.round(r.height)}: ${e.id || e.textContent.trim().slice(0, 20)}`);
    if (!words || e.closest(':disabled')) continue;
    let g = e, bg = [255, 255, 255, 1]; while (g) { const b = rgb(getComputedStyle(g).backgroundColor); if (b[3] > 0.9) { bg = b; break; } g = g.parentElement; }
    if (e.closest('.window')) bg = rgb(getComputedStyle(document.querySelector('.h-wall')).fill);
    const a = lum(rgb(c.color)), b = lum(bg), ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); if (ratio < 4.5) bad.push(`${ratio.toFixed(1)}: ${e.textContent.trim().slice(0, 24)}`);
  }
  return bad;
};
test('everything fits, can be read and can be tapped: door, house and every room, day and night, both languages, small phone to computer', async () => {
  party();
  for (const [lang, mode] of [['pt', 'light'], ['en', 'dark']]) for (const [width, height] of [[320, 568], [393, 852], [1366, 860]]) {
    const tag = `${lang} ${mode} ${width}`, viewport = { width, height };
    const door = await open({ lang, mode, viewport, signedIn: false }); assert.deepEqual(await door.evaluate(AUDIT), [], tag + ' door'); await door.context().close();
    const page = await open({ lang, mode, viewport }); await litIs(page, ['plaza', 'chat', 'rata', 'outfit']); assert.deepEqual(await page.evaluate(AUDIT), [], tag + ' house');
    // the house stands on the ground, whole, on the first screen of a phone in the hand
    if (height > 600) assert.equal(await page.locator('.house').evaluate((e) => e.getBoundingClientRect().bottom <= innerHeight && e.getBoundingClientRect().top > 0), true, tag);
    for (const id of ['plaza', 'chat', 'memo', 'rata', 'outfit']) { await page.locator(`[data-window=${id}]`).click(); await page.waitForTimeout(250); assert.deepEqual(await page.evaluate(AUDIT), [], `${tag} ${id}`); await page.locator('.to-house').click(); await page.waitForFunction(() => document.documentElement.dataset.room === 'home', null, { timeout: WAIT }); }
    await page.context().close();
  }
});

test('the Snatch photo field has a name for whoever cannot see it', async () => {
  quiet(); set('voting_status_furnished', 'registration'); const page = await open(); await page.locator('[data-window=outfit]').tap(); await page.waitForSelector('#register-photo-input', { state: 'attached', timeout: WAIT });
  assert.equal(await page.locator('#register-photo-input').getAttribute('aria-label'), 'escolher foto'); await page.context().close();
});

test('a double tap never zooms the page, two fingers still can, on the live look too', async () => {
  for (const [path, signedIn] of [['/', false], ['/', true], ['/settings.html', true]]) {
    const page = await open({ look: '?look=live', path, signedIn });
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('html, body, body *')].filter((e) => getComputedStyle(e).touchAction === 'auto').map((e) => e.tagName).slice(0, 5)), []);
    assert.doesNotMatch(await page.locator('meta[name="viewport"]').getAttribute('content'), /user-scalable=no|maximum-scale/); await page.context().close();
  }
});

test('the preview has its own icon, on the house and in settings; everyone else keeps the painted cottage', async () => {
  const links = (page) => page.evaluate(() => ['icon', 'apple-touch-icon', 'manifest'].map((r) => [...new Set([...document.querySelectorAll(`link[rel="${r}"]`)].map((n) => new URL(n.href).pathname))].join()));
  const now = await open({ look: '' }); assert.ok((await links(now)).every((x) => !x.includes('next'))); await now.context().close();
  for (const path of ['/', '/settings.html']) { const page = await open({ path }); assert.deepEqual(await links(page), ['/icons/next/icon.svg', '/icons/next/icon-180.png', path === '/' ? '/manifest-next.json' : (await links(page))[2]]); await page.context().close(); }
  for (const f of ['/icons/next/icon.svg', '/icons/next/icon-180.png', '/icons/next/icon-512.png', '/manifest-next.json']) assert.equal((await fetch(w.base + f)).status, 200, f);
});
