// The appdoivo account in Lodge (src/workerAccount.js): the guest list stays closed, admins keep Face ID, the demo has none of it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startWorker, hash, encrypt, SECRET } from './harness.js';

const KEY = 'k'.repeat(40), SUB = (c) => c.repeat(43), said = [];
let w, sub = SUB('a');
const ACCOUNT = { fetch: async (u, o) => {
  assert.equal(o.headers.authorization, `Bearer ${KEY}`); const b = JSON.parse(o.body); assert.equal(b.app, 'lodge');
  if (u.endsWith('/api/token')) return sub ? Response.json({ sub, fresh: true }) : new Response('{}', { status: 400 });
  if (u.endsWith('/api/avatar-of')) return Response.json({ avatar: 'frog', beta: true });
  said.push([b.sub[0], b.on]); return Response.json({ ok: true });
} };
const call = async (method, path, { key, cookie = '', body, origin = w.base, auth } = {}) => {
  const r = await fetch(w.base + path, { method, redirect: 'manual', headers: { ...(method === 'GET' ? {} : { origin, 'content-type': 'application/json' }), cookie, ...(key || auth ? { authorization: `Bearer ${auth || key}` } : {}) }, body: method === 'GET' ? undefined : JSON.stringify(body || {}) });
  return { status: r.status, to: r.headers.get('location'), cookies: r.headers.getSetCookie(), body: await r.json().catch(() => null) };
};
const jar = (r, name) => r.cookies.map((c) => c.split(';')[0]).find((c) => c.startsWith(name) && !c.endsWith('=')) || '';
// all the way through the account and back: gives the pass the page holds
async function visit() {
  const s = await call('POST', '/api/account/start'); assert.equal(s.status, 200);
  const q = new URL(s.body.to).searchParams; assert.equal(new URL(s.body.to).origin, 'https://hello.appdoivo.com'); assert.equal(q.get('app'), 'lodge');
  const b = await call('GET', `/api/account/back?state=${q.get('state')}&code=${SUB('c')}`, { cookie: jar(s, '__Host-lodge-state') });
  return { how: new URL(b.to).searchParams.get('account'), pass: jar(b, '__Host-lodge-pass'), state: q.get('state'), stateCookie: jar(s, '__Host-lodge-state') };
}
before(async () => {
  w = await startWorker({ env: { ACCOUNT, ACCOUNT_SECRET: KEY, ADMIN_PASSKEY: 'on', APP_ENV: 'production' } }); w.env.SITE = w.base;
  for (const [n, k, a] of [['Ana', 'ana-key', 0], ['Rui', 'rui-key', 0], ['Eva', 'eva-key', 1]]) w.db.prepare('INSERT INTO users (name, token_hash, token_enc, is_admin) VALUES (?, ?, ?, ?)').run(n, hash(k), await encrypt(k), a);
});
after(() => w.close());

test('a stranger with an account gets nothing but the question for a key', async () => {
  const v = await visit(); assert.equal(v.how, 'in');
  const r = await call('POST', '/api/account/session', { cookie: v.pass }); assert.deepEqual(r.body, { step: 'key' });
  assert.equal((await call('GET', '/api/me', { cookie: v.pass })).status, 401); assert.equal((await call('POST', '/api/account/link', { cookie: v.pass })).status, 401);
});
test('key once, then the account alone; a used pass opens nothing', async () => {
  const v = await visit(); assert.equal((await call('POST', '/api/account/link', { key: 'ana-key', cookie: v.pass })).status, 200);
  assert.deepEqual(said.at(-1), ['a', true]); assert.equal((await call('POST', '/api/account/link', { key: 'rui-key', cookie: v.pass })).status, 400);
  const n = await visit(), s = await call('POST', '/api/account/session', { cookie: n.pass }); assert.match(s.body.session, /^s\.[0-9a-f]{64}$/);
  assert.equal((await call('GET', '/api/me', { key: s.body.session })).body.name, 'Ana');
  assert.equal((await call('POST', '/api/account/session', { cookie: n.pass })).status, 401);
  const a = (await call('GET', '/api/account', { key: 'ana-key' })).body; assert.deepEqual([a.linked, a.avatar, a.beta], [true, 'frog', true]);
});
test('one account, one person', async () => {
  const v = await visit(), r = await call('POST', '/api/account/link', { key: 'rui-key', cookie: v.pass }); assert.equal(r.status, 409); assert.equal(r.body.error, 'err_account_taken');
});
test('sign out everywhere ends the account sessions, only with the secret; the key still works', async () => {
  const s = (await call('POST', '/api/account/session', { cookie: (await visit()).pass })).body.session;
  assert.equal((await call('POST', '/api/account/signout', { auth: 'x'.repeat(40), body: { sub: SUB('a') } })).status, 401); assert.equal((await call('GET', '/api/me', { key: s })).status, 200);
  assert.equal((await call('POST', '/api/account/signout', { auth: KEY, body: { sub: SUB('a') } })).status, 200); assert.equal((await call('GET', '/api/me', { key: s })).status, 401);
  assert.equal((await call('GET', '/api/me', { key: 'ana-key' })).status, 200);
});
test('an admin never gets in with the account alone, not even when made one afterwards', async () => {
  const s = (await call('POST', '/api/account/session', { cookie: (await visit()).pass })).body.session;
  w.db.prepare("UPDATE users SET is_admin = 1 WHERE name = 'Ana'").run();
  const me = await call('GET', '/api/me', { key: s }); assert.equal(me.status, 401); assert.equal(me.body.error, 'err_passkey_required');
  const r = await call('POST', '/api/account/session', { cookie: (await visit()).pass }); assert.equal(r.status, 403); assert.equal(r.body.error, 'err_account_admin');
  w.db.prepare("UPDATE users SET is_admin = 0 WHERE name = 'Ana'").run();
});
test('leaving the account: the key works, the account does not', async () => {
  assert.equal((await call('DELETE', '/api/account', { key: 'ana-key' })).status, 200); assert.deepEqual(said.at(-1), ['a', false]);
  assert.deepEqual((await call('POST', '/api/account/session', { cookie: (await visit()).pass })).body, { step: 'key' }); assert.equal((await call('GET', '/api/me', { key: 'ana-key' })).status, 200);
});
test('a wrong state, another site and an account that refuses all fail safely', async () => {
  const s = await call('POST', '/api/account/start'), q = new URL(s.body.to).searchParams;
  assert.match((await call('GET', `/api/account/back?state=${q.get('state')}&code=${SUB('c')}`)).to, /account=failed/);
  assert.equal((await call('POST', '/api/account/start', { origin: 'https://evil.example' })).status, 403);
  sub = ''; const v = await visit(); sub = SUB('a'); assert.equal(v.how, 'failed'); assert.equal(v.pass, '');
});
test('a person removed from the list takes the link along', async () => {
  const v = await visit(); await call('POST', '/api/account/link', { key: 'rui-key', cookie: v.pass }); w.db.prepare("DELETE FROM users WHERE name = 'Rui'").run();
  assert.equal(w.db.prepare('SELECT COUNT(*) AS n FROM account_links').get().n, 0);
});
test('the demo has no account, even with the secret set, and keeps its guest and admin', async () => {
  const d = await startWorker({ env: { ACCOUNT, ACCOUNT_SECRET: KEY, APP_ENV: 'demo' } });
  assert.deepEqual(await (await fetch(d.base + '/api/account/ready')).json(), { ready: false });
  assert.deepEqual((await (await fetch(d.base + '/api/demo')).json()).keys.map((k) => k.role), ['guest', 'admin']);
  assert.ok((await fetch(d.base + '/api/account/start', { method: 'POST' })).status >= 400); await d.close();
});
