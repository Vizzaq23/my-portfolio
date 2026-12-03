// Extract the existing authored poses as references; never change gameplay geometry.
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const source = fs.readFileSync('src/components/HeroIdleSprite.tsx', 'utf8');
function value(name, end) {
  const start = source.indexOf('const ' + name);
  const block = source.slice(start, source.indexOf(end, start));
  return Function('return (' + block.slice(block.indexOf('=') + 1).trim().replace(/;$/, '') + ')')();
}
const palette = value('palette', 'type PixelRow');
const body = value('upperBody', 'const strides');
const legs = value('strides', 'const armPaths');
const arms = value('armPaths', 'function pixels');
function rows(list, top = 0) {
  return list.map(([left, row], y) => Array.from(row, (c, x) => palette[c] ? `<rect x="${left+x}" y="${top+y}" width="1" height="1" fill="${palette[c]}"/>` : '').join('')).join('');
}
(async () => {
  for (const pose of [0, 1, 2, 4]) {
    const arm = arms[pose];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="128" viewBox="0 0 24 32" shape-rendering="crispEdges">${rows(legs[pose],22)}${rows(body)}<path d="${arm.edge}" fill="${palette.O}"/><path d="${arm.sleeve}" fill="${palette.C}"/><path d="${arm.hand}" fill="${palette.S}"/></svg>`;
    await sharp(Buffer.from(svg)).png().toFile(path.join(__dirname,`runner-reference-${pose}.png`));
  }
})();
