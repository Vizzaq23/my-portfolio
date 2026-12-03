# Portfolio component and reference audit

**Correction, 2026-11-16:** User rejected the harbor art direction and requested rollback. Harbor visuals were reverted to the previous playable hills level. References to harbor art below describe the rejected experiment, not the accepted direction. The reference audit remains research only.

Date: 2026-11-16. Scope: existing portfolio, every non-Atlas route and its visible component families. Atlas deliberately excluded per user direction. This is an implementation map, not a claim that all recommendations were implemented. Studio is inventoried as an existing design study, not adopted as the replacement site.

## Evidence and coverage

Source: app route files, shared layout, navigation, home sections, project/demo/map/disclosure components, studio templates and data. Browser: homepage sections, TCG case study, studio index, all nine studio project routes, PDF endpoint and missing-page response. All valid routes returned200; PDF content type application/pdf; missing page404. No completed broken images detected at route sampling (not a guarantee for lazy/external content). Studio Physical builds filter returned3 projects. Hero widths320/390/768 showed no document overflow or overlap with profile controls. Gameplay landing remained65px after art changes. Build, lint and types passed.

Screenshots: `.taste-skill/hero-final/harbor-level.png`, `audit-{projects,about,experience,contact}.png`. Initial section screenshots caught entrance fades; use `audit-{about,experience,contact}-settled.png` for resting-state review. Fixed navigation appears inside tall element captures because it stays fixed while capture scrolls; do not mistake that for a layout defect.

REA inspected four previously downloaded public Dawn JavaScript assets in `C:/Users/Quintin/AppData/Local/Temp/d2dawn-research`. Parent evidence `ev_2ba06e4b5e96dc76b022cde79556352e52d9fc86ab91c6bbc6ab24872b7cc8cf`; summary `ev_312b23b3a52b98f35a41fc862c17d63604d5005c764aa4bb91c73037d9ed1c66`. Four parsed files, zero parse failures; semantic coverage unknown/partial,3213 unresolved semantic observations. This is static captured-artifact evidence, not a fresh network capture or backend reconstruction. Direct source anchors: HeroLogo.D3ozV7ws.js pointermove/pointerleave handlers and dither:ripple dispatch; SmokeBackground.CVpqIpd4.js webgl2 context, pointer handlers, IntersectionObserver and document.hidden gates; Dock.CunRAIQT.js RAF particle loop and in-view observer. Suggested adaptations below are design judgments, not recovered original source licenses. Do not copy private-site code/assets without establishing permission.

## Reference key

- [Dawn](https://d2dawn.dev/): captured pixel feedback implementation inspected with REA; adapt small pixel response and reset/visibility behavior.
- [Aceternity 3D card](https://ui.aceternity.com/components/3d-card-effect): pointer tilt reference, already adapted using existing Motion.
- [Magic UI hover button](https://magicui.design/docs/components/interactive-hover-button): compact action feedback reference, already adapted to coin-pop.
- [Magic UI Hero Video Dialog](https://magicui.design/docs/components/hero-video-dialog): actual local component already present; refine presentation instead of adding a second player.
- [Magic UI Scroll Progress](https://magicui.design/docs/components/scroll-progress): actual local component already present.
- [Aceternity Timeline](https://ui.aceternity.com/components/timeline): actual local component already present with local accessibility/responsive changes.
- [Motion Primitives](https://motion-primitives.com/): actual local Disclosure already present. Animated Background is a candidate for selection feedback; its documentation request returned403 during this audit, so exact current API/license not verified here.
- [shadcn Tabs](https://ui.shadcn.com/docs/components/base/tabs): documented keyboard-oriented panel pattern. Candidate only; not installed. Current docs redirect to Base UI variant, so don't mix it blindly with existing Radix dependencies.
- [Antwi](https://antwi.dev/), [Navbar Gallery](https://navbar.gallery), [Footer Design](https://footer.design), [CTA Gallery](https://cta.gallery): saved layout references for future visual comparison, not technically reverse-engineered in this pass.
- Full recovered41-link shelf: `.taste-skill/references.html`. Not all41 sites were audited; illustration/prompt libraries and unrelated map/glass effects are not automatically useful to this site.

## Home and shared components

| Component / owner | Before / observed | After / recommended reference use | Why / priority |
|---|---|---|---|
| Root layout, typography, global CSS | Multiple theme/style sheets, mixed flat pixel and rendered artwork | Establish shared navy/cream/gold surfaces, spacing and focus tokens across sections; keep pixel type for short accents | Consistency before adding motion; high |
| NavBar | Native anchor navigation, active section state, numbered colored buttons | Preserve anchors; add one short pixel fill/underline like Dawn rather than a full-screen transition | Clear current position without delaying navigation; medium |
| ScrollProgress | Magic UI component already integrated | Keep; unify with the game's gold progress line | Reuse actual component; low |
| HeroProfile / ArcadeHover | Large readable name, profile facts, subtle tilt | Keep typography stable; restrict tilt to profile and interactive previews | Current implementation already covers reference card behavior |
| Hero buttons | Coin-pop primary action and arrow feedback | Keep one primary action; test press/focus states across all button variants | Magic UI concept adapted to Mario; medium |
| PlayableHero / PlayerSprite | User-controlled game embedded below hero | Implemented harbor art, foreground platform grammar, parallax scenery, game HUD and finish gate | Keep optional play separated from professional introduction |
| HarborScenery | Original vector pixel coast, palms, lighthouse, sailboat | Further course expansion should use distinct landmarks and increasing jump sequences | Original brand art, not generic glass effects |
| HeroClouds / HeroSun / RetroSky | Ambient sky and character motion | Keep scenery behind copy, share pause/reduced-motion policy | Avoid multiple competing ambient loops |
| SceneryToggle / WorldMotion | Pause preference plus intersection-driven reveals | Keep static content readable; unify local motion controls where understandable | Dawn's visibility gating is useful; full WebGL smoke is unnecessary |
| Projects featured grid | Three demos with descriptions and multiple actions | Maintain actual product media; standardize preview aspect ratios and action order | Actual Magic UI dialog already used; high |
| ProjectDemo / HeroVideoDialog | Local TCG/Trainer videos, external LinkedIn Pinball embed, loading/error/retry | Larger consistent play control, clear duration; preserve retry/direct link and Escape/focus restoration | Refine installed Magic UI component; high |
| ProjectDisclosure / motion-primitives Disclosure | Engineering details and demo provenance expand inline | Keep summary visible, animate only secondary detail height; unify chevron and focus treatment | Existing component is the right fit; medium |
| ProjectWorldMap | Nine selectable levels + preview + separate detailed panel | Add a compact list view on mobile, preserving map as optional exploration | shadcn-style panel semantics could help; do not turn navigation into a game requirement; high |
| ProjectMapRunner | Runner travels to selected map node | Keep short travel, snap under reduced motion; make selected node immediately obvious | Dawn feedback principle; medium |
| ProjectCard detail dock | Repeats title/image/summary already in map preview | Consolidate into one selected-project panel, with deep case-study link | Biggest reduction in project-section scrolling; high |
| ProjectBackdrop / OnePieceSprites | Atmospheric art around content | Keep artwork peripheral and use consistent scale/palette | Art alignment beats more animation; medium |
| OnePieceEasterEgg | Native trigger, portal dialog, discovery state | Add a tiny discovered stamp; preserve Escape, focus return and readable copy | Dawn's small celebratory feedback fits; medium |
| About | Bio, proof stats, strengths, job preference, large container | Short editorial intro plus three concise proof cards, retain detailed story below | Reuse existing card/focus treatment; high |
| RetroAbout / AboutFloor / WorldLabel | Large decorative world framing | Reduce vertical scenery padding and align section labels consistently | Preserve identity while improving reading rhythm; high |
| GitHubHeatmap | External image, loading/error state, separate miniature level | Keep real data and fallback; reduce decorative height, style pending state plainly | No fake counts or animated-number inflation; medium |
| Experience | Sentari narrative plus full timeline repeat some facts | One outcome-led Sentari entry; secondary detail in existing Disclosure | Aceternity Timeline already installed; high |
| Timeline | Sticky dates and scroll-driven track | Shorten spacing, unify card shape with project cards; reduce motion already supported | Refine existing licensed source; high |
| CredlyBadge | Third-party embed plus direct verification link | Keep fixed-size badge slot and direct link when embed fails | No animation library needed; medium |
| RetroAirship | Moving decorative ships and cloud layers | Reduce overlap near reading areas; keep Luffy discovery | Art should reinforce section, not obscure it |
| Contact | Email CTA, résumé/socials over rendered cave art | Strong opaque reading surface, larger email action, optional copy-email confirmation | CTA Gallery for hierarchy; native clipboard feedback if later implemented; high |
| CaveFish / WorldAmbience / WarpPipeLink | Ambient motion and back-to-top pipe | Retain optional Easter egg; match pixel art to rest of site over time | Avoid mixing rendered and flat art without intention |
| Footer | Copyright, build credit, back-to-top | Compact final navigation plus contact availability | Footer Design reference family; low |
| JsonLd / analytics / fonts | Nonvisual infrastructure | Preserve; no animation addition | Not every component needs a visual effect |

## Every remaining non-Atlas page

| Route / component | Before / observeded | After / reference opportunity | Priority |
|---|---|---|---|
| /projects/tcg-shelf: heading + actions | Plain dark page with repeat white boxes | Use homepage typography, project hero preview, outcome/role/stack summary | High |
| Same: collector context + demo | Personal context and existing video dialog | Keep personal story short and demo prominent; reuse Magic UI player | High |
| Same: architecture | Static three-column diagram plus ordered list | Add selectable Browser/Application/Data detail using a tab pattern; preserve a complete static diagram | Medium |
| Same: decisions + validation | Long repeated Problem/Implementation/Validation blocks | Existing Disclosure for optional depth, compact section navigation/reading progress | High |
| /resume | Inline PDF response200 | Keep direct PDF access; optional accessible HTML summary beside existing homepage résumé link | Low; don't wrap PDF in game UI |
| /studio: WorkIndex | Filterable nine-project design-study grid | Reuse the filtering logic in a future compact homepage list; Motion Primitives selected-background candidate | High reusable behavior, no studio redesign |
| /studio: hero/about/navigation/footer | Separate illustrated maker-studio identity, noindex | Treat as comparison material; do not merge incompatible style into current Mario site | Intentional exclusion from implementation |
| /studio/lavender | Shared template, fabrication/community project | Add process photos and captioned outcome evidence if available; no fabricated metrics | Content first |
| /studio/arcade | Shared template, physical arcade build | Show build sequence and hardware/software breakdown; image gallery candidate | Content first |
| /studio/sunny-hq | Shared template, software project | Product walkthrough and actual workflow screenshot; distinguish shipped versus experimental | High |
| /studio/game-balancer | Shared template, game/AI project | Diagram of inputs/evaluation/output; small tabs for methods/results if actual evidence exists | Medium |
| /studio/tcg-coach | Shared template, TCG project | Screenshot-led user journey and current status; separate from TCG Shelf | High |
| /studio/adaptive-shooter | Shared template with existing video | Lead with playable behavior demo and concise adaptation explanation | High |
| /studio/pinball | Shared template with external demo | Hardware→input→game-state→display diagram; local permitted video later for reliable playback | High |
| /studio/trading-agent | Shared template | Make experimental scope explicit; explain data flow without implying investment outcomes | Content accuracy first |
| /studio/tcg-shelf | Shared template links to original case study | Consolidate entry points so reviewers know which is the canonical detailed story | High |
| All studio/[slug]: image/stack/highlights/back link | Same template reused nine times; all routes sampled200 | Extract reusable evidence-led case-study blocks; native links, accessible gallery only where needed | Medium |
| Missing route / not-found | Wrong castle theme, home recovery link, expected404 | Keep recovery instant; optional tiny flag reaction, no forced animation | Low |

## Implementation order

1. Use the restored pre-harbor playable level as the current baseline; no new visual direction is approved.
2. Compact the project map/selected detail and standardize demo presentation. Preserve all nine projects.
3. Restyle About and Experience using the same surfaces; shorten duplicate text, keep substantive evidence.
4. Bring the TCG case study into that system, then reuse its structure for other actual projects.
5. Finish contact/footer, selected-state details and optional discovery feedback.

Do not install a second animation engine for these tasks: Motion is already present. Add genuine referenced components selectively with their exact source/license recorded, rather than claiming custom lookalikes are the original. Avoid global cursor replacement, forced intro transitions, full-page smoke, autoplay audio and additional glass layers. These are editorial recommendations based on this site's reading and interaction needs.

## Limits

This is a route/component audit and selective reference investigation, not an exhaustive accessibility, security, dependency, backend or41-reference-site audit. External video playback, physical touch devices, PDF contents and performance on low-end devices were not fully tested. The game remains a short optional collectible course; platform block markings are decorative, not head-hit reward blocks. Detailed gameplay expansion is separate from this art pass.

## Source ownership inventory

Static import traversal from reviewed route/layout roots (includes utilities/data; runtime conditional visibility can differ):

- `src/app/layout.tsx`
- `src/app/not-found.tsx`
- `src/app/page.tsx`
- `src/app/projects/tcg-shelf/page.tsx`
- `src/app/studio/[slug]/page.tsx`
- `src/app/studio/layout.tsx`
- `src/app/studio/page.tsx`
- `src/app/studio/WorkIndex.tsx`
- `src/components/About.tsx`
- `src/components/AboutFloor.tsx`
- `src/components/aceternity/timeline.tsx`
- `src/components/ArcadeHover.tsx`
- `src/components/CaveFish.tsx`
- `src/components/Contact.tsx`
- `src/components/CredlyBadge.tsx`
- `src/components/Experience.tsx`
- `src/components/GitHubHeatmap.tsx`
- `src/components/HarborScenery.tsx`
- `src/components/HeroClouds.tsx`
- `src/components/HeroIdleSprite.tsx`
- `src/components/HeroProfile.tsx`
- `src/components/HeroSun.tsx`
- `src/components/JsonLd.tsx`
- `src/components/magicui/hero-video-dialog.tsx`
- `src/components/magicui/scroll-progress.tsx`
- `src/components/motion-primitives/disclosure.tsx`
- `src/components/NavBar.tsx`
- `src/components/OnePieceEasterEgg.tsx`
- `src/components/OnePieceSprites.tsx`
- `src/components/PlayableHero.tsx`
- `src/components/ProjectBackdrop.tsx`
- `src/components/ProjectCard.tsx`
- `src/components/ProjectDemo.tsx`
- `src/components/ProjectDisclosure.tsx`
- `src/components/ProjectMapRunner.tsx`
- `src/components/Projects.tsx`
- `src/components/ProjectWorldMap.tsx`
- `src/components/RetroAbout.tsx`
- `src/components/RetroAirship.tsx`
- `src/components/RetroSky.tsx`
- `src/components/SceneryToggle.tsx`
- `src/components/WarpPipeLink.tsx`
- `src/components/WorldAmbience.tsx`
- `src/components/WorldLabel.tsx`
- `src/components/WorldMotion.tsx`
- `src/data/experience.ts`
- `src/data/projects.ts`
- `src/lib/analytics.ts`
- `src/lib/daily-refresh.ts`
- `src/lib/project-map-route.ts`
- `src/lib/site-url.ts`
- `src/lib/utils.ts`

Legacy components outside these route import chains were not treated as visible page elements. Atlas is excluded.
