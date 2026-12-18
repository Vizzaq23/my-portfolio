// Local production preview only. PWLOCAL may point to a separately installed
// playwright or playwright-core module. No external requests or system clipboard.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PWLOCAL || "playwright");
const base = new URL(process.env.BASE || "http://127.0.0.1:3000");
assert.ok(base.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname));
const chart = JSON.parse(await readFile("public/worlds/archipelago/chart.json", "utf8"));
const ids = chart.map(p => p.id).filter(id => id !== "gate");
const browser = await chromium.launch({ headless: true, channel: process.env.PORTFOLIO_BROWSER || "chrome" });
const phone = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };
let failures = 0;

async function check(name, test, options = {}) {
  const context = await browser.newContext({ baseURL: base.href, ...phone, ...options });
  try {
    const errors = [];
    await context.route("**/*", route => {
      const url = new URL(route.request().url());
      if (url.origin !== base.origin || url.pathname.startsWith("/_vercel/")) return route.abort();
      return route.continue();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    page.on("pageerror", e => errors.push(e.message));
    await test(page, context);
    assert.deepEqual(errors, []);
    console.log("PASS", name);
  } catch (error) {
    failures++;
    console.error("FAIL", name, error.message);
  } finally {
    await context.close();
  }
}

async function returned(page, id) {
  await page.waitForFunction(id => document.activeElement?.dataset.projectShortcut === id, id);
  const visible = await page.evaluate(() => {
    const link = document.activeElement;
    const r = link.getBoundingClientRect();
    const clip = link.closest("[data-project-scroll]").getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return r.left >= clip.left - 1 && r.right <= clip.right + 1 &&
      r.top >= 0 && r.bottom <= innerHeight && link.contains(hit);
  });
  assert.ok(visible, id + " focus is clipped");
}

try {
  await check("cold taps work even when scripts cannot run", async page => {
    await page.goto("/castle");
    const links = page.locator("[data-project-shortcut]");
    const order = await links.evaluateAll(anchors => anchors.map(a => a.dataset.projectShortcut));
    assert.deepEqual(order.slice(0, 2), ["tcg-shelf", "pinball"]);
    assert.deepEqual([...order].sort(), [...ids].sort());
    for (const id of ids) {
      for (const attr of ["data-island", "data-project-shortcut"]) {
        assert.equal(await page.locator(`[${attr}="${id}"]`).getAttribute("href"), "/projects/" + id);
      }
    }
    await links.first().tap();
    await page.waitForURL("**/projects/tcg-shelf");
    assert.equal(await page.locator("article h1").innerText(), "One Piece TCG Shelf");
    assert.match(await page.locator("article").innerText(), /300 cents/);
  }, { javaScriptEnabled: false });

  for (const width of [390, 1440]) {
    await check("shared projects return visible focus at " + width, async page => {
      for (const id of ids) {
        await page.goto("/castle#project/" + id);
        await page.locator('[role="dialog"] h2').waitFor();
        assert.equal(await page.locator('[role="dialog"] a').first().getAttribute("href"), "/projects/" + id);
        await page.keyboard.press("Escape");
        await returned(page, id);
        assert.equal(new URL(page.url()).hash, "");
      }
    }, { ...(width === 1440 ? { viewport: { width, height: 900 }, hasTouch: false, isMobile: false } : {}), reducedMotion: "reduce" });
  }

  await check("island lettering stays single and full width throughout its animation", async page => {
    await page.goto("/castle");
    await page.locator("[data-player-boat][data-x]").waitFor({ state: "attached" });
    await page.evaluate(() => document.fonts.ready);
    const label = chart.find(item => item.id === "tcg-shelf").label;
    const island = page.locator('[data-island="tcg-shelf"]');
    await island.locator("[data-island-label]").waitFor();
    const sign = await island.evaluate(link => {
      const text = link.querySelector("[data-island-label]");
      const animations = link.getAnimations({ subtree: true }).filter(a =>
        a.effect.target.contains(text) && a.effect.getTiming().iterations === Infinity);
      // Sample the actual lettering. The sign's outer hit box can stay full size
      // even while a rotating face is edge-on or its reverse is showing.
      const ceiling = document.querySelector('nav[aria-label="Primary"]').getBoundingClientRect().bottom;
      const samples = [0, .25, .5, .75].map(fraction => {
        for (const animation of animations) {
          const { delay, duration } = animation.effect.getTiming();
          animation.pause();
          animation.currentTime = delay + duration * (1 + fraction);
        }
        const { width, top } = text.getBoundingClientRect();
        return { width, clearance: top - ceiling };
      });
      return { samples, natural: text.offsetWidth, lettering: link.textContent.trim() };
    });
    assert.ok(sign.natural > 0 && sign.samples.every(sample =>
      Math.abs(sample.width - sign.natural) < 1 && sample.clearance >= 0), JSON.stringify(sign));
    assert.equal(sign.lettering, label);
  }, { viewport: { width: 568, height: 320 }, reducedMotion: "no-preference" });

  await check("Tab reveals every island and its sign between the fixed controls", async page => {
    for (const [width, height] of [[640, 400], [568, 320], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/castle");
      await page.locator("[data-player-boat][data-x]").waitFor({ state: "attached" });
      await page.evaluate(() => document.fonts.ready);
      await page.getByRole("link", { name: "Skip to project list" }).focus();
      for (const { id, label } of chart.filter(item => item.id !== "gate")) {
        await page.keyboard.press("Tab");
        const shown = await page.evaluate(({ id, label }) => {
          const island = document.activeElement;
          if (island.dataset.island !== id) return false;
          const face = island.querySelector("[data-island-label]");
          if (!face || face.textContent !== label) return false;
          const sign = face.getBoundingClientRect();
          const art = island.getBoundingClientRect();
          const header = document.querySelector('nav[aria-label="Primary"]').getBoundingClientRect();
          const tray = document.querySelector("[data-project-rail]").getBoundingClientRect();
          return sign.width > 0 && sign.left >= 0 && sign.right <= innerWidth &&
            sign.top >= header.bottom && sign.bottom <= tray.top &&
            art.left >= 0 && art.right <= innerWidth &&
            island.contains(document.elementFromPoint(sign.x + sign.width / 2, sign.y + sign.height / 2));
        }, { id, label });
        assert.ok(shown, id + " focus hidden at " + width + " × " + height);
      }
    }
  }, { isMobile: false, hasTouch: false, reducedMotion: "reduce" });

  for (const reducedMotion of ["reduce", "no-preference"]) {
    await check("island focus takes the camera from steering and survives rotation · " + reducedMotion, async page => {
      await page.goto("/castle");
      const boat = page.locator("[data-player-boat][data-x]");
      await boat.waitFor({ state: "attached" });
      await page.evaluate(() => document.fonts.ready);
      await page.keyboard.down("ArrowLeft");
      await page.waitForFunction(() => document.querySelector("[data-player-boat]").dataset.following === "true");
      await page.getByRole("link", { name: "Skip to project list" }).focus();
      await page.keyboard.press("Tab");
      // Auto-repeat from the old hold is not a new steering command.
      await page.keyboard.down("ArrowLeft");
      await page.keyboard.up("ArrowLeft");
      for (const [width, height] of [[390, 844], [640, 400], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
        const visible = await page.evaluate(({ id, label }) => {
          const link = document.activeElement;
          if (link.dataset.island !== id) return false;
          const face = link.querySelector("[data-island-label]");
          if (!face || face.textContent !== label) return false;
          const box = face.getBoundingClientRect();
          return box.left >= 0 && box.right <= innerWidth &&
            link.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
        }, chart.find(item => item.id === ids[0]));
        assert.ok(visible, "Island sign lost at " + width);
        assert.equal(await boat.getAttribute("data-following"), "false");
      }
      const start = Number(await boat.getAttribute("data-x"));
      await page.getByRole("button", { name: /^Steer/ }).press("Enter");
      await page.getByRole("button", { name: "Sail west" }).press("Enter");
      await page.waitForFunction(x => {
        const ship = document.querySelector("[data-player-boat]");
        const r = ship.getBoundingClientRect();
        return Number(ship.dataset.x) < x && ship.dataset.following === "true" &&
          r.x + r.width / 2 > 0 && r.x + r.width / 2 < innerWidth;
      }, start, { timeout: 3500 });
    }, { isMobile: false, hasTouch: false, reducedMotion });
  }

  for (const [width, height] of [[320, 568], [568, 320]]) {
    await check(`card actions and scroll controls at ${width} × ${height}`, async page => {
      await page.goto("/castle#project/tcg-shelf");
      const card = page.getByRole("dialog");
      const first = card.getByRole("link").first();
      const cue = card.getByRole("button", { name: /More/ });
      await cue.waitFor();
      const inView = await first.evaluate(link => {
        const rect = link.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.left + rect.width / 2, rect.bottom - 3);
        return link.contains(hit);
      });
      assert.ok(inView, "Primary action hidden below the fold");
      await cue.tap();
      await card.getByRole("button", { name: /Top/ }).tap();
      await cue.waitFor();
      await card.getByRole("button", { name: "Close project details" }).tap();
      await returned(page, "tcg-shelf");
    }, { viewport: { width, height }, reducedMotion: "reduce" });
  }

  await check("cave entrances request the standalone documents directly", async page => {
    const routes = new Set(["/player-stats", "/pinball", "/experience", "/contact"]);
    const requests = [];
    page.on("request", request => {
      const url = new URL(request.url());
      if (url.origin === base.origin && routes.has(url.pathname)) {
        requests.push([url.pathname, request.resourceType()]);
      }
    });

    for (const [from, selector, to, room] of [
      ["/", "a.level-runner", "/player-stats", "about"],
      ["/", 'a.runner-obstacle[href="/contact"]', "/contact", "contact"],
      ["/", '.hero-copy a[href="/contact"]', "/contact", "contact"],
      ["/projects/tcg-shelf", 'main a[href="/contact"]', "/contact", "contact"],
    ]) {
      await page.goto(from);
      await page.locator(selector).press("Enter");
      await page.locator(`main[data-stage="${room}"] h1`).waitFor();
      // These HTML rewrites have no React Server Component payload to fetch.
      assert.deepEqual(requests.splice(0), [[to, "document"]], selector);
    }
  }, { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, reducedMotion: "reduce" });

  await check("Tab releases the level camera and reveals the castle while playing", async page => {
    await page.goto("/");
    const play = page.getByRole("button", { name: "Play level", exact: true });
    await play.click();
    const scene = page.locator("[data-playing]");
    await page.locator('[data-playing="true"]').waitFor();
    await page.keyboard.down("ArrowRight");
    await page.waitForFunction(() => Number(document.querySelector("a.level-runner").dataset.x) > 30);
    await page.keyboard.press("Tab");
    await page.keyboard.up("ArrowRight");
    const castle = page.getByRole("link", { name: /^Enter the castle/ });
    for (let i = 0; i < 12; i++) {
      // Wait through two camera updates. Native Tab scrolls the item into view
      // before a still-running game can take the viewport back.
      const visible = await scene.evaluate(async el => {
        for (let frame = 0; frame < 2; frame++) await new Promise(requestAnimationFrame);
        const active = document.activeElement;
        const rect = active.getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return el.contains(active) && active !== el && active.contains(hit);
      });
      assert.ok(visible, "A focused level control disappeared behind the camera");
      if (await castle.evaluate(el => el === document.activeElement)) break;
      await page.keyboard.press("Tab");
    }
    assert.ok(await castle.evaluate(el => el === document.activeElement));
    assert.equal(await scene.getAttribute("data-playing"), "false");
    await page.keyboard.press("Enter");
    await page.waitForURL("**/castle");
  }, { isMobile: false, hasTouch: false, reducedMotion: "reduce" });

  await check("leaving Home exploration returns to a visible keyboard control", async page => {
    await page.goto("/");
    await page.locator('summary[aria-label="More level controls"]').press("Enter");
    // The OS preference disables the scenery switch, so Tab goes to Explore.
    await page.keyboard.press("Tab");
    const origin = page.getByRole("button", { name: "Explore this page" });
    assert.ok(await origin.evaluate(el => el === document.activeElement));
    await page.keyboard.press("Enter");
    const explorer = page.getByRole("region", { name: "Explore the home page" });
    await explorer.locator('.level-runner[data-surface="letter"]').waitFor();
    assert.equal(await origin.isVisible(), false, "The level menu covers the page being explored");
    await page.keyboard.press("x");
    assert.ok(await page.evaluate(() => {
      const ranges = Array.from(CSS.highlights.get("portfolio-break") ?? []);
      return ranges.some(range => {
        const parent = range.startContainer.parentElement;
        const bounds = range.getBoundingClientRect();
        return parent?.closest(".hero-profile-main") && bounds.top > 0 && bounds.bottom < innerHeight &&
          parent.contains(document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2));
      });
    }), "Smash must reach visible profile text");
    await page.getByRole("button", { name: "Restore page" }).press("Enter");
    assert.equal(await page.evaluate(() => CSS.highlights.get("portfolio-break")?.size), 0);
    await page.getByRole("button", { name: "Pause", exact: true }).press("Enter");
    await page.getByRole("button", { name: "Resume", exact: true }).waitFor();
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    assert.ok(await page.locator('summary[aria-label="More level controls"]').evaluate(el => el.getBoundingClientRect().top >= innerHeight));
    await page.keyboard.press("Escape");
    await page.locator("[data-portfolio-walk]").waitFor({ state: "detached" });
    assert.ok(await origin.evaluate(el => {
      const r = el.getBoundingClientRect();
      return el === document.activeElement &&
        el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    }));
  }, { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false, reducedMotion: "reduce" });

  await check("the starting harbor fits above the shortcuts in both orientations", async page => {
    for (const [width, height] of [[320, 568], [390, 844], [568, 320], [844, 320], [844, 390], [1024, 600], [1280, 720]]) {
      await page.setViewportSize({ width, height });
      await page.goto("/castle");
      await page.locator("[data-player-boat][data-x]").waitFor({ state: "attached" });
      await page.evaluate(() => document.fonts.ready);
      // Proximity is resolved on the boat frame. The sign paints on the next.
      await page.locator('[data-island="tcg-shelf"] [data-island-label]').waitFor();
      const fits = await page.evaluate(() => {
        const island = document.querySelector('[data-island="tcg-shelf"]');
        const label = island.querySelector("[data-island-label]");
        const rail = document.querySelector("[data-project-rail]").getBoundingClientRect();
        const title = label.getBoundingClientRect();
        const boat = document.querySelector("[data-player-boat]").getBoundingClientRect();
        const ceiling = document.querySelector('nav[aria-label="Primary"]').getBoundingClientRect().bottom;
        return getComputedStyle(label).visibility === "visible" && title.width > 0 &&
          title.left >= 0 && title.right <= innerWidth && title.top >= ceiling &&
          label.parentElement.getBoundingClientRect().top >= ceiling &&
          boat.top > title.bottom && boat.bottom <= rail.top;
      });
      assert.ok(fits, "Cropped harbor at " + width + " × " + height);
    }
  }, { reducedMotion: "reduce" });

  await check("ready map, Back and Forward, saved pause and OS override", async page => {
    await page.goto("/castle");
    await page.locator("[data-player-boat][data-x]").waitFor({ state: "attached" });
    const settings = page.locator('[aria-controls="map-options"]');
    await settings.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.innerText), "Wide view");
    await page.locator("#map-options .scenery-toggle").click();
    await page.reload();
    await page.locator('html[data-scenery-paused="true"]').waitFor({ state: "attached" });
    await settings.click();
    await page.locator("#map-options .scenery-toggle").click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => document.querySelector("#map-options .scenery-toggle").disabled);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.waitForFunction(() => document.documentElement.dataset.sceneryPaused === "false");
    await settings.click();
    await page.locator('[data-project-shortcut="pinball"]').tap();
    await page.locator('[role="dialog"] h2').waitFor();
    await page.goBack();
    await returned(page, "pinball");
    await page.goForward();
    assert.equal(await page.locator('[role="dialog"] h2').innerText(), "Pinball");
  });

  await check("blocked demo can retry and close", async page => {
    const media = "**/demos/tcg-20260911.mp4";
    await page.route(media, r => r.abort());
    await page.goto("/projects/tcg-shelf");
    const launch = page.getByRole("button", { name: /^Watch One Piece/ });
    await launch.click();
    const retry = page.getByRole("button", { name: "Retry demo" });
    await retry.waitFor();
    await page.unroute(media);
    await retry.click();
    await page.waitForFunction(() => document.querySelector("video")?.readyState >= 2);
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => document.activeElement?.classList.contains("hero-video-trigger"));
  });

  await check("keyboard activation of on-screen controls moves once and keeps focus", async page => {
    const epoch = new Date("2026-12-13T16:00:00Z");
    await page.clock.install({ time: epoch });
    await page.goto("/");
    await page.getByRole("button", { name: "Play level", exact: true }).click();
    const group = name => page.getByRole("group", { name, exact: true });
    await group("Look around the level").waitFor();
    await page.clock.pauseAt(new Date(+epoch + 60_000));
    for (const [label, selector] of [
      ["Touch game controls", "a.level-runner"],
      ["Page exploration controls", "[data-portfolio-walk] .level-runner"],
    ]) {
      await page.clock.runFor(480);
      const right = group(label).getByRole("button", { name: "Move right" });
      if (label === "Touch game controls") {
        // The pad precedes the course so keyboard users can play without
        // focusing scenery, which stops the game camera.
        for (let i = 0; i < 3; i++) await page.keyboard.press("Shift+Tab");
        assert.ok(await right.evaluate(el => el === document.activeElement));
      }
      const runner = page.locator(selector);
      const x = async () => Number(await runner.getAttribute("data-x"));
      const start = await x();
      await right.press("Enter");
      await page.clock.runFor(250);
      const moved = await x();
      assert.ok(moved > start, label + " did not move");
      assert.ok(await right.evaluate(el => el === document.activeElement));
      const floor = await runner.getAttribute("data-y");
      await group(label).getByRole("button", { name: "Jump" }).press("Space");
      await page.clock.runFor(80);
      assert.notEqual(await runner.getAttribute("data-y"), floor);
      await page.clock.runFor(1120);
      assert.equal(await x(), moved, label + " kept moving after a single activation");
      await page.keyboard.press("Escape");
      if (label === "Touch game controls") {
        await page.locator('[data-playing="false"]').waitFor();
        await page.locator('summary[aria-label="More level controls"]').press("Enter");
        await page.getByRole("button", { name: "Explore this page" }).press("Enter");
        await page.locator("[data-portfolio-walk]").waitFor();
      }
    }
  }, { reducedMotion: "reduce" });

  await check("the same simulated jump hold produces the same height on keys and touch", async (page, context) => {
    const epoch = new Date("2026-12-13T16:00:00Z");
    await page.clock.install({ time: epoch });
    await page.goto("/");
    await page.getByRole("button", { name: "Play level", exact: true }).click();
    await page.locator('[data-playing="true"]').waitFor();
    await page.clock.pauseAt(new Date(+epoch + 60_000));
    await page.clock.runFor(320);
    const box = await page.getByRole("button", { name: "Jump", exact: true }).boundingBox();
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    const cd = await context.newCDPSession(page);
    const send = async (type, down) => {
      if (type === "keyboard") return page.keyboard[down ? "down" : "up"]("Space");
      return cd.send("Input.dispatchTouchEvent", { type: down ? "touchStart" : "touchEnd", touchPoints: down ? [point] : [] });
    };
    await page.evaluate(() => {
      const runner = document.querySelector("a.level-runner");
      window.heights = [];
      new MutationObserver(() => window.heights.push(Number(runner.dataset.y)))
        .observe(runner, { attributes: true, attributeFilter: ["data-y"] });
    });
    for (const hold of [100, 180, 550]) {
      const peaks = [];
      for (const input of ["keyboard", "touch"]) {
        await page.evaluate(() => { window.heights = []; });
        await send(input, true);
        await page.clock.runFor(hold);
        await send(input, false);
        await page.clock.runFor(1200 - hold);
        const heights = await page.evaluate(() => window.heights);
        assert.equal(heights.at(-1), 0, input + " did not land");
        peaks.push(Math.max(...heights));
      }
      assert.ok(peaks[0] > 80);
      assert.equal(peaks[0], peaks[1], hold + " ms hold");
      console.log(hold + " ms, keyboard and touch", peaks);
    }
  });

  await check("both scoring paths are reachable without motion", async page => {
    await page.goto("/projects/pinball");
    for (const total of ["1000", "1500"]) {
      if (total === "1500") await page.getByRole("checkbox").check();
      for (let n = 1; n <= 3; n++) await page.getByRole("button", { name: "Send signal " + n }).click();
      assert.equal(await page.locator("output").innerText(), total);
    }
  }, { reducedMotion: "reduce" });

  await check("résumé aliases serve the same current PDF", async page => {
    const file = await readFile("src/content/resume.pdf");
    for (const path of ["/resume", "/resume.pdf"]) {
      const response = await page.request.get(path);
      assert.equal(response.status(), 200);
      assert.match(response.headers()["content-type"], /^application\/pdf/);
      assert.ok((await response.body()).equals(file));
    }
    console.log("PDF SHA-256", createHash("sha256").update(file).digest("hex"));
  });
} finally {
  await browser.close();
}
if (failures) process.exitCode = 1;
