// Only the miniature cards in IslandScene use these derivatives.
// Run from the project root with the sharp version installed for Next.js.
import { readFile } from "node:fs/promises";
import sharp from "sharp";

const folder = "public/worlds/archipelago/cards";
let total = 0;
for (const card of ["OP01-001", "OP01-003", "OP01-016"]) {
  const png = await readFile(`${folder}/${card}.png`);
  const { size } = await sharp(png)
    .resize({ width: 80, withoutEnlargement: true })
    .webp({ lossless: true, effort: 6 })
    .toFile(`${folder}/${card}.map.webp`);
  console.log(card, png.length, "→", size);
  total += size;
}
if (total > 50_000) throw new Error(`Map cards exceed their 50 kB budget (${total} bytes)`);
