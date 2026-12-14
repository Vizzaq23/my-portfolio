// The water texture is sampled left to right, even when the boat faces left.
// SVG's vertical axis points down. Positive rotation is clockwise.
export function hullTarget(left: number, right: number) {
  return {
    angle: Math.max(-9, Math.min(9, (left - right) * 7)),
    lift: -Math.max(-3.5, Math.min(3.5, (right + left) * 1.8)),
  };
}

export type HullSample = {
  left: number;
  right: number;
  angle: number;
  lift: number;
};
