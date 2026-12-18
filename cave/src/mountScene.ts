import { Wake } from './wake';
import { waterCopy } from './waterCopy';
import {
  clamp,
  ease,
  motionPreference,
  waterPreference,
  travelStep,
  type CameraMotion,
  type RendererState,
  type World,
} from './path';

type SceneBindings = {
  canvas: HTMLCanvasElement;
  root: HTMLElement;
  marker: { current: HTMLDivElement | null };
  data: CameraMotion;
  inspect: (value: boolean) => void;
  setAvailable: (state: RendererState) => void;
  play: () => void;
};

// Bind a single scene to the mounted viewport. Keep the HTML and posters usable while
// the WebGL bundle loads, and leave no observers or draws alive after unmount.
export function mountScene({ canvas: c, root, marker, data, inspect, setAvailable, play }: SceneBindings) {
  const pose = data.current;
  const header = root.querySelector<HTMLElement>('.header')!;
  const reading = root.querySelector<HTMLElement>('.reading')!;
  let world: World | undefined,
    frame = 0,
    active = true,
    failed = false,
    last = 0,
    elapsed = 1200;
  let edge = 0,
    width = 0,
    pinLabel: HTMLElement | null = null,
    pinLeft = 0,
    pinRight = 0,
    oldExposure = '',
    oldMarker = '',
    dirty = true,
    oldPin: HTMLElement | null = null;
  const water = matchMedia(waterPreference);
  const page = document.documentElement;
  const trail = new Wake();
  const copyWater = waterCopy(root,trail,()=>data.redraw());
  let firstFrame = true, room = '', roomTitle: HTMLElement | null = null;
  const fallback = () => {
    if (!active || failed) return;
    failed = true;
    copyWater.dispose();
    page.removeAttribute('data-water-start');
    cancelAnimationFrame(frame);
    frame = 0;
    inspect(false);
    setAvailable('fallback');
    world?.dispose();
    world = undefined;
    data.goal.inspect = 0;
    data.goal.rotate = 0;
    data.goal.part = 0;
    data.redraw();
  };
  const measureTitle = () => {
    if (!world || root.dataset.ready !== 'ready') return;
    const stage = root.dataset.stage!;
    const initial = page.hasAttribute('data-water-start');
    const visible = root.dataset.travel !== 'moving';
    const caption = reading.querySelector<HTMLElement>('.water-title');
    // Only the caption present on arrival may start a fall. Resuming motion,
    // leaving an inspector or recovering from a slow start keeps readable text.
    if (room !== stage) {
      room = stage;
      roomTitle = !firstFrame || initial ? caption : null;
    }
    if (firstFrame) {
      firstFrame = false;
      page.removeAttribute('data-water-start');
    }
    const enabled = water.matches && !data.goal.game && !data.goal.still && root.dataset.still !== 'true';
    if (!water.matches || data.goal.still || !visible) trail.clear();
    // Pointer wakes in the dialog use wall time because the seated camera sleeps.
    if (!enabled || roomTitle !== caption) roomTitle = null;
    const title = enabled && visible && reading.scrollHeight <= reading.clientHeight+1 ? caption : null;
    world.lettering(title, trail, title !== null && (title === roomTitle || root.dataset.collection === 'true'));
    copyWater.set(water.matches && !data.goal.still && root.dataset.still !== 'true',initial);
  };
  const measure = () => {
    width = c.clientWidth;
    const rect = reading.getBoundingClientRect();
    const stacked = (width <= 736 && width <= c.clientHeight) || width / c.clientHeight <= 0.9;
    const detail = reading.querySelector('.detail')?.getBoundingClientRect();
    edge = stacked ? 0 : (detail?.right ?? Math.min(rect.right, rect.left + 456)) + 8;
    pinLabel = null;
    const top = Math.round(header.getBoundingClientRect().bottom);
    const bottom = Math.round(rect.top + 6);
    data.goal.top = top;
    data.goal.bottom = bottom;
    const copy = reading.querySelector('.appear')?.getBoundingClientRect() ?? rect;
    data.goal.copyRight = stacked ? 0 : Math.round(copy.right);
    // Vignette the words themselves. The pool, waterfall and skyline stay uncovered.
    const shade = root.querySelector<HTMLElement>('.shade')!;
    shade.style.setProperty('--x', Math.round(copy.left + copy.width * .45) + 'px');
    shade.style.setProperty('--y', Math.round(copy.top + copy.height * .52) + 'px');
    shade.style.setProperty('--rx', Math.round(copy.width * .92 + 26) + 'px');
    shade.style.setProperty('--ry', Math.round(copy.height * .94 + 55) + 'px');
    data.goal.foot = c.clientHeight - Math.min(30, c.clientHeight * .035);
    root.style.setProperty('--content-y', bottom + 'px');
    root.style.setProperty('--scene-y', top + 'px');
    measureTitle();
    dirty = true;
  };
  const render = (time: number) => {
    frame = 0;
    if (!active || document.hidden) return;
    const g = data.goal;
    const still = g.still || !world;
    const game = g.game;
    if (game !== pose.game) last=0;
    const gap = last === 0 ? 16 : Math.max(time - last, 0.1);
    const dt = Math.min(gap, 70);
    const diff = g.progress - pose.progress;
    const moving =
      !!game ||
      world?.letteringActive || copyWater.active || trail.strokes.length>0 ||
      pose.play !== g.play ||
      Math.abs(diff) > 0.0001 ||
      Math.abs(g.inspect - pose.inspect) > 0.001 ||
      Math.abs(g.activity - pose.activity) > 0.001 ||
      Math.abs(g.collection - pose.collection) > 0.001 ||
      Math.abs(g.rotate - pose.rotate) > 0.001 ||
      Math.abs(g.part - pose.part) > 0.001 ||
      pose.hit > 0.01 ||
      Math.abs(g.bottom - pose.bottom) > 0.3 ||
      Math.abs(g.viewX - pose.viewX) > 0.025 ||
      Math.abs(g.viewY - pose.viewY) > 0.025;
    // Preserve smooth interaction on high refresh screens. Ambient water can idle at 30 Hz.
    if (!still && !dirty && dt < (moving ? 6.4 : 30)) {
      frame = requestAnimationFrame(render);
      return;
    }
    last = time;
    dirty = false;
    const damp = (rate: number, duration = dt) => (still ? 1 : 1 - Math.exp(-duration * rate));
    if (still) {
      pose.progress = data.index;
      data.travelLag = 0;
      data.speed = 0;
    } else if (Math.abs(diff) < 0.00025) {
      pose.progress = g.progress;
      data.speed = 0;
    } else {
      const step = travelStep(data, gap, dt);
      const cap = data.partial ? 0.0038 : 0.00154 * Math.pow(data.distance, 0.66);
      const aim = clamp(diff * (data.partial ? 0.014 : 0.0075), -cap, cap);
      if (data.speed * diff < 0) data.speed = 0;
      data.speed += (aim - data.speed) * damp(data.partial ? 0.039 : 0.016, step);
      pose.progress += Math.sign(diff) * Math.min(Math.abs(diff), Math.abs(data.speed) * step);
    }
    for (const key of ['rotate', 'inspect', 'activity', 'collection', 'part', 'viewX', 'viewY', 'top', 'bottom', 'copyRight', 'foot'] as const) {
      pose[key] += (g[key] - pose[key]) * damp(0.011);
    }
    // Reversible camera move. Gameplay can still run when decorative motion
    // is paused. A buffered plunge waits for the ice to be fully in view.
    pose.play = still ? g.play : clamp(pose.play+(g.play ? 1 : -1)*dt/(g.play ? 840 : 660));
    pose.game = game;
    // Let the spring and bats respond during the approach. A released shot
    // waits at the tip of the plunger until the player can see the full rink.
    if (game && !game.paused &&
        (pose.play===1 || game.phase==='ready' || game.phase==='charging')) {
      game.advance(dt/1000);
    }
    pose.score = g.score;
    pose.day = g.day;
    pose.week = g.week;
    pose.focus = g.focus;
    pose.hit = still ? 0 : pose.hit * Math.exp(-dt * 0.0069);
    pose.still = still;
    if (!still && pose.play<1) elapsed += dt;
    const travel = Math.abs(pose.progress - data.index);
    const state = travel > 0.13 ? 'moving' : 'idle';
    if (root.hasAttribute('data-partial') !== data.partial)
      root.toggleAttribute('data-partial', data.partial);
    const arrival = root.dataset.travel !== state;
    if (arrival) {
      // On touch, the last tapped button can retain focus throughout a swipe.
      // Move it to the stationary viewport before the old room disappears.
      if (state === 'moving' && reading.contains(document.activeElement)) {
        root.focus({ preventScroll: true });
      }
      root.dataset.travel = state;
    }
    // A faded-out room must not add invisible Tab stops. Do not steal focus back
    // if someone tabs out of the route control during the camera movement.
    if (reading.inert !== (state === 'moving')) reading.inert = state === 'moving';
    // Include the newly interactive lines in the first paint of this room.
    if (arrival) measureTitle();
    if (state === 'idle' && data.focusFrom) {
      if (document.activeElement === data.focusFrom) reading.focus({ preventScroll: true });
      data.focusFrom = null;
    }
    const exposure = (1 - ease((travel - 0.018) / 0.255)).toFixed(3);
    if (exposure !== oldExposure) {
      root.style.setProperty('--exposure', exposure);
      oldExposure = exposure;
    }
    const drawAgain = () => {
      // Rest the renderer between serves. Unfreezing or pressing a button wakes it.
      if ((pose.play<1 && !still) || game?.animated || copyWater.active) frame=requestAnimationFrame(render);
      else last=0;
    };
    if (!world) { drawAgain(); return; }
    try {
      trail.prune(performance.now());
      world.draw(elapsed, pose);
      copyWater.draw(world.elapsed,!!game);
      const tag = marker.current;
      if (tag) {
        const { x, y } = world.project();
        const value = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
        if (tag !== oldPin || value !== oldMarker) {
          tag.style.transform = value;
          oldMarker = value;
          oldPin = tag;
        }
        const show =
          pose.inspect > 0.9 && Math.abs(pose.rotate) < 0.84 && pose.part > 0.19 && travel < 0.04;
        if (tag.hidden === show) tag.hidden = !show;
        const label = tag.lastElementChild as HTMLElement;
        // Measure before paint, once per part or layout. The previous label
        // may have collapsed to its dot when there was too little room.
        if (show && label !== pinLabel) {
          tag.dataset.tight = 'false';
          pinLeft = label.offsetLeft;
          pinRight = pinLeft + label.offsetWidth;
          pinLabel = label;
        }
        const tight = String(x + pinLeft < edge + 3 || x + pinRight > width - 3);
        if (tag.dataset.tight !== tight) tag.dataset.tight = tight;
      }
    } catch (error) {
      console.warn('Using the still view.', error);
      fallback();
      return;
    }
    drawAgain();
  };
  const wake = () => {
    dirty = true;
    if (!frame && active && !document.hidden) frame = requestAnimationFrame(render);
  };
  // The next room can have the same height. Its text must still replace
  // the previous room's lettering, including during browser Back and Forward.
  const titles = new MutationObserver(() => { measure(); wake(); });
  titles.observe(reading, { childList: true });
  titles.observe(root, { attributes:true, attributeFilter:['data-ready', 'data-playing', 'data-still', 'data-collection', 'data-stage'] });
  const refresh = () => { if (active) { measure(); wake(); } };
  document.fonts.addEventListener('loadingdone', refresh);
  water.addEventListener('change', refresh);
  const visible = () => {
    last = 0;
    data.travelLag = 0;
    if (!document.hidden) wake();
  };
  const lost = (e: Event) => {
    e.preventDefault();
    fallback();
  };
  const start = async () => {
    if (!active) return;
    if (!window.openGrotto) return fallback();
    try {
      const prepared = await window.openGrotto(c);
      if (!active || failed) {
        prepared.dispose();
        return;
      }
      world = prepared;
      if (matchMedia(motionPreference).matches) data.goal.still = true;
      measure();
      Object.assign(pose, data.goal, { progress: data.index });
      world.draw(elapsed, pose);
      setAvailable('ready');
      last = 0;
      wake();
    } catch (error) {
      console.warn('3D preview unavailable. Using stills.', error);
      fallback();
    }
  };
  // Hit-test only the active mesh. Keep the buttons as the shared keyboard,
  // mouse and touch path, and leave the rest of the cave clear for swipes.
  const picked = (e: MouseEvent) => {
    if (!world || data.goal.game || data.partial || e.target !== root ||
        Math.abs(pose.progress - data.index) > .04) return null;
    if (data.index === 1 && world.onMachine(e.clientX,e.clientY)) return 'table';
    if (data.index === 2 && !data.goal.activity) return world.onDesk(e.clientX,e.clientY);
    return null;
  };
  const hover = (e: PointerEvent) => {
    if (world && water.matches && !data.goal.still && root.dataset.travel !== 'moving' &&
        e.isPrimary && trail.move(e.clientX,e.clientY,performance.now(),e.pointerId) && !frame) {
      // The normal animation loop already consumes pending samples. Only
      // wake a sleeping scene, such as a seated table, on a pointer event.
      wake();
    }
    if (e.pointerType !== 'mouse') return;
    const hit = picked(e);
    root.toggleAttribute('data-over-table',hit==='table');
    if (hit && hit!=='table') root.dataset.overDesk=hit;
    else delete root.dataset.overDesk;
  };
  const enterObject = (e: MouseEvent) => {
    if(e.button!==0 || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    const hit = picked(e);
    if (!hit) return;
    root.removeAttribute('data-over-table');
    delete root.dataset.overDesk;
    if (hit === 'table') play();
    else root.querySelector<HTMLButtonElement>('.'+hit+'-button')?.click();
  };
  root.addEventListener('click',enterObject);
  const resetPointer = () => trail.leave();
  root.addEventListener('pointermove',hover, { passive:true });
  root.addEventListener('pointerleave',resetPointer);
  root.addEventListener('pointercancel',resetPointer);
  data.redraw = wake;
  const resizer = new ResizeObserver(() => {
    measure();
    wake();
  });
  for (const el of [c, header, reading]) resizer.observe(el);
  measure();
  c.addEventListener('webglcontextlost', lost);
  document.addEventListener('visibilitychange', visible);
  const script = document.createElement('script');
  script.src = '/cave/world.js';
  script.onload = start;
  script.onerror = fallback;
  const launch = () => {
    if (!('WebGL2RenderingContext' in window)) fallback();
    else if (window.openGrotto) start();
    else document.head.append(script);
  };
  let loadFrame = 0;
  const afterPaint = requestAnimationFrame(() => {
    loadFrame = requestAnimationFrame(() => {
      if (active) launch();
    });
  });
  return () => {
    active = false;
    data.redraw = () => {};
    cancelAnimationFrame(frame);
    cancelAnimationFrame(afterPaint);
    cancelAnimationFrame(loadFrame);
    copyWater.dispose();
    resizer.disconnect();
    titles.disconnect();
    document.fonts.removeEventListener('loadingdone',refresh);
    water.removeEventListener('change', refresh);
    root.removeEventListener('click',enterObject);
    root.removeEventListener('pointermove',hover);
    root.removeEventListener('pointerleave',resetPointer);
    root.removeEventListener('pointercancel',resetPointer);
    c.removeEventListener('webglcontextlost', lost);
    document.removeEventListener('visibilitychange', visible);
    script.remove();
    world?.dispose();
  };
}
