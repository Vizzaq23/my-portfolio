# Harbor navigation review — 2026-12-01

Local preview: http://localhost:3041/castle#about

## Reference decisions
- Firsthand browser inspection of https://www.tiktok.com/@paulcodes4/video/7709769536873975060 (Glassy Navbar V10): translucent horizontal bar, soft active surface and distinct end CTA. Applied as ocean-tinted backdrop blur, a moving selection surface and warm résumé button. Coin adds the existing pixel identity.
- https://franzdomingo.dev/en/projects/minimalist-liquid-glass-portfolio documents its fragment navigation and glass surfaces. Opened its live https://franzdomingov1.vercel.app/ and clicked Contact Me; hash changed to #connect. Content reveal was still blank in immediate screenshot, so no claim about its completed contact animation. Borrowed direct section anchors and concise profile/contact hierarchy, not delayed content reveals.
- Saved Yahyavision Deep Ocean sheet09/20 (attachment12): #e0f7ff / #7fd4f5 / #2a8fd8 / #1446a0 / #0a1a4a, printed stops0/25/50/75/100. Dark stops ground the glass so text stays readable over busy scenery; existing warm gold retained for coin and actions. Japanese Violet Daybreak collection consulted; not mixed into this blue scene.

## Changes
NavBar now uses a simple responsive link grid with a shared sliding glass selection and coin hop/turn. Castle links jump directly, update URL and transfer focus to target. Scroll tracking includes final-page Contact edge case. Mobile menu closes on selection/Escape, returning toggle focus on Escape. Removed global reading progress stripe. About, Experience and Contact have distinct vertical destinations, ocean panels, existing pixel art, short timeline and real email/contact link. Map heading clears fixed navigation.

## Verification
Targeted ESLint, TypeScript and final production build passed. Browser checked desktop1440x1050 and phone390x844, About/Experience/Contact anchors, active coin selection, phone menu collapse and Escape focus, no phone horizontal overflow. Contact details reached existing /contact route. Map heading193px below page top versus header bottom89px. No current console errors observed. Screenshots: .playwright-mcp/island-scenes/glass-nav-desktop-1440x1050.jpg and glass-nav-phone-390x844.jpg (phone captured before final background color-only adjustment).
Reduced-motion guards reviewed in CSS; OS/browser reduced-motion emulation not exercised. Mail app not launched; no message sent. No hosted deployment, CI run or user visual acceptance claimed.

## User correction and motion replacement — 2026-12-01
Removed all below-map cards and their CSS module. Navbar routes to existing /player-stats#about, /player-stats#experience and /contact, with old Castle hash redirects. Removed added wooden docks, abutments, water piling mask and traffic dock envelopes; landing rings and entry points retained.
Inspected and clicked the runnable official Motion shared-layout example: https://motion.dev/examples/react-shared-layout-animation (source included), https://examples.motion.dev/react/shared-layout-animation. Also reviewed https://ui.aceternity.com/components/resizable-navbar as a glass navbar reference; did not install its full component. Adapted Motion's layoutId indicator pattern with existing installed motion/react: fixed layoutRoot, shared glass-selection, spring420/38/.8, useReducedMotion zero-duration fallback. Removed left-position CSS transitions, keyed coin flip and toolbar entrance bounce. Existing ocean glass palette remains.
Browser checked desktop direct Experience/About selection, phone390x844 menu/About/Contact routing, and map absence of dock/abutment/card nodes (0 matches). Build including TypeScript and targeted ESLint passed. No quantitative frame-time benchmark or reduced-motion emulation performed; subjective smoothness awaits user review. Local only.
