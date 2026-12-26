// a wrong address shows our own page: both the real lodge and the demo (26 Dec 2026: only the demo had the line, the real one stayed an empty white page)
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
const at = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('both lodges answer a wrong address with a page and a way back', () => {
  for (const f of ['wrangler.toml', 'wrangler.prod.toml']) assert.match(at(f), /\[assets\][^[]*not_found_handling = "404-page"/, f);
  assert.match(at('public/404.html'), /<a href="\/">/);
});
