// The look everyone sees since 24 Dec 2026: the app is a house, and a lit window is something happening (idea shown to Ivo 23 Dec 2026).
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
async function open({ look = '', lang = 'pt', mode = 'light', signedIn = true, path = '/', ...ctx } = {}) {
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

test('everyone lives in the house; ?look=old brings the cottage back on this device until ?look=next', async () => {
  const page = await open({}); assert.equal(await page.locator('.tabs').isVisible(), false); await page.waitForSelector('.house .window', { timeout: WAIT });
  await page.goto(w.base + '/?look=old'); await page.waitForSelector('#app:not(.hidden)', { timeout: WAIT }); assert.equal(await page.locator('.house').count(), 0); assert.equal(await page.locator('.tabs').isVisible(), true);
  await page.goto(w.base + '/'); await page.waitForSelector('#app:not(.hidden)', { timeout: WAIT }); assert.equal(await page.locator('.house').count(), 0); assert.equal(await page.locator('#tab-plaza').isVisible(), true);
  await page.goto(w.base + '/?look=next'); await page.waitForSelector('.house .window', { timeout: WAIT }); await page.goto(w.base + '/'); await page.waitForSelector('.house .window', { timeout: WAIT });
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
  party(); const page = await open({ look: '?tab=chat' });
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
  await page.locator('#lang-toggle').click(); assert.match(await page.locator('.house-say').textContent(), /a casa dorme/);
  // the icon buttons are heard in the person's language too (26 Dec 2026: Language and Settings in a Portuguese page)
  assert.deepEqual(await Promise.all(['lang-toggle', 'theme-toggle', 'settings-link'].map((id) => page.locator('#' + id).getAttribute('aria-label'))), ['mudar a língua', 'mudar entre claro e escuro', 'definições']); await page.context().close();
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

test('the owner still runs the party from the red house: every admin tab shows, fits and opens', async () => {
  for (const mode of ['light', 'dark']) {
    const page = await open({ path: '/settings.html', mode }), tabs = page.locator('#admin-tabs .tab:not(.hidden)'), n = await tabs.count(); assert.ok(n > 3, `${n} tabs`);
    for (let i = 0; i < n; i++) { const t = tabs.nth(i); assert.equal(await t.isVisible(), true); const b = await t.boundingBox(); assert.ok(b.height >= 44 && b.x >= 0 && b.x + b.width <= 390, JSON.stringify(b)); await t.click(); assert.match(await t.getAttribute('class'), /active/); }
    if (process.env.SHOT) { await tabs.nth(0).click(); await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.SHOT}/lodge-${mode}.png` }); }
    await page.context().close();
  }
});

test('a double tap never zooms the page, two fingers still can, on the old look too', async () => {
  for (const [path, signedIn] of [['/', false], ['/', true], ['/settings.html', true]]) {
    const page = await open({ look: '?look=old', path, signedIn });
    assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('html, body, body *')].filter((e) => getComputedStyle(e).touchAction === 'auto').map((e) => e.tagName).slice(0, 5)), []);
    assert.doesNotMatch(await page.locator('meta[name="viewport"]').getAttribute('content'), /user-scalable=no|maximum-scale/); await page.context().close();
  }
});

test('the icon and the Home Screen card are the red house in either look', async () => {
  for (const look of ['', '?look=old']) { const page = await open({ look }); const hrefs = await page.evaluate(() => [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]')].map((n) => n.href)); assert.ok(hrefs.length >= 4); for (const h of hrefs) { assert.doesNotMatch(h, /next/); assert.equal((await fetch(h)).status, 200, h); } await page.context().close(); }
});

test('every window shows what its room is for, asleep or lit, and the same object waits inside', async () => {
  quiet(); const page = await open(); assert.deepEqual(await lit(page), []);
  for (const id of ['plaza', 'chat', 'memo', 'rata', 'outfit']) {
    assert.ok(await page.locator(`.house .h-${id} .h-in path`).count() > 0, `${id} is an empty window`);
    // nothing of the object is hidden behind the frame
    assert.equal(await page.evaluate((k) => { const g = document.querySelector(`.house .h-${k}`), f = g.querySelector('.h-frame').getBoundingClientRect(); return [...g.querySelectorAll('.h-in path')].every((p) => { const b = p.getBoundingClientRect(); return b.left >= f.left && b.right <= f.right && b.top >= f.top && b.bottom <= f.bottom; }); }, id), true, id);
    await page.locator(`[data-window=${id}]`).click(); assert.equal(await page.locator('.room-thing svg').isVisible(), true, id); await page.locator('.to-house').click();
  }
  await page.context().close();
});

test('links, medals and the crown are drawn, never the phone\'s emoji; an emoji without a drawing gets the chain', async () => {
  quiet();
  w.db.prepare("INSERT INTO plaza_posts (author_id, type, text) VALUES (1, 'podium', ?)").run(JSON.stringify({ night: 'swamp', podium: [1, 2, 3].map((rank) => ({ id: 900 + rank, rank, name: 'musgo', votes: 3 })), congeniality: { name: 'alice', votes: 4 } }));
  w.db.prepare("INSERT INTO plaza_posts (author_id, type, text) VALUES (1, 'links', 'links úteis')").run();
  ['📃', '🍽️', '🦄', '<img src=x>', ''].forEach((e, i) => w.db.prepare("INSERT INTO plaza_link_items (post_id, emoji, label, url, position) VALUES ((SELECT MAX(id) FROM plaza_posts), ?, 'sítio', 'https://example.com', ?)").run(e, i));
  for (const path of ['/', '/settings.html']) {
    const page = await open({ path }); if (path === '/') await page.locator('[data-window=plaza]').click();
    const box = path === '/' ? '.plaza-feed' : '#admin-content'; await page.waitForSelector(path === '/' ? '.plaza-link-emoji svg' : `${box} svg.mark`, { state: 'attached', timeout: WAIT });
    assert.doesNotMatch(await page.locator(box).textContent(), /\p{Extended_Pictographic}/u, path);
    if (path === '/') { assert.equal(await page.locator('.plaza-link-emoji svg').count(), 4); assert.equal(await page.locator('.podium-medal svg').count(), 3); assert.equal(await page.locator('.congeniality-winner svg').count(), 1); assert.equal(await page.locator('.plaza-feed img').count(), 0); }
    assert.deepEqual(page.errors, []); await page.context().close();
  }
  quiet();
});

test('the video player is ours: the picture plays and stops, the bar moves it, and no page asks the browser for its own controls', async () => {
  const { execFileSync } = await import('node:child_process'), { readFileSync, readdirSync, unlinkSync } = await import('node:fs'), { tmpdir } = await import('node:os');
  for (const f of readdirSync('public/js')) assert.doesNotMatch(readFileSync(`public/js/${f}`, 'utf8'), /<(video|audio)[^>]*\scontrols/, f);
  quiet(); const day = '2026-08-30', file = `${tmpdir()}/lodge-look-${process.pid}.mp4`;
  execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=180x320:d=6', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', file]);
  await w.FILES.put('look-recap.mp4', readFileSync(file), { httpMetadata: { contentType: 'video/mp4' } }); unlinkSync(file);
  w.db.prepare('INSERT INTO memo_recaps (day, file_path, mime_type, file_size) VALUES (?, ?, ?, ?)').run(day, 'look-recap.mp4', 'video/mp4', 1000);
  w.db.prepare("INSERT INTO plaza_posts (author_id, type, text) VALUES (1, 'video', ?)").run(day);
  const page = await open(); await page.locator('[data-window=plaza]').click(); const box = page.locator('.own-video'), tap = box.locator('.ov-tap'); await tap.waitFor({ timeout: WAIT });
  assert.equal(await tap.getAttribute('aria-label'), 'ver o vídeo'); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/lodge-video.png`, fullPage: true });
  await tap.click(); await page.waitForFunction(() => document.querySelector('.own-video video').currentTime > 0.1, null, { timeout: WAIT }).catch(async () => assert.fail(await page.evaluate(async () => { const v = document.querySelector('.own-video video'), r = await fetch(v.src, { headers: { Range: 'bytes=0-1' } }); return JSON.stringify({ err: v.error?.message, code: v.error?.code, net: v.networkState, ready: v.readyState, paused: v.paused, t: v.currentTime, status: r.status, type: r.headers.get('content-type'), range: r.headers.get('content-range') }); }))); assert.equal(await tap.getAttribute('aria-label'), 'parar o vídeo');
  await tap.click(); assert.equal(await box.locator('video').evaluate((v) => v.paused), true);
  await box.locator('.ov-bar').evaluate((b) => { b.value = 500; b.dispatchEvent(new Event('input', { bubbles: true })); }); assert.ok(Math.abs(await box.locator('video').evaluate((v) => v.currentTime / v.duration) - 0.5) < 0.05);
  for (const s of ['.ov-bar', '.ov-full']) assert.ok((await box.locator(s).boundingBox()).height >= 44, s);
  assert.deepEqual(page.errors, []); await page.context().close(); w.db.prepare('DELETE FROM memo_recaps WHERE day = ?').run(day); quiet();
});
test('what is chosen is the window with the light on, day and night, and the button is a door', async () => {   // Ivo, 27 Dec 2026: each app is one whole world
  const page = await open(); await page.locator('[data-window=outfit]').click(); await page.locator('#theme-switch button.active').waitFor({ timeout: WAIT });
  const look = () => page.evaluate(() => { const lum = (c) => { const n = document.createElement('canvas').getContext('2d'); n.fillStyle = c; n.fillRect(0, 0, 1, 1); const v = [...n.getImageData(0, 0, 1, 1).data].slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
    const one = (b) => { const s = getComputedStyle(b), a = lum(s.color), g = lum(s.backgroundColor); return { g, read: (Math.max(a, g) + 0.05) / (Math.min(a, g) + 0.05) }; };
    return { on: one(document.querySelector('#theme-switch button.active')), off: one(document.querySelector('#theme-switch button:not(.active)')) }; });
  for (let i = 0; i < 2; i++) { const s = await look(); assert.ok((s.on.g + 0.05) / (s.off.g + 0.05) > 3, JSON.stringify(s)); assert.ok(s.on.read > 4.5 && s.off.read > 4.5, JSON.stringify(s)); if (!i) { await page.evaluate(() => document.documentElement.classList.toggle('mode-dark')); await page.waitForTimeout(400); } }
  assert.deepEqual(page.errors, []); await page.context().close();
});
