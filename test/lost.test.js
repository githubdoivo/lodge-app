// a wrong address shows our own page: both the real lodge and the demo (26 Dec 2026: only the demo had the line, the real one stayed an empty white page)
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), at = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
test("both lodges answer a wrong address with a page and a way back", () => {
  for (const f of ["wrangler.toml", "wrangler.prod.toml"]) assert.match(at(f), /\[assets\][^[]*not_found_handling = "404-page"/, f);
  assert.match(at("public/404.html"), /<a href="\/">/);
});
