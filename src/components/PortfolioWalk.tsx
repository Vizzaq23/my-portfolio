"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { HeldActions } from "@/lib/held-actions";
import { PlayerSprite } from "./HeroIdleSprite";
import { jumpWalker, stepWalker, type Walker } from "@/lib/portfolio-physics";
import { PortfolioContent, smashTarget, type ContentSurface } from "@/lib/portfolio-content";
import styles from "./portfolio-walk.module.css";

const jumpCodes = new Set(['Space','ArrowUp','KeyW']);
const keys = new Set(['ArrowLeft','ArrowRight','KeyA','KeyD','Space','ArrowUp','KeyW','ArrowDown','KeyS','KeyR','KeyX']);

/** An opt-in document-coordinate layer. It never intercepts clicks on the portfolio. */
export default function PortfolioWalk({ onExit }: { onExit: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const sprite = useRef<HTMLDivElement>(null);
  const lines = useRef<HTMLCanvasElement>(null);
  const input = useRef(new HeldActions());
  const press = useRef<(code: string, source: string) => void>(() => {});
  const release = useRef<(source: string) => void>(() => {});
  const refresh = useRef<() => void>(() => {});
  const pausedRef = useRef(false);
  const showRef = useRef(false);
  const travelRef = useRef<() => void>(() => {});
  const restoreRef = useRef<() => void>(() => {});
  const [broken, setBroken] = useState(0);
  const [paused, setPaused] = useState(false);
  const [show, setShow] = useState(false);
  const [count, setCount] = useState(0);
  const [letters, setLetters] = useState(true);

  const pause = (value: boolean, focusWorld = true) => {
    pausedRef.current = value;
    input.current.clear();
    setPaused(value);
    if (!value && focusWorld) root.current?.focus({preventScroll:true});
    refresh.current();
  };

  useEffect(() => {
    const main = document.querySelector('main');
    if (!main || !sprite.current || !lines.current) return;
    const canvas = lines.current;
    const context = canvas.getContext('2d');
    const actor = sprite.current;
    const heldInputs = input.current;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const s: Walker = {x:30,y:0,vy:0,grounded:false,jumps:0,support:null};
    let surfaces: ContentSurface[] = [];
    const content = new PortfolioContent(main);
    setLetters(content.supportsLetters);
    const fragments: {x:number;y:number;vx:number;vy:number;life:number;glyph?:string;color:string}[] = [];
    let facing = 1, direction = 0, lastSmash = 0;
    let floor = 0, width = 0, header = 80, dockHeight = 100;
    let frame = 0, previous = 0, accumulator = 0, measuredAt = -1000, dropUntil = 0, poseTime = 0;
    let lastSupport: number | null = null;
    document.documentElement.dataset.portfolioWalking = 'true';
    const measure = () => {
      width = document.documentElement.clientWidth;
      floor = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - parseFloat(getComputedStyle(document.body).paddingBottom) - 8;
      header = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 80;
      dockHeight = root.current?.querySelector(`.${styles.dock}`)?.getBoundingClientRect().height ?? 100;
      surfaces = content.measure(width);
      setCount(surfaces.length);
      s.x = Math.max(0,Math.min(width-28,s.x));
      canvas.width = innerWidth;
      canvas.height = innerHeight;
    };
    const cameraHeight = () => Math.min(innerHeight * .55, innerHeight - dockHeight - 44);
    const travel = () => {
      const title = content.supportsLetters ? main.querySelector('[data-walk-start]') : null;
      const ground = main.querySelector('#top .level-ground');
      const center = (target: Element | null) => {
        const y = (target?.getBoundingClientRect().top ?? 0) + scrollY;
        window.scrollTo({ top: Math.max(0, y - cameraHeight()), behavior: 'instant' });
        measure(); // Letter geometry is limited to the visible part of the page.
      };
      center(title ?? ground);
      const letter = title && surfaces.find(b => b.kind === 'letter' && title.contains(b.element));
      if (title && !letter) center(ground);
      const start = letter || surfaces.find(b => b.element === ground);
      // Stand on the edge of the first intact letter, clear of the name above it.
      s.x = Math.max(0, Math.min(width - 28, (start?.left ?? 0) + (letter ? -20 : 20)));
      s.y = start?.top ?? 100;
      s.vy = 0; s.jumps = 0; s.grounded = true; s.support = start?.id ?? null;
      direction = 0; facing = 1; dropUntil = 0;
      actor.dataset.facing = '1';
      pause(false);
    };
    const shatter = (target: ContentSurface) => {
      if(!content.break(target)) return;
      setBroken(value=>value+1);
      if(!motion.matches) for(let i=0;i<(target.kind==='letter'?3:12);i++) fragments.push({
        x:(target.left+target.right)/2,y:target.top,vx:(i%3-1)*90,vy:-100-(i%4)*30,
        life:.6,glyph:i===0?target.glyph:undefined,color:target.color ?? '#f5ce65',
      });
      // Remove broken parent cards and their descendant surfaces immediately.
      surfaces=surfaces.filter(b=>b.id!==target.id && !b.element.closest('[data-walk-broken]'));
      measuredAt=-1000;
    };
    restoreRef.current=()=>{content.restore();fragments.length=0;setBroken(0);measure();pause(false);};
    travelRef.current = travel;
    travel();

    press.current = (code, source) => {
      if (!heldInputs.press(source, jumpCodes.has(code) ? 'jump' : code)) return;
      if (code === 'KeyX') {
        const target = smashTarget(s, surfaces, facing);
        if (target) shatter(target);
        lastSmash = performance.now();
      }
      if (jumpCodes.has(code)) jumpWalker(s);
      if (['ArrowDown','KeyS'].includes(code) && !surfaces.find(b => b.id === s.support)?.solid) {
        dropUntil = performance.now() + 260; s.y += 2; s.vy = 90; s.grounded = false;
      }
      if (code === 'KeyR') travel();
    };
    release.current = source => {
      if (heldInputs.release(source) === 'jump' && s.vy < 0) s.vy *= .55;
    };
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Escape') { e.preventDefault(); onExit(); return; }
      if (e.target !== root.current || e.metaKey || e.altKey || e.ctrlKey) return;
      if (!keys.has(e.code) || pausedRef.current) return;
      e.preventDefault();
      if (!e.repeat) press.current(e.code, e.code);
    };
    const up = (e: KeyboardEvent) => release.current(e.code);
    const stop = () => pause(true);
    const hidden = () => { if (document.hidden) stop(); };
    const interact = (e: Event) => {
      if (!(e.target instanceof Element) || e.target.closest('[data-portfolio-walk]')) return;
      stop();
    };
    const resized = () => {
      content.restore(); fragments.length=0; setBroken(0);
      showRef.current=false; setShow(false);
      measuredAt = -1000; stop();
    };
    const tick = (now: number) => {
      frame = 0;
      const elapsed = previous ? Math.min((now-previous)/1000,.05) : 0;
      previous = now;
      if (now-measuredAt > 250) { measure(); measuredAt = now; }
      if (!pausedRef.current) {
        if(input.current.has('KeyX') && now-lastSmash>130) {
          const target=smashTarget(s,surfaces,facing);
          if(target) shatter(target);
          lastSmash=now;
        }
        accumulator += elapsed;
        while (accumulator >= 1/120) {
          direction = Number(heldInputs.has('ArrowRight') || heldInputs.has('KeyD')) - Number(heldInputs.has('ArrowLeft') || heldInputs.has('KeyA'));
          if (direction) facing = direction;
          const dropping = input.current.has('ArrowDown') || input.current.has('KeyS');
          if(s.vy<0) {
            const head=s.y-58, nextHead=head+s.vy/120;
            const hit=surfaces.find(b=>b.kind==='letter' && s.x+28>b.left && s.x<b.right && head>=b.bottom-.5 && nextHead<=b.bottom);
            if(hit) shatter(hit);
          }
          stepWalker(s,surfaces,direction,1/120,width,floor,dropping || now<dropUntil);
          heldInputs.advanceTaps(release.current);
          accumulator -= 1/120;
        }
        poseTime += elapsed;
        // Keep the player below the fixed navigation and above the control dock.
        const screenFeet = s.y-scrollY;
        if (screenFeet < header+100 || screenFeet > innerHeight-dockHeight-36) {
          const target = Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,s.y-cameraHeight()));
          window.scrollTo({top:motion.matches?target:scrollY+(target-scrollY)*.16,behavior:'instant'});
        }
      } else { accumulator = 0; direction = 0; }
      if (direction) actor.dataset.facing = direction < 0 ? '-1' : '1';
      actor.style.transform = `translate3d(${Math.round(s.x-10-scrollX)}px,${Math.round(s.y-64-scrollY)}px,0)`;
      actor.dataset.pose = !s.grounded ? '4' : direction && !pausedRef.current ? String(Math.floor(poseTime*9)%4) : '1';
      actor.dataset.x = String(Math.round(s.x)); actor.dataset.y = String(Math.round(s.y));
      actor.dataset.grounded = String(s.grounded);
      actor.dataset.jumps = String(s.jumps);
      if (s.support !== lastSupport) {
        const support=surfaces.find(b=>b.id===s.support);
        actor.dataset.surface = support?.kind ?? (s.support===null?'air':'floor');
        actor.dataset.glyph = support?.glyph ?? '';
        lastSupport = s.support;
      }
      if (context) {
        context.clearRect(0,0,canvas.width,canvas.height);
        for(let i=fragments.length-1;i>=0;i--) {
          const bit=fragments[i];
          if(!pausedRef.current){bit.life-=elapsed;bit.vy+=650*elapsed;bit.x+=bit.vx*elapsed;bit.y+=bit.vy*elapsed;}
          if(bit.life<=0){fragments.splice(i,1);continue;}
          context.globalAlpha=Math.min(1,bit.life*3);context.fillStyle=bit.color;
          if(bit.glyph){context.font='bold 16px monospace';context.fillText(bit.glyph,bit.x-scrollX,bit.y-scrollY);}
          else context.fillRect(bit.x-scrollX,bit.y-scrollY,4,4);
        }
        context.globalAlpha=1;
        if (showRef.current) {
          context.lineWidth = 2;
          for (const b of surfaces) {
            const y = Math.round(b.top-scrollY);
            if (y<header || y>innerHeight) continue;
            context.strokeStyle = b.solid ? '#f6aa55bb' : '#ffe07888';
            context.beginPath(); context.moveTo(b.left,y); context.lineTo(b.right,y); context.stroke();
          }
        }
      }
      if (!pausedRef.current) frame = requestAnimationFrame(tick);
    };
    refresh.current = () => {
      previous = 0;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    refresh.current();
    window.addEventListener('keydown',down);
    window.addEventListener('keyup',up);
    window.addEventListener('blur',stop);
    window.addEventListener('resize',resized);
    window.addEventListener('wheel',stop,{passive:true});
    document.addEventListener('pointerdown',interact);
    document.addEventListener('focusin',interact);
    document.addEventListener('visibilitychange',hidden);
    return () => {
      refresh.current = () => {};
      cancelAnimationFrame(frame);
      heldInputs.clear();
      content.destroy();
      delete document.documentElement.dataset.portfolioWalking;
      window.removeEventListener('keydown',down); window.removeEventListener('keyup',up);
      window.removeEventListener('blur',stop); window.removeEventListener('resize',resized);
      window.removeEventListener('wheel',stop);
      document.removeEventListener('pointerdown',interact); document.removeEventListener('focusin',interact); document.removeEventListener('visibilitychange',hidden);
    };
  }, [onExit]);

  return createPortal(<div ref={root} className={styles.world} data-portfolio-walk="" tabIndex={-1} role="region" aria-label="Explore the home page" aria-describedby="walk-help">
    <style>{`::highlight(portfolio-break) { color: transparent; text-shadow: none; }`}</style>
    <canvas ref={lines} className={styles.lines} aria-hidden="true" />
    <div ref={sprite} className={`level-runner ${styles.actor}`} data-pose="1" data-facing="1" aria-hidden="true"><PlayerSprite /></div>
    <div className={styles.dock}>
      <div className={styles.toolbar}>
        <strong>Explore this page</strong>
        <button onClick={() => travelRef.current()}>Reset position</button>
        <button onClick={()=>pause(!paused)}>{paused?'Resume':'Pause'}</button>
        <button aria-pressed={show} onClick={()=>{
          showRef.current=!show;setShow(!show);
          if(!pausedRef.current)root.current?.focus({preventScroll:true});
          refresh.current();
        }}>Surfaces {show?'on':'off'}</button>
        <button onClick={()=>restoreRef.current()}>Restore page</button>
        <button onClick={onExit}>Exit exploration</button>
      </div>
      <p id="walk-help">← → / A D move · Space / ↑ jump twice before landing · X smash · ↓ drop · Esc exit · {broken} broken · {count} surfaces
        {!letters && " · Letter effects unavailable in this browser."}</p>
      <div role="group" className={styles.touch} aria-label="Page exploration controls">
        {[['ArrowLeft','Move left','←'],['ArrowRight','Move right','→'],['Space','Jump','Jump'],['ArrowDown','Drop through','↓'],['KeyX','Smash','Smash']].map(([code,label,text])=><button key={code} aria-label={label} onPointerDown={e=>{
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          if(pausedRef.current) pause(false);
          root.current?.focus({preventScroll:true});
          press.current(code, 'pointer:' + e.pointerId);
        }}
        onPointerUp={e=>release.current('pointer:' + e.pointerId)}
        onPointerCancel={e=>release.current('pointer:' + e.pointerId)}
        onLostPointerCapture={e=>release.current('pointer:' + e.pointerId)}
        onClick={e=>{
          if(e.detail!==0)return;
          if (pausedRef.current) pause(false, false);
          input.current.tap(code, press.current);
        }}>{text}</button>)}
      </div>
      <span className={styles.status} role="status">{paused?'Exploration paused. Browse normally or resume.':''}</span>
    </div>
  </div>,document.body);
}
