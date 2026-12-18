"use client";
import { HeldActions } from "@/lib/held-actions";
import SceneryToggle from "./SceneryToggle";
import ScrambleReveal from "./ScrambleReveal";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import PortfolioWalk from "./PortfolioWalk";
import { PlayerSprite, GreetingSprite } from "./HeroIdleSprite";
import OnePieceEasterEgg from "./OnePieceEasterEgg";
import RetroOverworld from "./RetroOverworld";
import Ground from "./Ground";
import Block from "./Block";
import Platforms from "./Platforms";
import WarpPipeLink from "./WarpPipeLink";
import Staircase from "./Staircase";
import EndScene from "./EndScene";
import styles from "./playable-hero.module.css";

const bindings: Record<string, string> = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "jump", ArrowUp: "jump", KeyW: "jump", ArrowDown: "enter", KeyS: "enter" };
type Body = { x: number; right: number; top: number; bottom: number; oneWay: boolean; element: HTMLElement };
// Visible body within the 54 × 72 runner sprite, excluding transparent padding.
const runner = { width: 54, height: 72, left: 13.5, right: 40.5, head: 67.5, center: 27 };
const fresh = () => ({ x: 20, y: 0, vy: 0, grounded: true, coyote: .1, buffer: 0, facing: 1, time: 0 });

/** Keyboard physics layered over the original scene components and their real bounds. */
const developmentSkills = ["TypeScript", "Next.js", "Python", "React", "Tailwind"];
const toolingSkills = ["APIs", "Supabase", "Git", "CI", "Hardware"];

export default function PlayableHero() {
  const viewport = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLAnchorElement>(null);
  const state = useRef(fresh());
  const inputs = useRef(new HeldActions());
  const [canPan, setCanPan] = useState(false);
  const [playing, setPlaying] = useState(false);
  const router = useRouter();
  const finish = useRef({ phase: "playing" as "playing" | "flag" | "door", elapsed: 0 });
  const collected = useRef(new Set<number>());
  const [coinCount, setCoinCount] = useState(0);
  const [exit, setExit] = useState<"/contact" | "/castle" | null>(null);
  useEffect(() => {
    if (!exit) return;
    const timer = window.setTimeout(() => {
      // Contact is a standalone cave document. Only the castle uses the App Router.
      if (exit === "/contact") window.location.assign(exit);
      else router.push(exit);
    }, 320);
    // Back can restore the exact frame where the runner disappeared into the pipe.
    const restorePlayer = (event: PageTransitionEvent) => {
      if (event.persisted) setExit(null);
    };
    window.addEventListener("pageshow", restorePlayer);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pageshow", restorePlayer);
    };
  }, [exit, router]);
  const [exploring, setExploring] = useState(false);
  const [controlsTarget, setControlsTarget] = useState<HTMLElement | null>(null);
  useEffect(() => { setControlsTarget(document.getElementById("hero-game-controls")); }, []);
  const exploreButton = useRef<HTMLButtonElement>(null);
  const exitExploration = useCallback(() => {
    setExploring(false);
    // Exploration can take the player a full page away from the controls.
    const menu = exploreButton.current?.closest("details");
    if (menu) menu.open = true;
    exploreButton.current?.focus();
  }, []);
  const pause = useCallback(() => {
    if (inputs.current.has("jump") && state.current.vy > 0) state.current.vy *= .45;
    inputs.current.clear();
    state.current.buffer = 0;
    setPlaying(false);
  }, []);
  const start = () => {

    if (exit) return;
    setPlaying(true); viewport.current?.focus({ preventScroll: true });
  };
  const press = (code: string, source = code) => {
    if (finish.current.phase !== "playing") return;
    const action = bindings[code];
    if (inputs.current.press(source, action) && action === "jump") state.current.buffer = .12;
  };
  const lift = useCallback((source: string) => {
    if (inputs.current.release(source) === "jump" && state.current.vy > 0) state.current.vy *= .45;
  }, []);

  useEffect(() => {
    if (!playing || !scene.current) return;
    const root = scene.current;
    let frame = 0, previous = 0, accumulator = 0;
    let stride=0,lastPoseX=state.current.x,wasGrounded=state.current.grounded,landing=0;
    const limbs=Object.fromEntries(Array.from(player.current!.querySelectorAll<SVGGElement>('[data-limb]'),node=>[node.dataset.limb!,node]));
    const knees=Object.fromEntries(Array.from(player.current!.querySelectorAll<SVGGElement>('[data-knee]'),node=>[node.dataset.knee!,node]));
    const upper=player.current!.querySelector<SVGGElement>('[data-player-upper]');
    const head=player.current!.querySelector<SVGGElement>('[data-player-head]');
    const elbows=Object.fromEntries(Array.from(player.current!.querySelectorAll<SVGGElement>('[data-elbow]'),node=>[node.dataset.elbow!,node]));
    const rig=player.current!.querySelector<SVGGElement>('[data-player-rig]');
    const pose={frontLeg:0,backLeg:0,frontArm:0,backArm:0,frontKnee:0,backKnee:0,frontElbow:0,backElbow:0,bob:0,lean:0};
    const reduced=matchMedia('(prefers-reduced-motion: reduce)');
    let width = root.clientWidth, finishX = width - 110, poleX = finishX;
    let cameraWidth = width, ceiling = 0;
    let bodies: Body[] = [];
    let pipe: Body | undefined;
    let coins: { id: number; x: number; y: number }[] = [];
    const measure = () => {
      const bounds = root.getBoundingClientRect();
      const floor = bounds.bottom - 64;
      width = root.clientWidth;
      cameraWidth = viewport.current?.clientWidth ?? width;
      ceiling = root.clientHeight - 64 - runner.height;
      bodies = Array.from(root.querySelectorAll<HTMLElement>(".level-pipe, .level-staircase > div, .world-block, .platform-pixel-tile")).flatMap(element => {
        const r = element.getBoundingClientRect();
        return r.width && r.height ? [{ x: r.left - bounds.left, right: r.right - bounds.left, top: floor - r.top, bottom: floor - r.bottom, oneWay: element.classList.contains("platform-pixel-tile"), element }] : [];
      });
      pipe = bodies.find(body => body.element.matches(".level-pipe"));
      coins = Array.from(root.querySelectorAll<HTMLElement>(".level-coin"), (coin, id) => {
        const platform = coin.parentElement!.getBoundingClientRect();
        return { id, x: platform.left - bounds.left + coin.offsetLeft + coin.offsetWidth / 2,
          y: floor - platform.top - coin.offsetTop - coin.offsetHeight / 2 };
      });
      const castle = root.querySelector(".level-castle")?.getBoundingClientRect();
      finishX = castle ? castle.left + castle.width / 2 - bounds.left : width - 110;
      const pole = root.querySelector(".level-flagpole")?.getBoundingClientRect();
      poleX = pole ? pole.left + pole.width / 2 - bounds.left : finishX - 100;
      state.current.x = Math.max(0, Math.min(state.current.x, width - runner.width));
    };
    measure();
    // Observe after initial size delivery without treating it as a user resize.
    let firstResize = true;
    const observer = new ResizeObserver(() => { if (firstResize) { firstResize = false; return; } measure(); pause(); });
    observer.observe(viewport.current ?? root);
    let direction = 0;
    const tick = (now: number) => {
      const renderDt=previous?Math.min((now-previous)/1000,.05):1/60;
      accumulator += previous ? Math.min((now - previous) / 1000, .05) : 0;
      previous = now;
      const s = state.current;
      const dt = 1 / 120;
      const keys = inputs.current;
      const ending = finish.current;
      while (accumulator >= dt) {
        accumulator -= dt;
        direction = Number(keys.has("right")) - Number(keys.has("left"));
        s.time += dt; s.buffer -= dt;
        s.coyote = s.grounded ? .1 : s.coyote - dt;
        if (s.buffer > 0 && s.coyote > 0) { s.vy = 820; s.buffer = 0; s.coyote = 0; s.grounded = false; }
        let speed = 260;
        let limit = width - runner.width;
        if (ending.phase !== "playing") {
          ending.elapsed += dt;
          const doorstep = finishX - runner.center - 36;
          if (ending.phase === "flag" && s.x >= doorstep && s.grounded && ending.elapsed >= .45) {
            ending.phase = "door";
            ending.elapsed = 0;
            root.dataset.finish = "door";
          }
          limit = ending.phase === "flag" ? doorstep : finishX - runner.center;
          speed = ending.phase === "flag" ? 200 : 80;
          direction = s.x < limit && (ending.phase === "flag" || ending.elapsed >= .24) ? 1 : 0;
        }
        let nextX = Math.max(0, Math.min(limit, s.x + direction * speed * dt));
        // The artwork has transparent padding; collision follows its visible body.
        for (const b of bodies) {
          if (b.oneWay || s.y >= b.top - .5 || s.y + runner.head <= b.bottom + .5) continue;
          if (nextX + runner.right > b.x && nextX + runner.left < b.right) {
            if (direction > 0 && s.x + runner.right <= b.x + 1) nextX = b.x - runner.right;
            if (direction < 0 && s.x + runner.left >= b.right - 1) nextX = b.right - runner.left;
          }
        }
        s.x = nextX;
        if (direction) s.facing = direction;
        const oldY = s.y;
        s.vy -= (s.vy > 0 ? 1800 : 2400) * dt;
        s.y += s.vy * dt; s.grounded = false;
        for (const b of bodies) {
          if (s.x + runner.right <= b.x || s.x + runner.left >= b.right) continue;
          if (s.vy <= 0 && oldY >= b.top - .5 && s.y <= b.top) { s.y = b.top; s.vy = 0; s.grounded = true; }
          else if (!b.oneWay && s.vy > 0 && oldY + runner.head <= b.bottom + .5 && s.y + runner.head >= b.bottom) {
            s.y = b.bottom - runner.head; s.vy = 0;
            if (b.element.matches('button[aria-label^="Question block"]')) b.element.click();
          }
        }
        if (s.y <= 0) { s.y = 0; s.vy = 0; s.grounded = true; }

        if (s.y > ceiling) { s.y = ceiling; s.vy = Math.min(0,s.vy); }
        for (const coin of coins) {
          if (collected.current.has(coin.id) || coin.x + 9 < s.x + runner.left || coin.x - 9 > s.x + runner.right ||
              coin.y + 18 < s.y || coin.y - 13 > s.y + runner.head) continue;
          collected.current.add(coin.id);
          setCoinCount(collected.current.size);
        }
        const center = s.x + runner.center;
        const enterPipe = pipe && keys.has("enter") && s.grounded && Math.abs(s.y - pipe.top) < 1 &&
          center >= pipe.x + 8 && center <= pipe.right - 8;
        keys.advanceTaps(lift);
        if (ending.phase === "playing" && center >= poleX) {
          ending.phase = "flag";
          root.dataset.finish = "flag";
          keys.clear();
          s.buffer = 0;
        }
        if (enterPipe || (ending.phase === "door" && center >= finishX && s.grounded)) {
          inputs.current.clear();
          setExit(enterPipe ? "/contact" : "/castle");
          setPlaying(false);
          return;
        }
      }
      if (player.current) {
        player.current.style.transform = `translate3d(${s.x.toFixed(2)}px,${(-s.y).toFixed(2)}px,0)`;

        player.current.style.setProperty("--runner-facing", String(s.facing));
        const enteringDoor = ending.phase === "door" && ending.elapsed >= .24;
        player.current.dataset.pose = enteringDoor ? String(Math.floor((ending.elapsed - .24) / .225) % 2 * 2) : !s.grounded ? "4" : direction ? String(Math.floor(s.time * 9) % 4) : "1";
        const travelled=Math.abs(s.x-lastPoseX),walking=s.grounded&&travelled>.02;
        stride+=travelled/104*Math.PI*2;lastPoseX=s.x;
        if(s.grounded&&!wasGrounded)landing=1;
        wasGrounded=s.grounded;landing=Math.max(0,landing-renderDt*4);
        const swing=walking?Math.sin(stride):0,air=!s.grounded,rising=air&&s.vy>80,falling=air&&s.vy< -80;
        // Continuous flight blend and delayed arm swing avoid rigid phase switches.
        const lift=Math.max(0,Math.min(1,s.vy/820)),drop=Math.max(0,Math.min(1,-s.vy/700));
        const armSwing=walking?Math.sin(stride-.3):0;
        const desired={frontLeg:air?-12-12*lift+18*drop:swing*22-landing*8,backLeg:air?12+10*lift-18*drop:-swing*22-landing*8,
          frontArm:air?-35-22*lift+15*drop:-armSwing*24-landing*12,backArm:air?20+12*lift-8*drop:armSwing*24-landing*8,
          frontKnee:air?24+20*lift-18*drop:Math.max(0,-swing)*30+landing*22,backKnee:air?30+20*lift-20*drop:Math.max(0,swing)*30+landing*22,
          frontElbow:air?-26-12*lift:walking?-10-Math.max(0,armSwing)*12:-landing*15,
          backElbow:air?-20-10*lift:walking?-10-Math.max(0,-armSwing)*12:-landing*12,
          bob:reduced.matches?0:(walking?-Math.abs(Math.cos(stride))*.3:0)+landing*.45,
          lean:reduced.matches?0:air?3+lift*3-drop*4:walking?4+Math.sin(stride*2)*.7:landing*7};
        const ease=1-Math.exp(-18*renderDt);
        for(const key of Object.keys(pose) as (keyof typeof pose)[])pose[key]+=(desired[key]-pose[key])*ease;
        limbs['front-leg']?.setAttribute('transform',`rotate(${pose.frontLeg} 11 20.5)`);
        limbs['back-leg']?.setAttribute('transform',`rotate(${pose.backLeg} 15 20.5)`);
        limbs['front-arm']?.setAttribute('transform',`rotate(${pose.frontArm} 9.5 11)`);
        limbs['back-arm']?.setAttribute('transform',`rotate(${pose.backArm} 17 11)`);
        knees.front?.setAttribute('transform',`rotate(${pose.frontKnee} 10.5 25.6)`);
        knees.back?.setAttribute('transform',`rotate(${pose.backKnee} 15.5 25.6)`);
        elbows.front?.setAttribute('transform',`rotate(${pose.frontElbow} 9 15.5)`);
        elbows.back?.setAttribute('transform',`rotate(${pose.backElbow} 17.5 15.5)`);
        upper?.setAttribute('transform',`translate(0 ${pose.bob}) rotate(${pose.lean} 13 21.6)`);
        head?.setAttribute('transform',`rotate(${-pose.lean*.45} 13 9.3)`);
        rig?.setAttribute('transform','translate(0 0)');
        const settling=Math.max(...Object.values(pose).map(Math.abs))>1;
        player.current.dataset.motion=air?(rising?'rising':falling?'falling':'apex'):landing>0?'landing':walking?'walking':settling?'settling':'idle';
        player.current.dataset.x = String(Math.round(s.x)); player.current.dataset.y = String(Math.round(s.y));
      }
      if (viewport.current && width > cameraWidth) {
        const camera=viewport.current;
        const target=Math.max(0,Math.min(width-cameraWidth,s.x-cameraWidth*.38));
        camera.scrollLeft=target;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    const stop = pause;
    const visibility = () => { if (document.hidden) stop(); };
    window.addEventListener("blur", stop);
    document.addEventListener("visibilitychange", visibility);
    const intersection = new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); });
    intersection.observe(root);
    return () => { cancelAnimationFrame(frame); observer.disconnect(); intersection.disconnect(); window.removeEventListener("blur", stop); document.removeEventListener("visibilitychange", visibility); };
  }, [playing, pause, lift]);

  useEffect(() => {
    const view=viewport.current, course=scene.current;
    if(!view||!course)return;
    const measure=()=>setCanPan(course.scrollWidth>view.clientWidth+1);
    const observer=new ResizeObserver(measure);observer.observe(view);observer.observe(course);measure();
    return()=>observer.disconnect();
  }, []);
  const pan=(direction:number)=>{pause();const view=viewport.current;if(view)view.scrollBy({left:direction*view.clientWidth*.7,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});};

  const gameControls = <div className={styles.controls}>
      <button disabled={!!exit || exploring} onClick={playing ? pause : start}>{playing ? "Pause level" : <ScrambleReveal text="Play level" />}</button>

      {canPan && <span role="group" className={styles.panControls} aria-label="Look around the level"><button onClick={()=>pan(-1)} aria-label="Scroll level left">←</button><button onClick={()=>pan(1)} aria-label="Scroll level right">→</button></span>}
      <details className={styles.extraControls}><summary aria-label="More level controls">•••</summary><div><SceneryToggle /><button ref={exploreButton} onClick={event => {
        pause();
        const menu = event.currentTarget.closest("details");
        if (menu) menu.open = false;
        setExploring(true);
      }}><ScrambleReveal text="Explore this page" /></button></div></details>
      {(playing || coinCount > 0) && <span aria-live="polite">Coins {coinCount}/2</span>}
      <span hidden={!playing && !exit} id="original-level-controls" role="status">{exit ? (exit === "/contact" ? "Entering pipe…" : "Entering castle…") : <ScrambleReveal text="← → / A D move · Space / ↑ / W jump · ↓ / S enter pipe · Esc pause" />}</span>
    </div>;
  return <div className={styles.level} onBlur={event => {
    if (playing && !event.currentTarget.contains(event.relatedTarget) && !controlsTarget?.contains(event.relatedTarget)) pause();
  }}>
    {controlsTarget && createPortal(gameControls, controlsTarget)}
    {/* Keep the pad reachable via Shift+Tab while the level is running. */}
    <div role="group" className={styles.touch} hidden={!playing} aria-label="Touch game controls"
      onKeyDown={event => {
        if (event.key === "Escape") { pause(); viewport.current?.focus({ preventScroll: true }); }
      }}
      onKeyUp={event => lift(event.code)}>
      {[["ArrowLeft","Move left","←"],["ArrowRight","Move right","→"],["Space","Jump","Jump"],["ArrowDown","Enter pipe","↓"]].map(([code,label,text]) => <button key={code} aria-label={label} disabled={!playing}
        onClick={event => { if (event.detail === 0) inputs.current.tap(code, press); }}
        onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); press(code, "pointer:" + event.pointerId); }}
        onPointerUp={event => lift("pointer:" + event.pointerId)}
        onPointerCancel={event => lift("pointer:" + event.pointerId)}
        onLostPointerCapture={event => lift("pointer:" + event.pointerId)}>{text}</button>)}
    </div>
    <div ref={viewport} className={styles.scene} data-playing={playing} tabIndex={0} role="group" aria-label="Original Mario level" aria-describedby="original-level-controls"
      onKeyDown={event => { if (event.target !== event.currentTarget) return; if (event.code === "Escape") { pause(); return; } if (playing && bindings[event.code]) { event.preventDefault(); if (!event.repeat) press(event.code); } }}
      onKeyUp={event => { if (playing && bindings[event.code]) { event.preventDefault(); lift(event.code); } }}>
      {/* Let the browser scroll to focused scenery without the camera snapping back to the player. */}
      <div ref={scene} className={styles.course} onFocus={playing ? pause : undefined}>
      <RetroOverworld />
      <OnePieceEasterEgg kind="nami" />
      <div className={styles.blocks}>
        <div className={styles.secondBlocks}>
          <Block size={36} type="empty" />
          <Block size={36} type="question" skills={developmentSkills} />
          <Block size={36} type="empty" />
          <Block size={36} type="question" skills={toolingSkills} />
          <Block size={36} type="empty" />
        </div>
      </div>
      <Platforms collected={collected.current} />
      <div className="absolute bottom-0 w-full"><Ground /></div>
      <WarpPipeLink href="/contact" label="Contact" className={`runner-obstacle ${styles.pipe}`} />
      <a href="/player-stats" aria-label="Player stats — about Quintin Vizza" title="View player stats" ref={player} data-exit={exit ?? undefined} className={`level-runner ${styles.player}`} data-pose="1" data-x="20" data-y="0">
        <PlayerSprite rigged />
        <span className={styles.greeting}><GreetingSprite /></span>
        {!playing && !exploring && !exit && <>
          <span className={styles.invite} aria-hidden="true">Pick me!</span>
        </>}
      </a>
      <div className="pointer-events-none absolute inset-0 z-[45]"><Staircase /><EndScene /></div>
      </div>
    </div>
    {exploring && <PortfolioWalk onExit={exitExploration} />}
  </div>;
}
