# Existing homepage: hero and projects

2026-11-16. Local review pass on `codex/portfolio-restart`; no push or deployment.

The user chose to improve the existing Mario / One Piece portfolio and set Atlas aside. The homepage now places larger pixel lettering directly in the sky, keeps useful actions visible, and uses a compact player profile. Featured work has one prominent TCG Shelf feature and two supporting projects. Existing demos, disclosures, map navigation, question blocks, and character discoveries remain in place. Atlas source and other tasks' edits were not changed by this pass.

Implementation: `src/app/page.tsx`, `src/components/HeroProfile.tsx`, `src/components/Projects.tsx`, and scoped `src/app/home-refresh.module.css`. `next.config.ts` supports optional `PORTFOLIO_BUILD_DIR` to separate validation and preview artifacts. Default build output remains `.next`. No dependency or third-party asset was added. All artwork and demo media were already in the repository.

## References recovered

`.taste-skill/references.html` contains 41 links recovered from the installed UI reference library and relevant portfolio notes, with source distinctions. It is not proof that every historical reference was recovered or every destination re-audited.

Opened [Dawn](https://d2dawn.dev/), [Jermaine Antwi](https://antwi.dev/), and [Magic UI Hero Video Dialog](https://magicui.design/docs/components/hero-video-dialog). Antwi informs personal voice and direct project access; the existing Magic UI implementation supplies the retained demo interaction. Dawn's restraint is inspiration only, without copied effects or code. Earlier research links such as Bruno Simon and Panic are labeled as research, not asserted to have been personally sent by the user.

## Verification

- Final production build passed compilation, lint, types, and all 20 static pages. Homepage first-load JS: 214 kB.
- Browser widths 320, 390, 768, 1440: no horizontal document overflow; name occupies two lines; role is visible in the first viewport.
- Both local TCG and trainer videos reached readyState 4. Escape closes the dialog and unmounts media. Production TCG check verified focus returns to its trigger and no page exceptions.
- Engineering disclosure expands; Sunny HQ selection and next-project selection update the map.
- Reduced-motion emulation disables Lakitu animation and keeps the heading visible.
- Desktop project anchor settles with its heading below the fixed header. A tablet profile/hint overlap was fixed and rechecked: profile bottom 762px, hint top 797px.
- Local analytics script returns 404, as expected without the hosted Vercel endpoint. A development-only reduced-motion hydration warning was observed; no claim of a complete accessibility or cross-browser audit. LinkedIn playback was not reverified.
- Screenshots and measurement reports: `.taste-skill/hero-before`, `hero-after`, `hero-final`. Production screenshots: `hero-final/hero-production.png`, `projects-production.png`; final tablet correction: `tablet-fixed.png`.

The broad design inspector passed with explicit allowances for the retained pixel font, arcade outlines/shadows, existing world labels, palette and surfaces, and small text elsewhere in the unchanged page. Eight warnings remain, mostly concerning the full-page legacy styling; this is not a clean universal design audit. Its name-only-title warning is contradicted by the measured visible role. Videos are user-triggered rather than autoplaying. The existing contribution chart scrolls independently on mobile.

## Visual review

Direction: existing-world refinement; no random draw (two existing sections with established art direction).

ROUND 1
Seen in one second: a software engineer inside a familiar platform-game world.
Idea (one sentence): Quintin's game-building identity becomes the framing for real engineering work.
Live thing: existing animated scenery, discoverable characters, skill blocks, and working demo players.
Layout words by section: hero=open sky with player profile / selected work=large feature plus supporting projects.
Scores: design 6.5 · usability 8 · creativity 7.5 · content 8 → raw overall 7.3; strict house-style cap 6.5.
Caps applied: deliberately retained pixel typography and arcade shadows; fewer than four distinct photographs in the changed sections. These house-style preferences do not override the user's requested identity.
Top three problems (most visible first), each with screenshot and fix:
1. Mobile sprites crossed the name (hero-after/mobile-fold.jpg): moved sprites into a dedicated upper band and removed the decorative falling spiny.
2. Tablet profile covered the skill hint (hero-final/tablet-fold.jpg): added bottom clearance, verified in tablet-fixed.png.
3. Secondary project text was too small: raised captions/category/tag text to 13px. Long legacy page and mixed art treatments remain outside this bounded pass.

Next: user visual review of the actual hero and projects. Physical-device performance and full assistive-technology testing remain unverified.

## Local previews

- Portfolio: `http://127.0.0.1:3036/` (production build).
- Reference shelf: `http://127.0.0.1:3037/references.html`.
- Build: PowerShell `$env:PORTFOLIO_BUILD_DIR='.next/hero-build'; npm run build`.
- Preview: same environment variable, then `npm run start -- --hostname 127.0.0.1 --port 3036`.
- Reference index: `python -m http.server 3037 --bind 127.0.0.1 --directory .taste-skill`.

## 2026-11-16 — Playable hero and hover interactions
- Replaced the bottom hero's idle scenery with a 3200px playable course: A/D or arrows move, Space/W/up jump, S/down drop through platforms, Escape pauses. Seven one-way platforms, 21 coins, finish/replay, fixed 120Hz physics, buffered jumps and coyote time. Explicit opt-in; blur, hidden tab and leaving viewport pause play. Touch buttons included; physical touch hardware not tested. Existing pixel runner and landscape reused; Nami remains.
- Added spring tilt on profile/project cards, gold pixel selection corners, preview zoom and a coin-pop hero button. Custom adaptations inspired by https://ui.aceternity.com/components/3d-card-effect and https://magicui.design/docs/components/interactive-hover-button using existing Motion; no new dependencies. Reduced-motion disables decorative hover movement.
- Production build including lint/types passed. Browser verified both move bindings, jump, landing at platform height65, collecting3 coins, camera translation, finish/replay and Escape. No overflow at320/390/768. Local preview3036 restarted (session21182); no deployment. Screenshot: .taste-skill/hero-final/playable-hero.png.

## 2026-11-16 — Harbor art direction and full page audit
Replaced stretched hills/stock floor with original HarborScenery SVG: layered islands/water, palm silhouettes, lighthouse and pirate sailboat. Added camera-linked slower scenery, grass-topped wooden platforms, shared pixel coins, flag gate, titled HUD, keycaps and route progress. Increased hero clearance for340px desktop game viewport. Platform art top now agrees with collision height. Build/lint/types passed, browser landed at65px again; no overflow320/390/768 and profile remains above controls. Preview3036 session7518. Screenshot .taste-skill/hero-final/harbor-level.png.
Non-Atlas route/component audit: docs/portfolio-reference-audit.md. All nine studio details, studio index, homepage,TCG case study,PDF and404 sampled; studio filter returned3 physical projects. REA static Dawn asset inspection recorded with explicit coverage limits. Recommendations are mapped, not all implemented.

## 2026-11-16 — Harbor rollback
User rejected harbor appearance. Restored prior hills, platform/coin/flag styling and hero spacing; removed HarborScenery. Playable controls retained. Build passed and refreshed browser visibly confirmed rollback. Preview3036 session31491.

## 2026-11-16 — Restore original Mario scene, add controls
Clarification: user meant the original pipe/castle scene, not either replacement course. PlayableHero now composes original RetroOverworld,Ground,Block,Platforms,WarpPipeLink,Staircase,EndScene and PlayerSprite with existing scenery CSS. Added only focused controls and DOM-measured collisions: solid pipes/stairs/blocks, one-way ledges, head-hit question-block callback, flag completion. Original responsive positions and artwork retained; this original scene fits the viewport rather than introducing a longer redesigned course. Browser verified pipe stops walking(x128), jump onto pipe(y96), stairs and flag completion; no overflow320/390/768. Finish waits for landing so player does not freeze midair. Build/lint/types passed for scene restoration; final landing-condition rebuild recorded in task output.
