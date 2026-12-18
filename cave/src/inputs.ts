import { clamp, type CameraMotion, type Routing } from './path';

type InputBindings = {
  surface: HTMLElement;
  data: CameraMotion;
  go: (step: number, kind?: Routing) => void;
  showParts: (open: boolean) => void;
};

// Allow form controls, part selectors and the calendar to consume their own input.
export function bindInputs({ surface, data, go, showParts }: InputBindings) {
  const skip = (target: EventTarget | null, dir: number, keyboard = false) => {
    if (!(target instanceof Element)) return false;
    if (
      target.closest('input,select,textarea,[contenteditable=true]') ||
      (keyboard && target.closest('[data-local-input]'))
    )
      return true;
    const local = target.closest('.reading');
    if (!local || local.scrollHeight <= local.clientHeight + 1) return false;
    return dir > 0 ? local.scrollTop + local.clientHeight < local.scrollHeight - 1 : local.scrollTop > 1;
  };
  // Wheel and swipe distance scrub the dolly. Release settles to a legible stop.
  let wheelAt = -Infinity,
    lockedAt = -Infinity,
    wheelDir = 0,
    acc = 0,
    timer = 0;
  let touch: { x: number; y: number; blocked: boolean; axis: string } | null = null;
  const clear = () => {
    clearTimeout(timer);
    acc = 0;
    touch = null;
  };
  data.cancel = clear;
  function settle() {
    const step = data.index;
    if (Math.abs(acc) >= 0.1) go(step + Math.sign(acc), 'gesture');
    else {
      data.goal.progress = step;
      data.partial = false;
      data.redraw();
    }
    acc = 0;
  }
  let gestureStart = data.index;
  function scrub(amount: number) {
    const step = data.index,
      delta = step - data.current.progress;
    // amount is already the total displacement since the gesture began.
    // Keep its origin fixed, including when reversing an unfinished flight.
    if (!data.partial) {
      gestureStart = delta * amount < 0 && Math.abs(delta) > 0.1 ? data.current.progress : step;
    }
    data.partial = true;
    data.goal.progress = clamp(
      gestureStart + clamp(amount, -1, 1),
      Math.max(0, step - 1),
      Math.min(3, step + 1),
    );
    data.redraw();
  }
  const wheel = (e: WheelEvent) => {
    if (
      data.goal.game ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.shiftKey ||
      !e.deltaY ||
      Math.abs(e.deltaX) > Math.abs(e.deltaY) ||
      skip(e.target, e.deltaY)
    )
      return;
    e.preventDefault();
    const now = performance.now(),
      dir = Math.sign(e.deltaY);
    if (data.index + dir < 0 || data.index + dir > 3) {
      clear();
      settle();
      wheelDir = dir;
      return;
    }
    const distance = e.deltaY * (e.deltaMode === 1 ? 26 : e.deltaMode === 2 ? 700 : 1);
    const reversed = dir !== wheelDir;
    if (!reversed && now - lockedAt < 670 && now - wheelAt < 170) {
      wheelAt = now;
      return;
    }
    if (now - wheelAt > 175 || reversed) acc = 0;
    wheelDir = dir;
    wheelAt = now;
    clearTimeout(timer);
    acc += distance / 650;
    if (Math.abs(acc) > 0.68) {
      settle();
      lockedAt = now;
    } else {
      scrub(acc);
      timer = window.setTimeout(settle, 115);
    }
  };
  const begin = (e: TouchEvent) => {
    clear();
    if (data.goal.game) return;
    if (data.partial) settle();
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    touch = {
      x: t.clientX,
      y: t.clientY,
      blocked: t.clientX < 20 || t.clientX > innerWidth - 20,
      axis: '',
    };
  };
  const move = (e: TouchEvent) => {
    if (!touch || touch.blocked || e.touches.length !== 1) return;
    const t = e.touches[0],
      dx = touch.x - t.clientX,
      dy = touch.y - t.clientY;
    if (!touch.axis) {
      if (Math.hypot(dx, dy) < 8) return;
      touch.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (
        skip(e.target, touch.axis === 'x' ? dx : dy) ||
        (touch.axis === 'x' && e.target instanceof Element && e.target.closest('.turntable'))
      ) {
        touch.blocked = true;
        return;
      }
      // Keep a sideways brush on the lettering even after the finger crosses
      // the last glyph. Swiping up a caption or across the scenery still travels.
      if (touch.axis === 'x' && e.target instanceof Element &&
          e.target.closest('h1,p,.role,button,a')?.closest('.caption')?.querySelector('h1[data-surface]')) {
        touch.axis = 'water';
      }
    }
    if (e.cancelable) e.preventDefault();
    if (touch.axis === 'water') return;
    acc = touch.axis === 'x' ? dx / (innerWidth * 0.67) : dy / Math.min(525, innerHeight * 0.47);
    scrub(acc);
  };
  const finish = () => {
    if (touch?.axis && touch.axis !== 'water' && !touch.blocked) settle();
    touch = null;
  };
  const cancel = () => {
    if (data.goal.game) return;
    clear();
    settle();
  };
  const key = (e: KeyboardEvent) => {
    if (data.goal.game || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return;
    if (e.key === 'Escape' && data.goal.inspect) {
      e.preventDefault();
      showParts(false);
      return;
    }
    const map: Record<string, number> = {
      PageDown: 1,
      ArrowDown: 1,
      ArrowRight: 1,
      PageUp: -1,
      ArrowUp: -1,
      ArrowLeft: -1,
      Home: -4,
      End: 4,
    };
    const delta = map[e.key];
    if (!delta || skip(e.target, delta, true)) return;
    e.preventDefault();
    if (e.repeat) return;
    if (clamp(data.index + delta, 0, 3) !== data.index) go(data.index + delta, 'keyboard');
  };
  const pointer = (e: PointerEvent) => {
    if (data.goal.game || e.pointerType === 'touch' || data.goal.still) return;
    data.goal.viewX = e.clientX / innerWidth - 0.5;
    data.goal.viewY = 0.5 - e.clientY / innerHeight;
  };
  surface.addEventListener('wheel', wheel, { passive: false });
  surface.addEventListener('touchstart', begin, { passive: true });
  surface.addEventListener('touchmove', move, { passive: false });
  surface.addEventListener('touchend', finish);
  surface.addEventListener('touchcancel', cancel);
  surface.addEventListener('pointermove', pointer);
  window.addEventListener('keydown', key);
  return () => {
    clear();
    data.cancel = () => {};
    surface.removeEventListener('wheel', wheel);
    surface.removeEventListener('touchstart', begin);
    surface.removeEventListener('touchmove', move);
    surface.removeEventListener('touchend', finish);
    surface.removeEventListener('touchcancel', cancel);
    surface.removeEventListener('pointermove', pointer);
    window.removeEventListener('keydown', key);
  };
}
