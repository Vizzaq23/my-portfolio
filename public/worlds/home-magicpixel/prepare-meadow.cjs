// Split the delivered backdrop into overlapping depth planes, retaining the
// complete original behind the meadow so small parallax shifts cannot open gaps.
const sharp = require("sharp");
const path = require("node:path");
(async () => {
  const { data, info } = await sharp(path.join(__dirname, "meadow-source.png"))
    .trim({ threshold: 0 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const settings = { raw: { width: info.width, height: info.height, channels: 4 } };
  await sharp(data, settings).png({ palette: true, compressionLevel: 9 })
    .toFile(path.join(__dirname, "meadow-distance.png"));
  const near = Buffer.from(data);
  for (let i = 0; i < near.length; i += 4) {
    // Only the lavender mountain palette belongs to the distance plane.
    if (near[i + 2] > near[i] && near[i + 2] > near[i + 1]) near[i + 3] = 0;
  }
  await sharp(near, settings).png({ palette: true, compressionLevel: 9 })
    .toFile(path.join(__dirname, "meadow-near.png"));
  console.log({ width: info.width, height: info.height });
})();
