import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import config from "../../next.config.ts";

const rooms = [
  ["/player-stats", "about", "index"],
  ["/pinball", "pinball", "pinball"],
  ["/experience", "experience", "experience"],
  ["/contact", "contact", "contact"],
];

test("public cave links resolve to the matching HTML even without JavaScript", async () => {
  const rewrites = await config.rewrites();
  for (const [path, room, file] of rooms) {
    const dest = rewrites.find(rule => rule.source === path)?.destination;
    assert.equal(dest, "/cave/" + file + ".html");
    const html = await readFile(join("public", dest), "utf8");
    assert.ok(html.includes('data-stage="' + room + '"'));
    assert.ok(html.includes('rel="canonical" href="https://www.quintinvizza.dev' + path + '"'));
    assert.doesNotMatch(html, /noindex|nofollow|localhost|127\.0\.0\.1/);
    for (const [href, stop] of rooms) assert.ok(html.includes('href="' + href + "#" + stop + '"'));
    for (const [, asset] of html.matchAll(/(?:src|srcSet|href)="(\/cave\/[^"]+)"/gi)) {
      assert.ok((await stat(join("public", asset))).size > 0, asset);
    }
    assert.ok(html.includes('href="/castle#cave"'));
  }
  assert.ok((await stat("public/cave/world.js")).size > 0);
});
