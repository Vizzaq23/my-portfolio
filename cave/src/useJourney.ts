import { useCallback, useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react';
import {
  clamp,
  createMotion,
  stops,
  titles,
  motionPreference,
  pauseKey,
  type Pose,
  type RendererState,
  type Routing,
  type CameraMotion,
} from './path';
import { bindInputs } from './inputs';
import { mountScene } from './mountScene';
import { Match } from './match';
import { roomPaths } from './links';

export type Journey = ReturnType<typeof useJourney>;
export function useJourney(start: number) {
  const [step, setStep] = useState(start);
  const [available, setAvailable] = useState<RendererState>('starting');
  const [hydrated, hydrate] = useState(false);
  const [paused, setPaused] = useState(false),
    [reduced, setReduced] = useState(false);
  const [collection, openCase] = useState(false);
  const [inspecting, inspect] = useState(false);
  const holder = useRef<HTMLElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    marker = useRef<HTMLDivElement>(null);
  const score = useRef(0);
  const [game, setGame] = useState<Match|null>(null);
  const cameraState = useRef<CameraMotion | null>(null);
  if (cameraState.current === null) cameraState.current = createMotion(start);
  const motion = cameraState.current;

  const changeGame = useCallback((next:Match|null) => {
    const previous=motion.goal.game;
    if(!next && !previous) return;
    motion.cancel();
    motion.partial=false;
    motion.speed=0;
    motion.focusFrom=null;
    motion.current.hit=0;
    Object.assign(motion.goal, {progress:1, play:next?1:0, game:next, viewX:0, viewY:0});
    setGame(next);
    motion.redraw();
  },[motion]);
  const play = useCallback(() => {
    if(motion.index!==1 || motion.goal.game) return;
    changeGame(new Match());
    try {
      history.pushState({chapter:1,table:true}, '', '#play');
    } catch { location.hash='play'; }
  },[motion,changeGame]);
  const leave = useCallback(() => {
    if(!motion.goal.game) return;
    changeGame(null);
    if(location.hash==='#play' && history.state?.table) history.back();
    else {
      try { history.replaceState({chapter:1},'','#pinball'); }
      catch { location.hash='pinball'; }
    }
  },[motion,changeGame]);
  const replay = useCallback(() => changeGame(new Match()),[changeGame]);

  const redraw=useCallback(()=>motion.redraw(),[motion]);
  const go = useCallback(
    (index: number, kind: Routing = 'direct', instant = false) => {
      const data = motion;
      if (data.goal.game) changeGame(null);
      const n = Math.round(clamp(index, 0, stops.length - 1));
      const focused = document.activeElement;
      if (kind !== 'gesture') data.cancel();
      const root = holder.current;
      const leavingContent = n !== data.index && focused?.closest('.chapter');
      // Keep a visible destination while the old content disappears.
      // The frame loop hands off to the reading region only if the user stays here.
      data.focusFrom = null;
      const restore = kind === 'history' && leavingContent && focused?.matches(':focus-visible');
      if (root && (kind === 'keyboard' || restore)) {
        data.focusFrom = root.querySelectorAll<HTMLAnchorElement>('.nav [data-stop]')[n];
        data.focusFrom?.focus({ preventScroll: true });
      } else if (leavingContent) {
        root?.focus({ preventScroll: true });
      }
      if (n !== data.index && !instant && root) {
        root.dataset.visited = 'true';
        // Hide incoming copy before React mounts it over the previous room.
        if (
          root.dataset.ready === 'ready' &&
          !data.goal.still &&
          Math.abs(n - data.current.progress) > 0.13
        ) {
          root.dataset.travel = 'moving';
          delete root.dataset.partial;
        }
      }
      data.distance = Math.max(1, Math.abs(n - data.current.progress));
      if (n !== 2) {
        data.goal.collection = 0;
        openCase(false);
      }
      data.index = n;
      data.travelLag = 0;
      data.partial = false;
      Object.assign(data.goal, { progress: n, inspect: 0, rotate: 0, part: 0 });
      if (instant) {
        Object.assign(data.current, data.goal);
        data.speed = 0;
      }
      setStep(n);
      inspect(false);
      document.title = titles[n] + ' · Quintin Vizza';
      const hash = '#' + stops[n];
      if (kind !== 'history' && location.hash !== hash) {
        const route = roomPaths[n] + hash;
        try {
          history[kind === 'gesture' ? 'replaceState' : 'pushState']({ chapter: n }, '', route);
        } catch {
          location.hash = hash;
        }
      }
      data.redraw();
      const copy = holder.current?.querySelector('.reading');
      if (copy) copy.scrollTop = 0;
    },
    [motion,changeGame],
  );
  const link = (n: number) => (e: ReactMouseEvent<HTMLElement>) => {
    if (e.button !== 0 || e.ctrlKey || e.altKey || e.shiftKey || e.metaKey) return;
    e.preventDefault();
    // Firefox reports a click count of one for Enter on an anchor.
    go(n, e.currentTarget.matches(':focus-visible') ? 'keyboard' : 'direct');
  };
  const toggle = useCallback(() => {
    const next = !paused;
    setPaused(next);
    try {
      sessionStorage.setItem(pauseKey, String(next));
    } catch {}
  }, [paused]);
  const setObject = useCallback(
    (v: Partial<Pose>) => {
      Object.assign(motion.goal, v);
      motion.redraw();
    },
    [motion],
  );
  const showCase = useCallback((open: boolean) => {
    openCase(open);
    setObject({ collection: open ? 1 : 0 });
  }, [setObject]);
  const showParts = useCallback(
    (open: boolean) => {
      setObject({ inspect: open ? 1 : 0, part: open ? 1 : 0, rotate: open ? 0.09 : 0 });
      inspect(open);
    },
    [setObject],
  );
  const strike = useCallback(
    (next: number) => {
      score.current = next;
      motion.current.hit = next ? 1 : 0;
      setObject({ score: next });
    },
    [setObject, motion],
  );

  useEffect(() => {
    hydrate(true);
    const data = motion;
    const follow = (instant = false) => {
      if(location.hash==='#play') {
        if(!data.goal.game) {
          go(1,'history',true);
          changeGame(new Match());
        }
        return;
      }
      const i = stops.findIndex((id) => location.hash === '#' + id);
      const page = stops.findIndex((id, index) =>
        location.pathname === roomPaths[index] || location.pathname.endsWith('/' + (id === 'about' ? 'index' : id) + '.html'),
      );
      go(i >= 0 ? i : page >= 0 ? page : location.pathname.endsWith('/') ? 0 : start, 'history', instant);
    };
    const onRoute = () => follow();
    follow(true);
    const preference = matchMedia(motionPreference);
    const respect = () => setReduced(preference.matches);
    respect();
    try {
      setPaused(sessionStorage.getItem(pauseKey) === 'true');
    } catch {}
    window.addEventListener('popstate', onRoute);
    window.addEventListener('hashchange', onRoute);
    preference.addEventListener('change', respect);
    const unbind = bindInputs({ surface: holder.current!, data, go, showParts });
    return () => {
      unbind();
      window.removeEventListener('hashchange', onRoute);
      window.removeEventListener('popstate', onRoute);
      preference.removeEventListener('change', respect);
    };
  }, [start, go, showParts, motion,changeGame]);
  useEffect(() => {
    const data = motion;
    data.goal.still = paused || reduced;
    if (data.goal.still) Object.assign(data.goal, { viewX: 0, viewY: 0 });
    data.redraw();
  }, [paused, reduced, motion]);

  useEffect(
    () =>
      mountScene({
        canvas: canvas.current!,
        root: holder.current!,
        marker,
        data: motion,
        inspect,
        setAvailable,
        play,
      }),
    [motion,play],
  );

  return {
    step,
    go,
    link,
    canvas,
    holder,
    marker,
    score,
    game, play, leave, replay, redraw,
    available,
    hydrated,
    paused,
    reduced,
    toggle,
    inspecting,
    collection, showCase,
    showParts,
    setObject,
    strike,
  };
}
