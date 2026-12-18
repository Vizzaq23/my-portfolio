// A finite trail in CSS pixels. Ignore hover jitter and never emit from a resting
// pointer. The camera, UI and 3D type use different resolutions but share this path.
export type Sweep = { x: number; y: number; dx: number; dy: number; time: number; force: number };
export const lifetime = 780;
export const limit = 12;

export class Wake {
  readonly strokes: Sweep[] = [];
  private last?: { x: number; y: number; time: number; id: number };

  move(x: number, y: number, time: number, id: number) {
    const last = this.last;
    if (!last || last.id !== id) {
      this.last = { x, y, time, id };
      return false;
    }
    const dt = time - last.time;
    let dx = x - last.x, dy = y - last.y;
    const distance = Math.hypot(dx, dy);
    if (distance < .8) return false;
    // Do not draw a streak across a route after the mouse has been away.
    if (dt > 160 || dt < 0 || distance > 260) {
      const keep = Math.min(1, 16 / distance);
      dx *= keep;
      dy *= keep;
    }
    this.last = { x, y, time, id };
    const speed = Math.hypot(dx, dy) / Math.max(6, Math.min(48, dt));
    const force = .48 + .52 * Math.min(1, speed / .75);
    const prev = this.strokes[0];
    // Coalesce high-frequency input along one direction. A turn keeps its corner.
    if (prev && time - prev.time < 24 && Math.hypot(prev.dx, prev.dy) < 18 &&
        prev.dx * dx + prev.dy * dy > 0 && prev.x === last.x && prev.y === last.y) {
      dx += prev.dx;
      dy += prev.dy;
      this.strokes.shift();
    }
    this.strokes.unshift({ x, y, dx, dy, time, force });
    if (this.strokes.length > limit) this.strokes.length = limit;
    return true;
  }

  prune(now: number) {
    while (this.strokes.length && now - this.strokes.at(-1)!.time >= lifetime) this.strokes.pop();
  }

  near(box: DOMRectReadOnly, radius: number) {
    return this.strokes.some(s =>
      Math.max(s.x, s.x - s.dx) >= box.left - radius && Math.min(s.x, s.x - s.dx) <= box.right + radius &&
      Math.max(s.y, s.y - s.dy) >= box.top - radius && Math.min(s.y, s.y - s.dy) <= box.bottom + radius);
  }

  leave() { this.last = undefined; }
  clear() { this.leave(); this.strokes.length = 0; }
}
