# Portfolio typography — 2026-12-02

User requested a more unique font across the portfolio while preserving the large name. Replaced IBM Plex Sans and Chakra Petch loading with one locally hosted Oxanium variable font (200–800). Body and heading tokens share it; Press Start 2P still renders Quintin Vizza and existing in-world pixel labels. No palette changes: existing Ercan sky/Dawn Light surfaces remain.

Font and OFL license: https://github.com/google/fonts/tree/main/ofl/oxanium. Designer: https://sev.dev/fonts/oxanium/. Files saved in src/fonts/Oxanium-Variable.ttf and Oxanium-OFL.txt; no runtime Google Fonts request.

Reference: https://spectrumwportfolio.carrd.co/ inspected in browser; computed prose uses Geo, a geometric face distinct from ordinary system sans. Its pixel-art link was not found in the initial page state, so no gallery interaction was verified this pass. Used that geometric lettering direction rather than copying layout. Existing saved Japanese/Yahyavision palette review remains applicable; this is typography only.

Verified production build/TypeScript and layout ESLint. Home, player stats, contact and castle checked at1135x1141 and390x844 without horizontal document overflow. Computed home h1 remains pixelFont while prose and standard headings use the new bodyFont. Phone About/Contact navigation and mailto destination checked; home screenshot recaptured after scramble animation settles. Screenshots .playwright-mcp/oxanium-home-desktop.png, oxanium-home-phone.png, oxanium-player-stats-phone.png and oxanium-contact-phone.png. Existing in-world labels retained. Not exhaustive320px/200% zoom or physical-device verification. Local only; not deployed.

## Bricolage preview — 2026-12-02
User rejected Oxanium. Replaced its active font with locally hosted Bricolage Grotesque variable200–800 (Google Fonts OFL retained beside font). Original pixel name preserved. Home checked1135x1141 and390x844 after fonts load; no horizontal document overflow. Screenshots .playwright-mcp/bricolage-1135.png and bricolage-390.png. Preview only; no production deployment or full-site recheck for this substitution.
