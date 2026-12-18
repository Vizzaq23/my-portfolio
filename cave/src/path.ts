import type { Match } from './match';
import type { Wake } from './wake';

export const stops = ['about', 'pinball', 'experience', 'contact'] as const;
export const titles = ['About', 'Pinball', 'Experience', 'Contact'] as const;
export const spacing = 16;
// Shared by the desk, the stone behind it, and the camera targets.
export const workstation = { scale: .885, yaw: -.165, caseX: .416, caseY: 2.755, caseZ: -.694 } as const;
// Azimuth shared by the visible sun, water glints and sail backlighting.
export const sunsetX = 0.034;
// The Contact camera, hull and ripples share one mooring in world space.
export const mooring = { x: 1.02, z: -50.4, yaw: -0.51, scale: 0.91 } as const;
// Return control to the browser between independent pieces of scene construction.
export const nextTask = () => new Promise<void>((resolve) => window.setTimeout(resolve, 0));
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const ease = (x: number) => ((x = clamp(x)), x * x * (3 - 2 * x));
export const center = (d: number) =>
  1.02 * Math.cos(((d + 2.5) * Math.PI) / 16) + 0.29 * Math.cos(((d + 2.5) * Math.PI) / 8);
export const exhibit = (i: number) => ({
  x: center(i * spacing) + [1.7, 1.7, 1.55, 2.1][i],
  z: -i * spacing,
});
export type Pose = {
  progress: number;
  inspect: number;
  play: number;
  game: Match | null;
  rotate: number;
  part: number;
  focus: number;
  day: number;
  week: number;
  activity: number;
  collection: number;
  top: number;
  bottom: number;
  copyRight: number;
  foot: number;
  hit: number;
  score: number;
  still: boolean;
  viewX: number;
  viewY: number;
};
export function initialPose(step = 0): Pose {
  return {
    progress: step,
    inspect: 0,
    play: 0,
    game: null,
    rotate: 0,
    part: 0,
    hit: 0,
    score: 0,
    still: false,
    viewX: 0,
    viewY: 0,
    focus: 0,
    day: -1,
    week: -1,
    activity: 0,
    collection: 0,
    top: 0,
    bottom: 0,
    copyRight: 0,
    foot: 0,
  };
}
export type World = {
  draw: (time: number, pose: Pose) => void;
  lettering: (heading: HTMLElement | null, trail: Wake, reveal: boolean) => void;
  readonly letteringActive: boolean;
  readonly elapsed: number;
  onDesk: (x:number,y:number) => 'case' | 'activity' | null;
  onMachine: (x:number,y:number)=>boolean;
  project: () => { x: number; y: number };
  dispose: () => void;
};
declare global {
  interface Window {
    openGrotto?: (canvas: HTMLCanvasElement) => Promise<World>;
  }
}

export const motionPreference = '(prefers-reduced-motion: reduce)';
export const waterPreference = '(prefers-reduced-motion: no-preference) and (forced-colors: none) and (prefers-contrast: no-preference)';
export const pauseKey = 'portfolio-scenery-paused';
export type Routing = 'direct' | 'keyboard' | 'gesture' | 'history';
export type RendererState = 'starting' | 'ready' | 'fallback';

// Mutable poses live outside the React render cycle. The input layer sets goals.
// The frame loop owns the interpolated pose and the scene lifetime.
export function createMotion(start: number) {
  return {
    current: initialPose(start),
    goal: initialPose(start),
    index: start,
    focusFrom: null as HTMLAnchorElement | null,
    redraw: () => {},
    cancel: () => {},
    partial: false,
    speed: 0,
    travelLag: 0,
    distance: 1,
  };
}
export type CameraMotion = ReturnType<typeof createMotion>;

// A long frame must not skip a chamber. Recover up to 160 ms gradually on a
// committed trip. Scrubbing, reversals and the first frame use the usual cap.
export function travelStep(data: CameraMotion, gap: number, dt: number) {
  const continuing = data.speed * (data.goal.progress - data.current.progress) > 0;
  if (data.partial || !continuing) {
    data.travelLag = 0;
    return dt;
  }
  const late = Math.min(160, data.travelLag + (gap - dt));
  const extra = Math.min(late, dt * 0.35);
  data.travelLag = late - extra;
  return dt + extra;
}
