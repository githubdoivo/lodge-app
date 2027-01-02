// The appdoivo account in Lodge (Ivo, 2 Jan 2027): a friend signs in with one account instead of typing a key.
// The guest list stays closed: an account opens nothing until its person has shown their Lodge key once.
// The demo has no ACCOUNT_SECRET, so it never shows any of this and keeps its guest and admin buttons.
// The flow is the other apps' (joker/server/src/account.js, keep fixes in step); only the session differs: Lodge reads
// a Bearer token from the page, so the way back leaves a short pass in a cookie and the page swaps it for a session.
import { clientIp } from './workerRateLimit.js';

const ID43 = /^[A-Za-z0-9_-]{43}$/, STATE = '__Host-lodge-state', PASS = '__Host-lodge-pass';
const STATE_MS = 5 * 60e3, PASS_MS = 15 * 60e3, WINDOW_MS = 15 * 60e3, MAX_STARTS = 20;
const enc = new TextEncoder();
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const random = () => b64u(crypto.getRandomValues(new Uint8Array(32)));
const sha = async (s) => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
const log = (event, data) => console.log(JSON.stringify({ event, ...data }));   // never ids, codes, names or keys
const cookie = (name, v, seconds) => `${name}=${v}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=${seconds}`;
const read = (request, name) => ((request.headers.get('cookie') || '').match(new RegExp(`(?:^|; )${name}=([^;]+)`)) || [])[1] || '';
const home = (env) => env.ACCOUNT_ORIGIN || 'https://hello.appdoivo.com';
const site = (env) => env.SITE || 'https://lodge.appdoivo.com';
export const accountReady = (env) => env.APP_ENV !== 'demo' && !!env.ACCOUNT && (env.ACCOUNT_SECRET || '').length >= 32;

// Made on first use: ship does not apply D1 migrations, and a missing table would close the door.
const TABLES = [
  'CREATE TABLE IF NOT EXISTS account_links (user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, sub TEXT NOT NULL UNIQUE, created TEXT NOT NULL)',
  'CREATE TABLE IF NOT EXISTS account_states (hash TEXT PRIMARY KEY, verifier TEXT NOT NULL, who TEXT NOT NULL, made INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS account_passes (hash TEXT PRIMARY KEY, sub TEXT NOT NULL, made INTEGER NOT NULL)',
  'CREATE TABLE IF NOT EXISTS account_sessions (token_hash TEXT PRIMARY KEY REFERENCES sessions(token_hash) ON DELETE CASCADE)',
];
const made = new WeakSet();
async function ensure(env) { if (made.has(env.DB)) return; await env.DB.batch(TABLES.map((t) => env.DB.prepare(t))); made.add(env.DB); }

const ask = (env, path, body, ms = 8000) => env.ACCOUNT.fetch(home(env) + path, { method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(ms),
  headers: { 'content-type': 'application/json', authorization: `Bearer ${env.ACCOUNT_SECRET}` }, body: JSON.stringify({ app: 'lodge', ...body }) });
async function tell(env, sub, on) {
  let ok = false; try { ok = (await ask(env, '/api/accepted', { sub, on })).ok; } catch { /* said again at the next sign-in */ }
  if (!ok) log('account.tell', { ok, on });
}
async function face(env, sub) {
  try {
    const r = await ask(env, '/api/avatar-of', { sub }, 1500), j = r.ok && (await r.json()), a = j && j.avatar;
    return { avatar: typeof a === 'string' && /^[a-z]{2,20}$/.test(a) ? a : '', beta: !!(j && j.beta) };
  } catch { return { avatar: '', beta: false }; }
}

/** A session opened with the account is not Face ID: it never opens an admin's door (findUser in worker.js). */
export async function madeByAccount(env, tokenHash) {
  if (!accountReady(env)) return false;
  await ensure(env);
  return !!(await env.DB.prepare('SELECT 1 AS yes FROM account_sessions WHERE token_hash = ?').bind(tokenHash).first());
}

export function addAccountRoutes({ routes, writes, publicKeys, json, hashToken, openSession, passkeyRequired }) {
  const off = (ctx) => (accountReady(ctx.env) ? null : json({ error: 'err_not_found' }, 404));
  const foreign = (ctx) => (ctx.request.headers.get('origin') === site(ctx.env) ? null : json({ error: 'err_bad_origin' }, 403));
  const withCookies = (res, list) => { const out = new Response(res.body, res); for (const c of list) out.headers.append('set-cookie', c); return out; };
  const open = async (ctx, userId) => {
    const token = await openSession(ctx.env, hashToken, userId);
    await ctx.env.DB.prepare('INSERT INTO account_sessions (token_hash) VALUES (?)').bind(await hashToken(ctx.env.TOKEN_SECRET, token)).run();
    return token;
  };
  const takePass = async (ctx, keep) => {
    const v = read(ctx.request, PASS); if (!ID43.test(v)) return null;
    const row = await ctx.env.DB.prepare(keep ? 'SELECT sub, made FROM account_passes WHERE hash = ?' : 'DELETE FROM account_passes WHERE hash = ? RETURNING sub, made').bind(await sha(v)).first();
    return row && Date.now() - row.made < PASS_MS ? row.sub : null;
  };
  for (const k of ['POST /api/account/start', '/api/account/back', 'POST /api/account/session', 'POST /api/account/signout', '/api/account/ready']) publicKeys.add(k);

  routes['/api/account/ready'] = async (ctx) => json({ ready: accountReady(ctx.env) });

  writes['POST /api/account/start'] = async (ctx) => {
    const no = off(ctx) || foreign(ctx); if (no) return no; const { env } = ctx; await ensure(env);
    const now = Date.now(), who = await sha(`ip:${clientIp(ctx.request)}${env.TOKEN_SECRET}`);
    await env.DB.batch([env.DB.prepare('DELETE FROM account_states WHERE made < ?').bind(now - WINDOW_MS), env.DB.prepare('DELETE FROM account_passes WHERE made < ?').bind(now - PASS_MS)]);
    if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM account_states WHERE who = ?').bind(who).first()).n >= MAX_STARTS) return json({ error: 'err_rate_limited' }, 429);
    const state = random(), verifier = random();
    await env.DB.prepare('INSERT INTO account_states (hash, verifier, who, made) VALUES (?, ?, ?, ?)').bind(await sha(state), verifier, who, now).run();
    return withCookies(json({ to: `${home(env)}/?app=lodge&state=${state}&challenge=${await sha(verifier)}` }), [cookie(STATE, state, STATE_MS / 1000)]);
  };

  routes['/api/account/back'] = async (ctx) => {
    const no = off(ctx); if (no) return no; const { env, url, request } = ctx; await ensure(env);
    const go = (how, more = []) => {
      log('account.back', { how });
      return withCookies(new Response(null, { status: 302, headers: { location: `${site(env)}/?account=${how}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } }), [cookie(STATE, '', 0), ...more]);
    };
    const state = url.searchParams.get('state') || '', code = url.searchParams.get('code') || '';
    if (!ID43.test(state) || !ID43.test(code) || read(request, STATE) !== state) return go('failed');
    const st = await env.DB.prepare('DELETE FROM account_states WHERE hash = ? RETURNING verifier, made').bind(await sha(state)).first();
    if (!st || Date.now() - st.made > STATE_MS) return go('failed');
    let sub = ''; try { const r = await ask(env, '/api/token', { code, verifier: st.verifier }); if (r.ok) sub = String((await r.json()).sub || ''); } catch { /* the account did not answer */ }
    if (!ID43.test(sub)) return go('failed');
    const pass = random();
    await env.DB.prepare('INSERT INTO account_passes (hash, sub, made) VALUES (?, ?, ?)').bind(await sha(pass), sub, Date.now()).run();
    return go('in', [cookie(PASS, pass, PASS_MS / 1000)]);
  };

  // The page swaps the pass for a session. An account nobody here knows keeps its pass: the key comes next.
  writes['POST /api/account/session'] = async (ctx) => {
    const no = off(ctx) || foreign(ctx); if (no) return no; const { env } = ctx; await ensure(env);
    const sub = await takePass(ctx, true); if (!sub) return json({ error: 'err_account_failed' }, 401);
    const user = await env.DB.prepare('SELECT u.id, u.name, u.is_admin, u.is_owner FROM account_links l JOIN users u ON u.id = l.user_id WHERE l.sub = ?').bind(sub).first();
    if (!user) return json({ step: 'key' });
    await takePass(ctx, false);
    if (passkeyRequired(env, user)) return withCookies(json({ error: 'err_account_admin' }, 403), [cookie(PASS, '', 0)]);
    const session = await open(ctx, user.id); await tell(env, sub, true); log('account.in', {});
    return withCookies(json({ session }), [cookie(PASS, '', 0)]);
  };

  // Signed in with the key AND holding the pass: both are theirs, so they belong together from now on.
  writes['POST /api/account/link'] = async (ctx) => {
    const no = off(ctx) || foreign(ctx); if (no) return no; const { env } = ctx; await ensure(env);
    const sub = await takePass(ctx, false); if (!sub) return json({ error: 'err_account_failed' }, 400);
    const other = await env.DB.prepare('SELECT user_id FROM account_links WHERE sub = ?').bind(sub).first();
    if (other && other.user_id !== ctx.user.id) return withCookies(json({ error: 'err_account_taken' }, 409), [cookie(PASS, '', 0)]);
    const was = await env.DB.prepare('SELECT sub FROM account_links WHERE user_id = ?').bind(ctx.user.id).first();
    await env.DB.prepare('INSERT INTO account_links (user_id, sub, created) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET sub = excluded.sub, created = excluded.created')
      .bind(ctx.user.id, sub, new Date().toISOString().slice(0, 10)).run();
    if (was && was.sub !== sub) await tell(env, was.sub, false);
    await tell(env, sub, true); log('account.linked', {});
    return withCookies(json({ ok: true }), [cookie(PASS, '', 0)]);
  };

  routes['/api/account'] = async (ctx) => {
    if (!accountReady(ctx.env)) return json({ ready: false });
    await ensure(ctx.env);
    const row = await ctx.env.DB.prepare('SELECT sub FROM account_links WHERE user_id = ?').bind(ctx.user.id).first();
    return json({ ready: true, linked: !!row, home: `${home(ctx.env)}/`, ...(row ? await face(ctx.env, row.sub) : { avatar: '', beta: false }) });
  };

  const end = (env, userId) => env.DB.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash IN (SELECT token_hash FROM account_sessions)').bind(userId);

  // The key keeps working, so leaving the account never locks anyone out.
  writes['DELETE /api/account'] = async (ctx) => {
    const no = off(ctx) || foreign(ctx); if (no) return no; const { env } = ctx; await ensure(env);
    const row = await env.DB.prepare('DELETE FROM account_links WHERE user_id = ? RETURNING sub').bind(ctx.user.id).first();
    await end(env, ctx.user.id).run();
    if (row) { await tell(env, row.sub, false); log('account.unlinked', {}); }
    return json({ ok: true });
  };

  // "Sign out everywhere" said by the account, server to server.
  writes['POST /api/account/signout'] = async (ctx) => {
    const no = off(ctx); if (no) return no; const { env } = ctx; await ensure(env);
    const key = ((ctx.request.headers.get('authorization') || '').match(/^Bearer ([A-Za-z0-9_-]{32,200})$/) || [])[1];
    if (!key || (await sha(`s:${key}`)) !== (await sha(`s:${env.ACCOUNT_SECRET}`))) return json({ error: 'err_not_accepted' }, 401);
    const sub = String(ctx.body.sub || ''); if (!ID43.test(sub)) return json({ error: 'err_bad_request' }, 400);
    const row = await env.DB.prepare('SELECT user_id FROM account_links WHERE sub = ?').bind(sub).first();
    if (row) await end(env, row.user_id).run();
    log('account.signout', {}); return json({ ok: true });
  };
}
