# Portfolio checks after the December 13 audit

The comparison uses the [audited production revision](https://github.com/Vizzaq23/my-portfolio/commit/2a7107dae54df0f6e2d8ecb31e64ef0ef7707f8d). The local branch used for implementation started at `e2b6b02` with uncommitted work. Compare against the production revision when reviewing what a visitor would see. The local implementation has no release of its own.

## Run a local production preview

Use Node 24 and the existing npm lockfile in a disposable checkout. The repository also contains a pnpm lockfile. This check uses npm without changing either lockfile. Keep the existing Next.js and ESLint versions together until a separate dependency update is tested.

```powershell
npm ci
npm run lint
npm test
npm run build
npm run start -- --hostname 127.0.0.1 --port 3100
```

In another terminal, use an installed copy of Playwright with Chrome. Set `PWLOCAL` to the absolute path to the Playwright package if Node cannot resolve it from this repository. The browser suite uses Playwright's clock and Chromium touch input. It was exercised with Playwright 1.62.1. No Playwright install or browser download is part of the app build.

```powershell
$env:BASE = 'http://127.0.0.1:3100'
npm run test:portfolio
```

The suite restricts browser requests to the local preview. It checks native links with JavaScript disabled, dialog focus on all nine projects, two short screen orientations, Home exploration, Back and Forward, session and OS motion choices, media failure and retry, keyboard and touch jumps, the scoring demo and both résumé URLs. It also activates on-screen controls with Enter and Space. Each activation lasts 12 simulation steps at 120 Hz, enough for a single 100 ms press. Run against a production build so developer overlays and hot reload cannot affect focus and timing.

## Contracts worth protecting

- **Entry and return.** A shortcut and its island share a real `/projects/<id>` destination. Once the map is ready, an ordinary activation can open `/castle#project/<id>` in place. Preserve modified clicks, shared fragments, Back, Forward and Escape. Check the center of the focused item with a real hit test. Reserve space for the fixed mobile controls at page end.
- **Order.** The chart under `public/worlds/archipelago` defines Lavender, Arcade, Sunny HQ, Game Balancer, TCG Coach, Adaptive Shooter, Pinball, Trading Agent and TCG Shelf, followed by the gate. The shortcut list starts with TCG Shelf, Pinball and the trainer. Keep the chart, level numbers and walking routes independent of the shortcut order.
- **Island focus.** Start at Skip to project list and Tab through the nine islands. At 640 × 400, the previous camera could leave only seven pixels of Pinball visible. Check the painted label, the island bounds and the fixed controls. At 568 × 320 the northernmost island places its focused label below the art to clear the header. Try holding a direction while pressing Tab, then rotate the screen. Keep the selected island in view until the visitor steers again. Check the on-screen controls with Enter as well as the arrow keys.
- **Island lettering.** Read TCG Shelf at rest and after closing its card. Its old two-sided label could render backwards in WebKit even when the hit test passed. The browser check samples the actual text width at four phases of the motion. A nearby sign can float vertically, and it holds still on focus or hover.
- **Work and scope.** The Sentari dashboard tracked referrals and retention. The 500+ active users belong to the platform. TCG Shelf shows the collector workflow and the distinction between a card number and a printing. Pinball identifies software leadership on a team project. Keep recording dates, private project labels and alternate routes to the evidence.
- **Examples.** The TCG [valuation source](https://github.com/Vizzaq23/TCG/tree/9034da17caf0ec35283544436b205ff631d281a1/lib/prices) separates missing prices from zero. Three priced copies at $1 and two unknowns give a known subtotal of $3. For the [Pinball handler](https://github.com/Vizzaq23/pinball-scoreboard/blob/f5e171e7317e84725de08a4b210d1b4e7bfb8dc3/game.py#L372-L381), signals at 0, 120 and 340 ms score 1,000 on one bumper or 1,500 when the second signal uses another bumper. The 300 ms cooldown is local to each bumper.
- **Motion and controls.** The OS setting wins over the session toggle. Blocked storage must still allow pausing for the current visit. Covered water and boats should stop updating. Resume from the same position. The wave explanation uses an existing pair of water samples and shows a dated example when live readings are unavailable. A pointer release followed by lost capture ends one hold. The page explorer allows two jumps until landing. Restore and resize clear broken elements and highlights. Escape returns to visible controls.
- **Shared links.** Check the 13 canonical entries in `/sitemap.xml`, robots, the absolute preview images and the Person URL. The public domain defaults to `https://www.quintinvizza.dev`. Keep both résumé files synchronized. At the audit baseline, `/resume` and `/resume.pdf` returned SHA-256 `18554b1c4f5d0b1aa2057c2306f1f55f5ffd4d403e46ec41e7782bbe965d40b2`.
- **Level focus.** At 390 pixels wide, play the level, hold a direction and Tab into the scenery. The level should pause and the browser should keep each focused control in view through the castle entrance. With touch controls active, Shift+Tab from the level reaches the pad without pausing. Check that Enter moves the player once.
- **Page exploration.** Start on the first available letter of the role line. Use the ground when letter highlighting is unavailable. Break a visible letter, restore it and exit to the original control. Keep the level controls and closed menus out of collision detection.

## Art and tooling

`npm run prepare:map-cards` regenerates three 80-pixel lossless WebPs from the original PNGs using the Sharp package available with this Next.js installation. It rejects more than 50,000 combined bytes. Keep the originals and compare the miniature cards in both camera modes at 1×, 2× and 3×. The islands, shortcut art and water reflections must use identical URLs for the same image.

`npm run lint` checks the tree with ESLint and then runs the Atlas vendor check. `lint:source` and `lint:assets` isolate application and asset-script issues. The existing CommonJS tools allow only their known Node, Sharp and palette imports. The three unchanged Atlas preview modules are checked as JavaScript modules with Node, separately from React and TypeScript rules. `lint:vendor` also compares their SHA-256 values and the MIT notice against the audited release with line endings normalized. Review the upstream sources and notice before changing those pins. Keep the art credits, font licenses and original notices with their assets.

## Release checks

Repeat slow first taps, keyboard return, the fixed footer, browser zoom and text spacing, no JavaScript, no WebGL and blocked media on a release candidate. Compare cold and warm transfers with the same browser and viewport. Inspect a real phone, VoiceOver and TalkBack before claiming device accessibility. Check hosted CI, public sharing previews and the separate signed-out TCG price states after any authorized release. Local browser results do not establish those outcomes.
