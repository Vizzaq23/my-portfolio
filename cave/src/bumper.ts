// Mirror the per-bumper cooldown in the scoreboard's on_bumper_hit handler.
// Milliseconds keep the 300 ms boundary exact in this untimed walkthrough.
export const bumperDelay = 300;
export const bumperValue = 500;
export function scoreSignals(signals: readonly { at: number; bumper: string }[]) {
  const lastScored = new Map<string, number>();
  let total = 0;
  return signals.map(({ at, bumper }) => {
    const previous = lastScored.get(bumper);
    const elapsed = previous === undefined ? null : at - previous;
    const points = elapsed === null || elapsed >= bumperDelay ? bumperValue : 0;
    if (points) lastScored.set(bumper, at);
    total += points;
    return { at, bumper, elapsed, points, total };
  });
}
