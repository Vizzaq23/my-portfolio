/** Linear shallow-water surface on square cells, integrated at a fixed timestep. */
export function createCastleWater(wet: Uint8Array, width: number, height: number) {
  const level = new Float32Array(wet.length);
  const velocity = new Float32Array(wet.length);
  const pixels = new Uint8Array(wet.length * 4);
  const neighbors = new Int32Array(wet.length * 4);
  // Distance in simulation cells to the nearest island, stored in the blue channel.
  const distance = Uint8Array.from(wet, value => value ? 16 : 0);
  for (let i = 0; i < wet.length; i++) {
    if (i % width) distance[i] = Math.min(distance[i], distance[i - 1] + 1);
    if (i >= width) distance[i] = Math.min(distance[i], distance[i - width] + 1);
  }
  for (let i = wet.length - 1; i >= 0; i--) {
    if (i % width < width - 1) distance[i] = Math.min(distance[i], distance[i + 1] + 1);
    if (i + width < wet.length) distance[i] = Math.min(distance[i], distance[i + width] + 1);
    pixels[i * 4 + 2] = distance[i] * 15;
  }
  // Mirror the center height across solid faces: zero normal flux at a cliff.
  for (let i = 0; i < wet.length; i++) {
    const x = i % width;
    const indices = [x ? i - 1 : i, x < width - 1 ? i + 1 : i, i - width, i + width];
    indices.forEach((j, k) => { neighbors[i * 4 + k] = wet[j] ? j : i; });
    pixels[i * 4 + 3] = wet[i];
  }
  function disturb(u: number, v: number, force: number) {
    const cx = Math.floor(u * width), cy = Math.floor(v * height);
    if (cx < 0 || cy < 0 || cx >= width || cy >= height || !wet[cy * width + cx]) return;
    for (let y = Math.max(0, cy - 3); y <= Math.min(height - 1, cy + 3); y++) {
      for (let x = Math.max(0, cx - 3); x <= Math.min(width - 1, cx + 3); x++) {
        const i = y * width + x;
        if (wet[i]) velocity[i] += force * Math.exp(-((x-cx)**2 + (y-cy)**2) / 2.5);
      }
    }
  }
  let elapsed = 0;
  function step() {
    elapsed += 1 / 60;
    for (let i = 0; i < wet.length; i++) {
      if (!wet[i]) continue;
      const n = i * 4;
      const laplacian = level[neighbors[n]] + level[neighbors[n+1]] +
        level[neighbors[n+2]] + level[neighbors[n+3]] - 4 * level[i];
      // Wave speed is 30 cells/s; the Courant number is 0.5.
      velocity[i] = (velocity[i] + .25 * laplacian) * .992;
    }
    for (let i = 0; i < wet.length; i++) if (wet[i]) level[i] += velocity[i];
    // Incoming wind swell at the open northern edge.
    for (let x = 0; x < width; x++) if (wet[x]) {
      level[x] = .7 * Math.sin(elapsed * 2.7 + x * .15) + .24 * Math.sin(elapsed * 3.9 - x * .22);
    }
  }
  function normals() {
    for (let i = 0; i < wet.length; i++) {
      const n = i * 4;
      pixels[n] = Math.max(0, Math.min(255, 128 + 100 * (level[neighbors[n+1]] - level[neighbors[n]])));
      pixels[n+1] = Math.max(0, Math.min(255, 128 + 100 * (level[neighbors[n+3]] - level[neighbors[n+2]])));
    }
    return pixels;
  }
  return { step, disturb, normals };
}
