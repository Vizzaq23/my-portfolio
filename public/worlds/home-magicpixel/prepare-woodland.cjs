// Preserve the delivered original; remove only connected background patches
// between trunks, then trim empty padding. No resampling of the pixel artwork.
const sharp = require("sharp");
const path = require("node:path");

(async () => {
  const { data, info } = await sharp(path.join(__dirname, "woodland-grove-source.png"))
    .ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let cleared = 0;
  for (const [sx, sy] of [[110, 320], [165, 320], [400, 355], [440, 350]]) {
    const queue = [[sx, sy]];
    while (queue.length) {
      const [x, y] = queue.pop();
      if (x < 0 || y < 0 || x >= info.width || y >= info.height) continue;
      const p = (y * info.width + x) * 4;
      if (!data[p + 3] || data[p] !== 255 || data[p + 1] !== 251 || data[p + 2] !== 245) continue;
      data[p + 3] = 0;
      cleared++;
      queue.push([x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]);
    }
  }
  // Disconnected flecks around the grove read as broken edges at display size.
  const seen = new Uint8Array(info.width * info.height);
  let flecks = 0;
  for (let p = 0; p < seen.length; p++) {
    if (seen[p] || !data[p * 4 + 3]) continue;
    const pending = [p], component = [];
    seen[p] = 1;
    while (pending.length) {
      const k = pending.pop();
      component.push(k);
      const x = k % info.width, y = Math.floor(k / info.width);
      const neighbors = [x ? k - 1 : -1, x < info.width - 1 ? k + 1 : -1,
        y ? k - info.width : -1, y < info.height - 1 ? k + info.width : -1];
      for (const n of neighbors) if (n >= 0 && !seen[n] && data[n * 4 + 3]) {
        seen[n] = 1; pending.push(n);
      }
    }
    if (component.length < 100) for (const k of component) { data[k * 4 + 3] = 0; flecks++; }
  }
  // Replace stray near-black ink with the nearest painted pixel on the same sprite.
  const painted = [];
  const ink = new Set();
  for (let k = 0; k < seen.length; k++) {
    const offset = 4 * k;
    if (!data[offset + 3]) continue;
    if (Math.max(data[offset], data[offset + 1], data[offset + 2]) < 24) ink.add(k);
    else painted.push(k);
  }
  for (let head = 0; head < painted.length && ink.size; head++) {
    const k = painted[head], x = k % info.width;
    for (const n of [x ? k - 1 : -1, x + 1 < info.width ? k + 1 : -1, k - info.width, k + info.width]) {
      if (!ink.delete(n)) continue;
      data.copy(data, n * 4, k * 4, k * 4 + 3);
      painted.push(n);
    }
  }
  for (const k of ink) data[k * 4 + 3] = 0;
  // The source cuts through both outer crowns. Extend their existing colors
  // into rounded lobes on the same three-pixel grid as the generated art.
  const pad = 36;
  const width = info.width + pad * 2;
  const pixels = Buffer.alloc(width * info.height * 4);
  for (let y = 0; y < info.height; y++) {
    const start = y * info.width * 4;
    data.copy(pixels, (y * width + pad) * 4, start, start + info.width * 4);
  }
  for (const left of [true, false]) {
    const edge = left ? 0 : info.width - 1;
    const rows = [];
    for (let y = 0; y < info.height; y++) {
      if (data[(y * info.width + edge) * 4 + 3]) rows.push(y);
    }
    const top = rows[0], bottom = rows[rows.length - 1];
    for (let d = 0; d < pad; d += 3) {
      const scale = Math.sqrt(1 - ((d + 1.5) / pad) ** 2);
      const inset = 3 * Math.round((bottom - top) * (1 - scale) / 6);
      const height = bottom - top + 1 - 2 * inset;
      for (let y = 0; y < height; y++) {
        const sampleY = top + Math.min(bottom - top, 3 * Math.floor(y * (bottom - top + 1) / height / 3));
        const from = (sampleY * info.width + edge + (left ? d : -d)) * 4;
        const x = left ? pad - d - 3 : pad + info.width + d;
        for (let i = 0; i < 3; i++) data.copy(pixels, ((top + inset + y) * width + x + i) * 4, from, from + 4);
      }
    }
  }
  const result = await sharp(pixels, { raw: { width, height: info.height, channels: 4 } })
    .trim({ threshold: 0 }).png({ palette: true, compressionLevel: 9 })
    .toFile(path.join(__dirname, "woodland-grove.png"));
  console.log({ cleared, flecks, width: result.width, height: result.height, bytes: result.size });
})();
