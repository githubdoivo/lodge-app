// The first visit: the party opens in Portuguese for everyone; the public demo follows the visitor's browser.
import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.localStorage ??= { getItem: () => null, setItem() {} }; globalThis.location ??= { hostname: 'x', search: '', hash: '' }; globalThis.document ??= { addEventListener() {}, documentElement: {} };
const { firstLang } = await import('../public/js/i18n.js');
test('first language', () => {
  assert.equal(firstLang('lodge-demo.appdoivo.com', 'en-GB'), 'en'); assert.equal(firstLang('lodge-demo.appdoivo.com', 'pt-PT'), 'pt'); assert.equal(firstLang('lodge-demo.appdoivo.com', 'de'), 'en');
  assert.equal(firstLang('lodge.appdoivo.com', 'en-GB'), 'pt'); assert.equal(firstLang('127.0.0.1', 'en-US'), 'pt');
});
