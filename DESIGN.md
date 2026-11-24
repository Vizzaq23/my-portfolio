# Portfolio design guide

November 23, 2026 · The live homepage is the design baseline. Review one local change at a time using actual page screenshots. The three broader directions below were declined because they changed too much of the page. [Current border-only preview](docs/design-study/border-only.png). Archived exploration: [Compare the three mockups](docs/design-study/mockups.html) or [view the board as an image](docs/design-study/directions.jpg).

## What the visitor should understand

Quintin Vizza builds software and playable systems. On Home, one clear route leads to projects. Playing the level is optional. In the Castle, selecting a level reveals its project card in place. Player Stats holds the longer biography and career timeline. Preserve the pipe, coins, castle, platform collisions, direct links and keyboard paths when applying a chosen direction.

## Ten references

Observations below describe actual desktop captures at 1280 × 800. Typeface descriptions are visual observations. The last column describes a proposed adaptation.

| Site and capture | Layout and spacing | Type and color | What earns its place here |
| --- | --- | --- | --- |
| [Lily Oglesby](https://lilyoglesby.com/) · [capture](docs/design-study/references/lily.jpg) | A small centered dialogue gives the surrounding pixel room substantial space. Two equal choices sit beneath one prompt. | Dark pixel lettering on cream, framed by a muted ochre environment. | A short prompt can establish the next action while the environment establishes the identity. Basis for A. |
| [Reff Pixels](https://reffpixels.com/) · [capture](docs/design-study/references/reff.jpg) | The illustration spans the viewport. Character, wordmark and controls align down the center; the action area is compact. | Heavy white display lettering stands out against detailed green-brown scenery. A dark lower area carries smaller copy. | Group type within one readable area of the illustration. Basis for B. |
| [Noel Berry](https://noelberry.ca/) · [capture](docs/design-study/references/noel.jpg) | A narrow editorial column, one divider and a tightly spaced game-image grid leave generous outer margins. | Green identity and dark, straightforward text on warm paper; the thumbnails provide most of the color. | Real projects can introduce the developer with very little framing. Basis for C. |
| [George Zhang](https://georgezhang.ca/) · [capture](docs/design-study/references/george.jpg) | A small introduction occupies the center of a broad empty field. The entry action is immediately below it. | Oversized name relative to its tiny tracked caption; dark ink, cream and a restrained green action. | Compress the instruction and give the entry point breathing room. Increase action contrast for our version. |
| [Dawn](https://d2dawn.dev/) · [capture](docs/design-study/references/dawn.jpg) | One centered mark and widely separated peripheral controls. Very little occupies the active background. | Bright silhouette and sparse tracked lettering against a dark animated field. | Confine visual movement to one plane. Keep the text still once the startup jam resolves. |
| [Kavindu Udara](https://kavindu-udara.github.io/pixel-portfolio/) · [capture](docs/design-study/references/crt.jpg) | Slim navigation above a centered title and small action. Color blocks occupy the empty field around them. | Amber pixel headline and white support text on black, with saturated sprite accents. | A single accent can identify the main action even in a colorful scene. |
| [Lucas Dima](https://lucasdima.com/en/portfolio/) · [capture](docs/design-study/references/lucas.jpg) | A document-width column starts with a contents control; the first project, metadata and screenshot follow in reading order. | Bold dark headings, quieter metadata and a neutral white surface give small product images contrast. | Use this hierarchy inside a case study after the playful map introduction. |
| [Ville Seppänen](https://www.villeseppanen.com/) · [capture](docs/design-study/references/ville.jpg) | A large left-aligned headline anchors the page. Small game objects occupy the opposite side. Actions sit together below the introduction. | Heavy white sans lettering and green highlights against a near-black background. | Give the primary heading more visual weight than supporting facts. |
| [Andrew Dillon](https://ajdillon.github.io/) · [capture](docs/design-study/references/andrew.jpg) | One large project panel presents an image, role and controls together. Outer black margins isolate the selection. | Terminal-green and black with simple sans labels. The screenshot has its own local palette. | Keep role and evidence beside the selected project. Our Castle already supports this on one click. |
| [SpectrumW](https://spectrumwportfolio.carrd.co/) · [capture](docs/design-study/references/spectrum.jpg) | A narrow center panel starts with character artwork; illustrated destinations sit below in a row with room between them. | Slanted display lettering, dark gray framing and colorful characters. | Use recognizable silhouettes for destinations, with plain-language accessible names. |

## Three directions for selection

- **A · Overworld dialogue.** A compact cream sign offset to the left, with the castle visible beyond it. Best fit for preserving the current Mario world. Keep name, role and one proof point; move the longer stack and education into Player Stats.
- **B · Illustrated title screen.** The level art becomes the full stage. Anchor the name and gold castle action on the shadowed side. It gives the artwork the most space and requires careful responsive cropping.
- **C · Developer’s field guide.** An ink-on-paper introduction paired with two real builds. It makes the engineering work visible immediately; the map remains the route into the complete collection.

## First-impression critique

An independent fresh chat reviewed the current title-card screenshot against Lily, Reff and Ville. I selected these comparators for the dialogue treatment, art direction and headline hierarchy. Its **6.5/10** applies to that screenshot alone. In ranked order, the least distinctive cues were the two-column résumé structure, washed-out scenery, competing entry actions and inconsistent border/shadow treatments. These are visual judgments, not claims about how the site was produced.

Three changes the reviewer would prioritize to aim for 9/10:

1. Reduce the title panel footprint so the player, route and castle establish the setting.
2. Retain name, role and one concrete result on Home. Put the detailed credentials in Player Stats.
3. Give the castle one unmistakable project action, make the résumé secondary and group movement instructions with gameplay.

## Rules shared across the portfolio

- **Type.** Use the existing pixel display face for identity or level labels and IBM Plex Sans for prose. Keep the accessible name as real text. Exclude Inter, decorative italic words in headlines, and long paragraphs set in pixel type.
- **Surfaces.** Favor warm paper, dark ink, sky blue and coin gold. Reserve gold for an action, selection or collectible. Exclude purple gradients, glowing buttons and rows of four stat cards. Allow the landscape to supply visual variety.
- **Spacing.** Start from 8px increments, with 16px between related groups and 24–32px between different jobs. Keep text near 45–65 characters per line. On narrow screens, stack secondary details and maintain at least 44px touch targets.
- **Motion.** Preserve the horizontal title-card opening and the full-opacity signal jam. One card reveal per map selection. Reduced motion shows the settled state; all actions work during or after the intro. Use shadcn/ui primitives for the selected build’s interface controls and Magic UI for small animated details. Custom scenery, game physics and map geometry stay purpose-built.
- **Home and Castle.** Keep one obvious route into projects. Put demos, role, technologies and source links inside the selected TCG card. Preserve focus return and Escape dismissal.
- **Player Stats, Contact and case studies.** Use concise headings, readable body text and one main action per view. Show experience once, keep contact destinations explicit, and let project evidence precede long technical detail. Apply the same interaction and type rules to Studio and Atlas while preserving their navigation models.

## Checks and next decision

The three mockups are static compositions. They use existing local assets and do not replace any production layout. The restored startup opens over 420ms; verified that reduced motion removes that animation. Existing text signal-jam behavior remains separate from the frame opening.

At 375px, all 17 current page routes returned HTTP 200 and fit without horizontal document overflow: Home, Castle, Contact, Player Stats, Atlas, Atlas Play, the TCG case study, Studio and its nine project pages. The comparison page also fit. This was a baseline geometry check. After selection, inspect actual spacing, focus, hover, pressed and touch behavior in the chosen design before calling the implementation polished.

## Revision plan after direction selection

| Priority | Critique | Planned change | Acceptance check |
| --- | --- | --- | --- |
| 1 | The résumé panel dominates the world | For A, cap the dialogue at roughly 42% of the desktop scene. For B, place the title directly on the dark hillside. For C, pair the introduction with two verified project images and reserve a full-width ground strip. | At 1280px the player, route and castle read together. At 375px the title clears the playable route and controls. |
| 2 | The opening repeats the résumé | Keep Quintin’s name, role and one accurate Sentari proof point. Move education, stack and supporting detail to Player Stats. In C, use the real TCG Shelf screenshot and actual pinball photo. | The first screen answers who, what and why in one glance. Every removed detail remains reachable through the player profile. |
| 3 | Multiple actions compete | Use “Enter castle” as the primary project action with a meaningful accessible name. Keep résumé quiet. Group Play and its movement hints by the level. | A first-time visitor can find a project in one action; keyboard, touch, pipe, castle and map-to-TCG interactions still work. |
| 4 | Borders and motion feel inconsistent | Use a single frame treatment from the chosen concept, one ink color, one shadow depth, and gold for the selected action. Preserve the opening and the full-opacity signal jam; in B, apply the opening to the title area. | Compare screenshots at 375px and desktop, test focus/hover/press and reduced motion, then repeat the independent first-impression review. |

[Generated visual comparison](docs/design-study/mockups.html). These are desktop concepts. Artwork, project plates and text rendered inside the images are illustrative. Implementation should use the existing playable sprites, factual copy, real project assets, and accessible HTML text.

## Interior page audit and next passes · November 23, 2026

Use the restored centered Home card and castle finish as the current baseline. The earlier A/B/C directions are historical. This pass covers the four destinations reached through the playable home and project map. Studio and Atlas are separately routed design studies.

### What the current pages do

Desktop captures at 1280 × 800 show four distinct compositions. Castle is a full-bleed illustrated island map. TCG Shelf uses a dark article with white panels and the product below the opening screen. Player Stats places a pale dossier over the sky. Contact places one dark panel inside an underground chamber. Keep those different environments. Carry the same typography, action hierarchy and focus treatment between them.

| Page | Evidence from this pass | First change to preview |
| --- | --- | --- |
| Castle and TCG reveal | At 375px all nine markers measure 44 × 44px. Tapping level nine opens its dialog and Escape returns focus to that marker. The existing Radix dialog receives the clicked marker’s coordinates. | Preview one open card, starting with TCG Shelf. Give the actual project image the largest area, follow with the project name and one sentence, then a primary demo/project action. Keep the original marker-to-card flip. Move the longer engineering story into its detail page. |
| TCG Shelf case study | At 1440px the demo heading starts 742px down. At 375px it starts 1,137px down, after the collector backstory and three links. The existing Back to projects link successfully resolves to Castle. | Place the real demo poster after the title and one-line product description. Follow with contribution, architecture and three engineering decisions. Use one warm reading surface with ink headings; keep the existing product screenshots in their original colors. |
| Player Stats and Experience | Player Stats opens with a pixel heading, two bio columns and three proof tiles. The experience heading begins roughly 2,227px down on desktop and 3,299px on mobile. Experience already includes an Aceternity timeline and a Sentari story. | Lead with a short first-person introduction and an **Experience** jump link. Fold the internship story into its timeline entry and keep the role, contribution and result together. Let the other entries stay short. Keep the sky and airship as landmarks for the two parts. |
| Contact | The email address has a mail link. Copy email and View résumé both use the primary-button style, while GitHub and LinkedIn appear as outlined buttons. Copy already has success and error feedback. | Frame the existing email address and Copy action as one group. Give email the gold accent, leave résumé and profiles on a quieter line, and keep the cave art at the edges. Test with clipboard access both granted and denied. |

### Saved references and React choices

- **Castle.** Reff Pixels gives its illustration the screen and groups the controls. Use that approach for the map. React Bits Tilted Card offers cursor tilt and glare. If the flat card needs more depth after the layout pass, prototype a very slight tilt on the revealed artwork only. The existing dialog already handles selection, flip and focus return. Touch and reduced-motion users should get the complete card immediately. [Reff Pixels](https://reffpixels.com/) · [Saved capture](docs/design-study/references/reff.jpg) · [React Bits Tilted Card](https://reactbits.dev/components/tilted-card)
- **Case study.** Lucas Dima pairs a named project with its media, platform and role. Borrow that sequence for the case study opening. Reuse the local ProjectDemo component. The existing Magic UI video dialog is a candidate only if a full-size walkthrough adds something the current player cannot show. [Lucas Dima](https://lucasdima.com/en/portfolio/) · [Saved capture](docs/design-study/references/lucas.jpg) · [Magic UI Hero Video Dialog](https://magicui.design/docs/components/hero-video-dialog)
- **Player Stats.** Noel Berry’s narrow column gives each credit room without a large frame. Borrow its spacing for the timeline entries. Reuse the installed Timeline in Experience.tsx. Let career dates remain visible with reduced motion. [Noel Berry](https://noelberry.ca/) · [Saved capture](docs/design-study/references/noel.jpg) · [Aceternity Timeline](https://ui.aceternity.com/components/timeline)
- **Contact.** Lily Oglesby’s compact dialogue leaves the pixel room visible. Borrow that proportion for the email panel. Reuse the local StatefulButton and existing copy feedback. [Lily Oglesby](https://lilyoglesby.com/) · [Saved capture](docs/design-study/references/lily.jpg)

### Shared type and layout

The root layout already loads three local families. Browser inspection found the Castle and Contact section headings using Chakra Petch, the case-study title using IBM Plex Sans and Player Stats using Press Start 2P. Apply the following roles to interior pages.

| Role | Treatment |
| --- | --- |
| World or level identity | Press Start 2P for short labels such as World 02 and level numbers. Use the existing Home name treatment as its own exception. |
| Page, project and section titles | Chakra Petch 700. Start around 32–44px on desktop, 26–32px on phones, with smaller section headings. Check long project names at 375px. |
| Descriptions, dates, links and controls | IBM Plex Sans. Start prose at 16–18px, keep paragraphs within roughly 60 characters per line, and use weight and spacing for hierarchy. |

Use warm paper against dark ink for reading surfaces; let ocean, sky and cave keep their own colors. Reserve gold for the principal action or active selection. Align title, media and supporting text on the same left edge inside the selected card and case study. Preserve visible keyboard focus, 44px touch targets and a settled reduced-motion state.

### Delivery order and checks

1. Preview **one Castle marker → one open TCG card** using the real TCG Shelf image at 375px and desktop. Review resting map and open card side by side. Confirm all nine projects are reachable, closing returns to the clicked marker, and the card fits without hiding the close action.
2. Carry the selected card’s image and typography into **TCG Shelf**. The first phone screen should show identifiable product imagery. Test demo playback and the return trip to the map.
3. Preview the **Player Stats → Experience** path. A visitor should reach the internship and education records in one action from the intro. Check anchor positioning beneath the fixed navigation.
4. Preview **Contact** with the email readable at 375px. Test keyboard order, email launch and both clipboard outcomes.
5. Give **Studio and Atlas** a separate consistency pass. Studio includes an index and project-detail template; Atlas includes its island preview and play route. Check return paths and shared control typography while preserving their distinct presentation. This audit inspected their entry-point source; their rendered interactions remain for that pass.

All four core routes fit the document width at 375px and 1440px during this audit. That check covers horizontal layout only. The card reveal and case-study return were exercised separately; the remaining checks above belong to their implementation passes.

### Castle art continuity and rollout

The title screen supplies the art references: the two-tower cream castle, square-cut green pipe, broad meadow trees with lavender shadows, dark ink, warm paper and coin gold. Castle now uses a 3:2 pixel-art map painted against the original route with those references. The static and waving views use the same WebP. The card back carries the actual home castle sprite. The map is the MagicPixel custom variant of the original route reference, library asset f3785714-959b-4f5a-b99a-c0b2d66ef910. The 256 × 171 artboard uses nearest-neighbor scaling to fit the shared 3:2 stage. Reduced motion shows the settled card.

Carry these materials forward one destination at a time. Preview the TCG Shelf case study with the same paper frame around the actual demo poster. On Player Stats, reuse the title-screen woodland sprite near the profile and keep dates readable against quiet paper. On Contact, carry the home pipe silhouette into the cave entrance, with a warm rim light against the existing blue cave. Preserve each environment’s composition. Compare the entrance and destination at phone and desktop widths before moving on.
