import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const root = fileURLToPath(new URL("../public/worlds/", import.meta.url));
const dir = path.join(root, "archipelago");
const chart = JSON.parse(await readFile(path.join(dir, "chart.json"), "utf8"));
const width = 840, height = 560;
const solid = new Uint8Array(width * height);
const outlines = {};

// Clip each hit target to its sprite. Collapse the upper part of its silhouette
// onto the seafloor before measuring the tide line, so roofs never produce foam.
for (const { id, box: [left, top, w, h] } of chart) {
  const rgba = await sharp(path.join(dir, id + ".png")).resize(w, h, { fit: "fill", kernel: "nearest" }).ensureAlpha().raw().toBuffer();
  const opaque = (x, y) => rgba[(y * w + x) * 4 + 3] > 96;
  const upper = [], lower = [];
  for (let x = 0; x < w; x++) {
    let first = h, last = -1;
    for (let y = 0; y < h; y++) if (opaque(x,y)) { first = Math.min(first, y); last = y; }
    if (last < 0) continue;
    if (x % 3 === 0) {
      upper.push([x, first]); lower.push([x, last + 1]);
    }
    const beach = Math.max(first, Math.min(last, Math.round(h * .60 + (first - h * .32) * .26)));
    for (let y = beach; y <= last; y++) solid[(top + y) * width + left + x] = 255;
  }
  outlines[id] = [...upper, ...lower.reverse()].map(([x, y]) => (100*x/w).toFixed(1)+"% "+(100*y/h).toFixed(1)+"%").join(",");
}
await writeFile(path.join(dir, "hit-shapes.json"), JSON.stringify(outlines) + "\n");
const distance = Float32Array.from(solid, v => v ? 0 : 999);
for (const direction of [1, -1]) {
  for (let row = 0; row < height; row++) for (let col = 0; col < width; col++) {
    const x = direction === 1 ? col : width - 1 - col, y = direction === 1 ? row : height - 1 - row;
    const i = y * width + x;
    if (col) distance[i] = Math.min(distance[i], distance[i-direction]+1);
    if (row) {
      const across = i-width*direction;
      distance[i] = Math.min(distance[i], distance[across]+1);
      if (col) distance[i] = Math.min(distance[i], distance[across-direction]+1.414);
      if (col+1 < width) distance[i] = Math.min(distance[i], distance[across+direction]+1.414);
    }
  }
}

// Reuse open water from the existing painting. Four overlapping patches are
// cross-faded to loop continuously without a tile seam or a mirrored horizon.
const tileW=480, tileH=270;
const water=await sharp(path.join(root,"castle-ocean-map.webp")).extract({left:520,top:125,width:tileW,height:tileH}).removeAlpha().raw().toBuffer();
const scale=2, outW=width*scale, outH=height*scale;
const pixels=Buffer.alloc(outW*outH*3);
const sample=(x,y,c)=>water[(y*tileW+x)*3+c];
for(let y=0;y<outH;y++) for(let x=0;x<outW;x++) {
  const tx=x%tileW, ty=y%tileH, ox=(tx+tileW/2)%tileW, oy=(ty+tileH/2)%tileH;
  const wx=(1-Math.cos(2*Math.PI*tx/tileW))/2, wy=(1-Math.cos(2*Math.PI*ty/tileH))/2;
  const i=Math.floor(y/scale)*width+Math.floor(x/scale), d=distance[i];
  const shelf=Math.exp(-d/15), lace=Math.sin(x*.081+Math.sin(y*.095)*3)+Math.cos(y*.152-x*.032);
  const wave=d+.7*lace;
  const foam = wave>1 && wave<2.4 ? .54 : wave>4.4 && wave<5.4 && lace>.65 ? .29 : 0;
  for(let c=0;c<3;c++){
    const a=sample(tx,ty,c)*wx+sample(ox,ty,c)*(1-wx);
    const b=sample(tx,oy,c)*wx+sample(ox,oy,c)*(1-wx);
    const value=(a*wy+b*(1-wy))*(.88+.1*y/outH)+[0,28,14][c]*shelf;
    pixels[(y*outW+x)*3+c]=Math.round(value*(1-foam)+[169,226,217][c]*foam);
  }
}
await sharp(pixels,{raw:{width:outW,height:outH,channels:3}}).webp({quality:87}).toFile(path.join(dir,"sea.webp"));
const wet=Buffer.from(solid.map(value => 255-value));
await sharp(wet,{raw:{width,height,channels:1}}).resize(210,140,{kernel:"nearest"}).png().toFile(path.join(dir,"water-mask.png"));
