import test from "node:test";
import assert from "node:assert/strict";
import { stat } from "node:fs/promises";
import { HeldActions } from "./held-actions.ts";
import { hullTarget } from "./hull.ts";
import { scoreSignals } from "./bumper.ts";
import { getSiteUrl } from "./site-url.ts";

test("a button tap lasts 100 ms at 120 Hz and cannot release a physical hold", () => {
  const inputs = new HeldActions();
  const press = (code, source) => inputs.press(source, code);
  const released = [];
  const tick = () => inputs.advanceTaps(source => released.push(inputs.release(source)));
  inputs.tap("right", press);
  for (let i = 0; i < 11; i++) tick();
  assert.equal(inputs.has("right"), true);
  tick();
  assert.equal(inputs.has("right"), false);
  assert.deepEqual(released, ["right"]);
  inputs.press("pointer:4", "jump");
  inputs.tap("jump", press);
  for (let i = 0; i < 12; i++) tick();
  assert.equal(inputs.has("jump"), true);
  assert.equal(inputs.release("pointer:4"), "jump");
  inputs.tap("right", press);
  inputs.clear();
  for (let i = 0; i < 13; i++) tick();
  assert.deepEqual(released, ["right", undefined]);
});

test("a touch release and lost capture produce one jump cut", () => {
  const inputs = new HeldActions();
  assert.equal(inputs.press("pointer:2", "jump"), true);
  assert.equal(inputs.press("pointer:2", "jump"), false);
  assert.equal(inputs.release("pointer:2"), "jump");
  assert.equal(inputs.release("pointer:2"), undefined);
});

test("switching between fingers and keys keeps each action held until its last release", () => {
  const inputs = new HeldActions();
  assert.equal(inputs.press("pointer:1", "right"), true);
  assert.equal(inputs.press("pointer:2", "jump"), true);
  assert.equal(inputs.press("Space", "jump"), false);
  assert.equal(inputs.release("pointer:2"), undefined);
  assert.equal(inputs.has("jump"), true);
  assert.equal(inputs.release("Space"), "jump");
  assert.equal(inputs.has("right"), true);
  inputs.clear();
  assert.equal(inputs.release("pointer:1"), undefined);
  assert.equal(inputs.has("right"), false);
  assert.equal(inputs.press("pointer:2", "jump"), true);
});

test("per-bumper scoring ignores contact noise without extending the cooldown", () => {
  // Pinball scoreboard game.py, on_bumper_hit, f5e171e.
  const same = [0, 120, 340].map(at => ({ at, bumper: "A" }));
  assert.deepEqual(scoreSignals(same).map(s => s.total), [500, 500, 1000]);
  assert.deepEqual(scoreSignals([0, 299, 300].map(at => ({ at, bumper: "A" }))).map(s => s.points), [500, 0, 500]);
  same[1].bumper = "B";
  assert.deepEqual(scoreSignals(same).map(s => s.total), [500, 1000, 1500]);
});

test("wave explanation agrees with the measured frame and the physical limits in the original map", () => {
  // Hand calculation for the Dec 13 sample. Difference .0670, sum -1.0978.
  const target = hullTarget(-.5154, -.5824);
  assert.ok(Math.abs(target.angle - .469) < 1e-9);
  assert.ok(Math.abs(target.lift - 1.97604) < 1e-9);
  assert.deepEqual(hullTarget(9, 2), { angle: 9, lift: -3.5 });
  assert.deepEqual(hullTarget(-9, -2), { angle: -9, lift: 3.5 });
  assert.equal(hullTarget(.5, .5).angle, 0);
});

test("the three scene derivatives stay within 50 kB, with originals intact", async () => {
  let total = 0;
  for (const name of ["OP01-001", "OP01-003", "OP01-016"]) {
    const card = suffix => new URL(`../../public/worlds/archipelago/cards/${name}.${suffix}`, import.meta.url);
    const { size } = await stat(card("map.webp"));
    assert.ok(size > 0 && size < (await stat(card("png"))).size);
    total += size;
  }
  assert.ok(total <= 50_000, String(total));
});

test("metadata has a canonical HTTPS fallback and respects a configured origin", () => {
  const prior = process.env.NEXT_PUBLIC_SITE_URL;
  try {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    assert.equal(getSiteUrl(), "https://www.quintinvizza.dev");
    for (const value of ["bad", "file:///portfolio", ""]) {
      process.env.NEXT_PUBLIC_SITE_URL = value;
      assert.equal(getSiteUrl(), "https://www.quintinvizza.dev");
    }
    process.env.NEXT_PUBLIC_SITE_URL = "https://example.org/preview";
    assert.equal(getSiteUrl(), "https://example.org");
  } finally {
    if (prior === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = prior;
  }
});
