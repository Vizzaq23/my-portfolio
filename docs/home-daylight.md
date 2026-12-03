# New York Home Screen clock and sky — 2026-12-01

## Current revision — clock polish

User requested a better-looking clock and removal of “Sun data.” Replaced the tiny two-line status badge with gold pixel edging, a pixel clock icon, larger Press Start 2P digits, and small NEW YORK / EST-or-EDT labels. Colors remain from Ercan's supplied sky sheets (night ink, pale daylight digits, late-gold frame); no new palette. Removed the sunset/phase text and attribution link from the clock. Removed the API request, cache and response parser entirely; the already independently checked NOAA seasonal calculation now drives the sky locally. Thus this revision supersedes the API/cache details below. Sunrise/sunset are approximate within the previously measured bounds; New York clock timezone behavior is unchanged.

Targeted ESLint and production build including TypeScript passed. Desktop1440×1050 and phone390×844 clock/rendering and View projects navigation checked; zero sunrise-sunset network requests and no Sun data text. Evidence: .playwright-mcp/sky/clock-polish-desktop.png and clock-polish-phone.png. Local only; no deployment. Existing reference interactions and palette review from the initial implementation retained for this focused correction.

## Initial implementation record

Local implementation only; not committed, pushed or deployed.

HomeDaylight wraps the existing Home Screen, preserving the profile, Mario level and project navigation. A small clock above the profile uses America/New_York (EST/EDT automatically), updates every 15 seconds and resynchronizes when the page becomes visible. The browser's clock supplies current time. No location permission or API key is needed.

Daily NYC sun data comes from [Sunrise-Sunset.org v2](https://sunrise-sunset.org/api), with a visible attribution link and a single-date localStorage cache. New York midnight invalidates the prior date; malformed responses, disabled storage and network failure do not block rendering. An eight-second timeout falls back to a seasonal estimate using [NOAA's solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF). Approximate sunset is marked ≈. An unsuccessful request is retried on remount or the next date, not repeatedly polled.

## Palette and design evidence

- [Ercan's Sky Gradient Palettes](https://x.com/ercankeskinx/status/2127653673090359747): direct X returned 403; FxTwitter exposed ten original pbs.twimg.com attachments, inspected locally. All ten four-color palettes are transcribed in src/lib/home-daylight.ts, retaining 180° and 0/33/67/100% stops. Intermediate times interpolate colors; printed example wall-clock times are replaced with NYC seasonal sunrise/sunset anchors. The sun's arc is illustrative, not a precise azimuth/elevation diagram.
- Consulted both saved Yahyavision and Japanese gradient sheets. The user's specific Ercan sheets take precedence. The clock uses the supplied night ink and pale daylight colors for readable contrast at every sky phase; existing profile-card colors remain intact. Stars fade in and clouds/scenery darken at night.
- Latest accessible local Project Reference Guide consulted. Its [SpectrumW example](https://spectrumwportfolio.carrd.co/#pixel) was opened and its pixel-art navigation activated: compact labels accompany artwork. That informs the small labeled clock and preservation of the pixel sun.
- Searched live creative/developer portfolios and inspected [Pilar Liotta](https://pilarliotta.com/#work), including Work navigation. Location/status metadata stays secondary to identity and work; the clock therefore sits above the existing card without adding another content section. Its search snippet mentioned a clock experiment, but no accessible clock demo was verified. The authenticated ChatGPT Library master was not revalidated; the saved local guide was used.

## Verification

- Targeted ESLint, TypeScript, production build and git diff --check passed.
- Independent live API comparison on Dec 1, Jun 21 and both 2026 DST-change dates: NOAA fallback error under 2.11 minutes for sunrise and 1.84 minutes for sunset.
- Sunrise/sunset boundary checks, 1,440 minute samples per date, invalid-response rejection, NY date conversion, spring-forward and fall-back clock checks passed.
- Browser: live API returned Dec 1 sunrise 07:00:44 EST and sunset 16:29:16 EST. Real evening clock, simulated golden hour and night inspected. Sun visible before sunset and hidden at night.
- Desktop 1440×1050 and phone 390×844: readable clock, no phone horizontal overflow; View projects reached /castle at both sizes. Reduced-motion emulation, attribution keyboard focus and its actual external destination checked.
- Cache reload while API was blocked made zero network requests. Cleared-cache network failure rendered estimated data. Simulated 23:59→00:00 refreshed the cache to Dec 2. Testing deliberately produced one aborted-request console error; no application exception observed.
- Evidence: .playwright-mcp/sky/{night,sunset}-{desktop,phone}.png. Sunset images use reduced motion (the existing card effects are consequently suppressed); phone sunset image is full-page at 390px width. Live preview restored to current time after simulation.

Limitations: desktop Chromium with phone viewport emulation, not physical phones or other browsers. Twilight color timings are artistic anchors around actual sunrise/sunset. API fallback is approximate. Hosted CI/deployment and user visual acceptance remain unverified.
