# Hero artwork

## Custom SVG refinement — 2026-11-17

The first page now uses five directly authored SVG illustrations alongside the
preserved WebP originals: `cloud.svg`, `landscape.svg`, `platform.svg`, `pipe.svg`
and `castle.svg`. No image generation service or purchased art was used for this
pass. Each file has a small shared palette, stepped shapes and warm highlights.
The platform's inset diamond matches the gatehouse crest. Broad ridgelines and
edge foliage keep the gameplay route clear of decorative clutter.

The React SVG viewports, CSS dimensions, landing surfaces, pipe link and player
physics are unchanged. The scenery remains decorative; these files do not
flatten the interactive level into a background. Retain the WebP originals for
comparison and rollback. This pass does not change the pending scramble reveal.

## Earlier raster artwork

Original generated pixel-art assets directed from the approved portfolio mockup, 2026-11-16. Transparent source images retained under C:/Users/Quintin/.codex/generated_images/01a1e786-c391-7970-b08f-7a4924afe3b6/.

| WebP | Source PNG | Purpose |
| --- | --- | --- |
| landscape.webp | exec-3df1b584-f2da-4a8c-bd5e-6858e3984ba5.png | Sparse layered hills and meadow |
| castle.webp | exec-d5e27357-f057-4bcc-b16b-01de2e7e7521.png | Stone gatehouse with diamond crest |
| cloud.webp | exec-21baabc7-8c35-4f28-a97e-b5f151ff6517.png | Warm cream/cool lavender cloud |
| platform.webp | exec-e210e8f4-804e-4112-9d6c-e7e805c3c853.png | Grass and ochre stone platform |
| pipe.webp | exec-95db967a-7db2-4d44-b350-4af1e49c4ff4.png | Emerald pipe |

Optimized with Sharp: transparent-edge trim, nearest-neighbor downsize, WebP quality 92. Total approximately 201 KB. No new gameplay geometry. Platform uses the existing 64x28 SVG viewport; castle 80x76; pipe retains its existing 92x96 CSS box. Decorative scenery is separate from collision objects. Do not replace gameplay with a flattened screenshot.
