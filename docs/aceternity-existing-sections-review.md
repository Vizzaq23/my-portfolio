# Aceternity improvements within existing sections

Reviewed 2026-11-16. Proposal only; no application changes from this review.

User direction: new animations are welcome, but no new homepage sections. The rejected standalone “What I build” section must not return. Preserve the existing Mario/One Piece scenery, content, and direct project access.

## Evidence and coverage

- Enumerated 321 entries from the configured @aceternity registry through shadcn MCP, including components, blocks, pages, and all 19 interaction descriptions. These are registry entries, not 321 independently tested animations.
- Reviewed the current public Components, Blocks, Interactions, Feature Sections, Contact Sections, Navbars and a template page. Screened catalog categories; did not play every demo or inspect every paid implementation.
- Read current local HeroProfile, NavBar, Projects, ExpandableProjects, ProjectDemo, About, Experience, Contact and ArcadeHover source. Local source is authoritative; production may differ.
- Fetched source for tabs, resizable-navbar, stateful-button, card-hover-effect, glowing-effect, pointer-highlight and magnetic-button. Read full source for tabs, stateful-button, pointer-highlight and magnetic-button; targeted source signals for the others.
- Public Node fetches for pixel-prompt-button, direction-aware-selection, features-with-square-edges and feature-with-inline-icons returned 401. This establishes unauthenticated source unavailability, not whether the user owns a license. Public docs say Interactions require All-Access and an Aceternity Pro token. Do not equate browser sign-in or registry listing with CLI entitlement.
- No runtime animation audit in this review. No debug-port-enabled browser endpoint was found in the local Chrome/Edge process inventory; no REA attachment or application launch was performed. Recommendations below are design judgments grounded in source/catalog observations, not runtime performance claims.

## Recommended placements

| Existing location | Candidate | Concrete treatment | Integration files |
| --- | --- | --- | --- |
| Hero introduction | Hero Highlight or Pointer Highlight | A gold highlight draws once beneath one phrase in the existing role/description; keep the name and role immediately readable. Preserve scenery. | src/components/HeroProfile.tsx |
| Hero primary CTA | Magnetic Button | Small spring attraction on View projects, bounded to a few pixels; retain the anchor and existing coin feedback. Remove competing transforms if they interfere. | HeroProfile.tsx; ArcadeHover.tsx only if shared behavior changes |
| Featured projects | Glowing Effect | A warm gold edge follows the pointer around existing project cards. Keep thumbnails, videos and links. Use as an alternative to the current corner-highlight treatment; avoid layering every effect. | src/components/Projects.tsx; src/app/home-refresh.module.css |
| All-projects browser | Existing Expandable Cards plus Animated Tabs | Retain cartridge expansion and map synchronization. Inside the existing dialog, use Overview / Engineering / Demo where real content exists. The modal currently has a static hero image and text; reuse existing demo content without nesting dialogs. | src/components/expandable-card-demo-standard.tsx; ProjectDemo.tsx |
| About proof row | Card Hover Effect, optionally Bento Grid as layout only | A shared highlight moves across existing experience/degree/FE facts. Keep factual content visible. Compact existing strengths/career panels rather than repeat them in another section. | src/components/About.tsx |
| Experience | Existing Timeline | Improve milestone arrival, active rail and card entrances within the current timeline. Fold repeated Sentari information together when editing content. No second timeline or extra section. | src/components/Experience.tsx; src/components/aceternity/timeline.tsx |
| Contact | Stateful Button; Pixel Prompt Button if Pro is available | Add Copy email beside the existing mail link, with real clipboard completion and error handling. Pixel ripple is a particularly good visual match. Keep résumé/social links. | src/components/Contact.tsx |
| Navigation | Resizable Navbar | Adapt the existing header into a more compact state after the hero, retaining world colors, section labels, active-section state and résumé. Not an additional floating navigation layer. | src/components/NavBar.tsx |
| Existing case-study detail | Sticky Scroll Reveal, Compare, Code Block | Optional screenshot-linked story, real before/after pair or small code example within existing detail. Use only when there is source material that explains the engineering. | src/app/projects/tcg-shelf; ProjectDemo.tsx |

Suggested order: hero highlight and project glow (most immediately visible), About hover/fact layout, contact feedback, then project-detail tabs and compact navigation. Timeline refinement can reuse its existing installation. No need to install a component merely to duplicate behavior already supplied by ArcadeHover or the video dialog.

## All 19 Interactions

Catalog descriptions and design-fit judgments; paid source not independently verified.

| Interaction | Fit within current site | Decision |
| --- | --- | --- |
| Pixel Prompt Button | Contact Copy email or a résumé-related copy action; change prompt semantics to real copy feedback | Strong Pro option |
| Direction Aware Selection | Selected words/links in the hero or About, with a game-like selection frame | Strong Pro option; avoid live dimension labels in final design |
| Hover Image Links | A compact alternative presentation for the existing all-projects list | Optional replacement; desktop preview must have touch/focus equivalent |
| Image Particles | One optional QV mark or hidden easter egg inside the existing hero | Expressive optional experiment, not body text |
| Speed Counter | Existing project position count when selecting another cartridge | Small optional accent; no invented statistics |
| Matrix Trail | Confined background inside an existing technical project preview or CRT surface | Optional themed experiment; do not replace Mario scenery |
| Grid Zoom Image | Inspect a genuine project screenshot | Secondary; zoom can distort UI text, so preserve normal image viewing |
| Compare Slider | Real before/after screenshots inside a project detail | Conditional on a useful paired asset; simpler Compare is available |
| Preview Slider | Existing project selector could preview cartridges while scrubbing | Defer: map, list and previous/next already cover selection |
| Image Wave | A collectible/cartridge image in an existing card | Optional art experiment; less useful for readable software screenshots |
| Liquid Carousel | Existing screenshot gallery inside a detail | Low priority: liquid distortion conflicts with pixel art and adds WebGL |
| Burn Carousel | Themed game-project media transition | Low priority: hides useful screenshots during the transition |
| Infinite Card Grid | Replacement project discovery surface | Skip for now: duplicates map/list and makes nine projects harder to scan |
| Disintegrating Gallery | Replacement media strip | Skip for now: moving/fragmenting content is harder to inspect |
| Gravity Trail | Pointer image trail over hero | Skip: competes with existing character/world interactions |
| Fluid Notch | Review/question workflow | No existing matching function |
| Gooey Waitlist | Email subscription flow | No existing waitlist; do not invent one |
| Paper Plane Send | Contact form submission animation | Only if a real contact form/backend is later requested; mailto cannot prove delivery |
| Paper Plane Globe | Animated contact journey | Not recommended: adds a large composer/globe workflow without a current need |

## Sections and Blocks coverage

Use parts inside an existing section; do not paste complete marketing sections wholesale.

| Catalog family | Relevant use or reason to skip |
| --- | --- |
| Hero Sections | Two-column and playful hero layouts can inform existing introduction/CTA proportions; preserve the approved world and profile content. No new hero. |
| Feature Sections | Features With Square Edges and Feature With Inline Icons fit About's existing strengths. Features With Accordion And Image could organize existing project detail; no extra feature section. |
| Bento Grids | Optional structure for existing About facts only. Installed primitive is available; the rejected standalone grid stays removed. Avoid large demo skeletons. |
| Cards | Existing Expandable Cards are already installed. Content-card surfaces and shared hover treatments are useful; generic stacked/draggable cards obscure information. |
| Navbars | Resizable Navbar or a simple animated underline can improve the current header. Mega menus and duplicate docks exceed this site's needs. |
| CTA Sections | Borrow button/spacing details for existing hero and Contact; retain their actual actions. |
| Contact Sections | Contact Form Grid With Details is conditional on a real form request. Current email/social panel needs no new form or testimonials. |
| Stats Sections | Restyle verified About facts; avoid count-up animations implying newly measured impact. |
| Illustrations | Prefer actual project screenshots, diagrams and existing hardware assets over fictional chat/terminal/workspace skeletons. |
| Text Animations | One-shot highlight or brief decorative label reveal within an existing heading. No cycling job title or delayed essential copy. |
| Backgrounds | Confine any new texture/light to existing panels. Keep the world illustrations visible. |
| Shaders | Optional small CRT/easter-egg experiment only; no default full-page WebGL layer. |
| Logo Clouds | No employer/client logo wall; a restrained static stack row could replace current stack text if useful. No marquee needed. |
| Footers | Improve existing closing/contact treatment; do not add a second oversized closing section. |
| Blog Content | Table-of-contents and typography patterns may suit the existing TCG case study. |
| Blog Sections | No blog listing currently needed. |
| FAQs | Could replace existing engineering disclosures if information fits; no new FAQ section. |
| Sidebars | Useful for a long case-study TOC only, not homepage navigation. |
| Empty States | Demo error/fallback UI can borrow compact structure; don't replace a populated project list with decorative empty-state cards. |
| Testimonials / Team | No new sections or fabricated quotes/team identities. |
| Pricing / Login and Signup | No portfolio product requirement; skip. |

## Remaining component families, pages, templates and Labs

- Cards: Glowing Effect/Card Hover are strongest additions; 3D Card, Wobble and Comet mostly overlap current tilt. Focus Cards can blur information that should remain readable. Keep Expandable Cards.
- Scroll/parallax: retain Timeline. Sticky Scroll is useful only for screenshot-supported storytelling; avoid a new nested scrolling region. Hero/Macbook/Container Scroll transformations would substantially change the existing hero.
- Text: Hero Highlight/Pointer Highlight suit brief emphasis. Encrypted Text can animate a small decorative world label once; no scrambling of the name, contact address or résumé information. Flip/Typewriter/Text Generate can delay essential reading.
- Buttons: Magnetic and Stateful fit existing actions. Moving Border/Hover Border Gradient are alternatives, not effects to stack on every button.
- Navigation: Resizable Navbar and Tabs have clear placements. Notch, Floating Dock and Sidebar add competing navigation if mounted alongside the current header.
- Inputs/forms: no new input workflow needed. Keep actual form labels and error behavior if a form is separately requested.
- Overlays: retain existing Radix project dialogs and working video dialogs. Animated Modal alone is not an accessibility upgrade. Tooltips/link previews are supplemental only.
- Carousels: suitable only inside a real media gallery; keep all projects discoverable without auto-rotation.
- Layout: Bento can reorganize existing content. Layout Grid's expansion overlaps existing Expandable Cards.
- Data: Timeline useful/already present; Compare/Code Block conditional on real evidence. A globe or second world map would compete with ProjectWorldMap.
- Cursor/3D: Pointer Highlight offers a focused accent. Lens is optional for real screenshots. Following Pointer, 3D Globe/Marquee and cursor takeover are low priority.
- Loaders: existing video loading/retry should follow real media state. No theatrical multi-step loader for simple page navigation.
- Full Pages: all five listed SaaS/product/inference/meeting/AI-visibility pages target product marketing. Do not replace this portfolio with one.
- Templates: catalog-level review only. Portfolio variants can inform spacing/content hierarchy; studio/SaaS/store templates do not justify a rebuild. Licensed template source was not inspected.
- Labs (GTA VI Poster, SVG Path Morphing, Wispr Flow Text Animation, Interface Crafts Cards, Fey Cards): optional visual research, not assumed registry-ready production replacements. SVG morphing could eventually accent an existing icon; no deployment/readiness claim from a listing.

## Actual source integration concerns

- Tabs registry metadata lists Radix Tabs, but the fetched implementation uses plain buttons and absolutely positioned stacked panels. Add tab semantics, arrow-key navigation, inactive-panel focus exclusion and content-driven height; do not assume metadata supplies those behaviors. Scope layout IDs per instance.
- Resizable Navbar includes an 800px desktop minimum width and icon click handlers in its toggle source. Adapt breakpoints, use a real labeled mobile button, preserve aria-current and test anchor offsets. Do not import stock dimensions unchanged.
- Stateful Button awaits the callback between loading and success, but its full source has no error recovery around that await. Handle rejected clipboard writes, prevent overlapping actions, announce status and scope layout IDs. Do not show “sent” for opening mailto.
- Magnetic Button defaults are much stronger than this site's existing subtle tilt and reference --color-blue-500; the project uses Tailwind 3. Supply explicit palette values and low movement limits. Gate pointer motion on appropriate devices and reduced-motion preference.
- Card Hover source is mouse-driven; provide equivalent focus feedback and keep static facts readable. Do not wrap About facts in fake links just to reuse an anchor-based demo.
- Glowing Effect is disabled by default in fetched source; enable intentionally on selected panels and measure listener/render cost before using many instances.
- Pointer Highlight's fetched source has in-view animation and no explicit reduced-motion hook. Adapt behavior and ensure decorative pointer/outline stays out of accessible names.
- Existing project modal already uses Radix with focus return and reduced-motion handling. Preserve those adaptations during any tab/demo work.

## Implementation acceptance

Existing five homepage sections remain: hero, projects, about, experience, contact. No restored Toolkit/What I build section. Keep all nine projects, world-map selection, playable hero, existing external links and demo recovery. New effects must be visible but coherent: hero emphasis, project hover/expansion, timeline scroll, contact completion. Verify desktop, 390px, touch, keyboard and reduced motion; no hover-only essential content. A real registry component should be installed/adapted when selected, with provenance retained, not silently replaced by a lookalike.

## Sources

- https://ui.aceternity.com/components
- https://ui.aceternity.com/blocks
- https://ui.aceternity.com/interactions
- https://ui.aceternity.com/blocks/feature-sections
- https://ui.aceternity.com/blocks/contact-sections
- https://ui.aceternity.com/blocks/navbars
- https://ui.aceternity.com/components/hero-highlight
- https://ui.aceternity.com/components/glowing-effect
- https://ui.aceternity.com/components/resizable-navbar
- https://ui.aceternity.com/components/tabs
- https://ui.aceternity.com/components/stateful-button
- https://ui.aceternity.com/interactions/pixel-prompt-button
- https://ui.aceternity.com/interactions/direction-aware-selection
- Source inspection: https://ui.aceternity.com/registry/{name}.json for the seven free candidates named above.
