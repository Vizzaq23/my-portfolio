import { paint, type Ink } from './typeRuns';
import { form, ripple, beads } from './rivulets';
import type { Wake } from './wake';

type Label = {
  el: HTMLElement;
  nodes: Text[];
  box: DOMRect;
  ink?: Ink[];
  start: number;
  delay: number;
  duration: number;
  title: boolean;
};

function groupedText(scope: HTMLElement) {
  const groups = new Map<HTMLElement,Text[]>();
  const walk = document.createTreeWalker(scope,NodeFilter.SHOW_TEXT);
  for(let n=walk.nextNode() as Text|null;n;n=walk.nextNode() as Text|null) {
    const parent = n.parentElement;
    if (!parent || !n.data.trim() || parent.closest('.sr,svg,[hidden],[inert],.garden')) continue;
    // Include inline links in their paragraph so a wrapped line gets a single
    // front. A run still retains its own weight, typeface and color.
    const el = parent.closest<HTMLElement>('p,button,h1,h2,a:not(p a),.ball-count,.record,.round-total') ?? parent;
    const list = groups.get(el) ?? [];
    list.push(n);
    groups.set(el,list);
  }
  return groups;
}

// An ink-only layer lets the same input pass above opaque buttons, the nav
// and the dialog. It has no hit area. It sleeps as soon as the last drop lands.
export function waterCopy(root: HTMLElement, wake: Wake, redraw: () => void) {
  const overlay = document.createElement('canvas');
  overlay.className='water-ink';
  overlay.setAttribute('aria-hidden','true');
  overlay.hidden = true;
  const ctx = overlay.getContext('2d');
  const scratch = document.createElement('canvas').getContext('2d');
  const seen = new WeakMap<HTMLElement,string>();
  let labels: Label[] = [];
  let running=false, enabled=false, first=true, ignoreSelection=false;
  const reading = root.querySelector<HTMLElement>('.reading')!;
  const nav = root.querySelector<HTMLElement>('.nav')!;
  const show = (label: Label) => {
    if (label.el.hasAttribute('data-wet')) {
      label.el.removeAttribute('data-wet');
      label.el.style.removeProperty('--cut');
      label.ink=undefined;
    }
  };
  const reset = () => {
    labels.forEach(show);
    labels=[];
    overlay.hidden=true;
    running=false;
  };
  const invalidate = () => { if (enabled) redraw(); };
  function collect(scopes: HTMLElement[], animate: boolean) {
    const previous = new Map(labels.map(label=>[label.el,label]));
    const next: Label[] = [];
    for(const scope of scopes) {
      const dock = scope===nav;
      const game = scope.tagName==='DIALOG';
      for(const [el,nodes] of groupedText(scope)) {
        const box=el.getBoundingClientRect();
        if (box.width<2 || box.height<2 || box.bottom<0 || box.top>innerHeight) continue;
        const text=nodes.map(n=>n.data).join('');
        const prior=seen.get(el);
        const old=previous.get(el);
        const title=el.hasAttribute('data-surface');
        if (el.classList.contains('water-title') && !title) continue;
        const same = old && old.title===title && text===prior;
        if (same && Math.abs(old.box.width-box.width)<.2 && Math.abs(old.box.height-box.height)<.2 &&
          Math.abs(old.box.left-box.left)<.25 && Math.abs(old.box.top-box.top)<.25) {
          old.nodes=nodes;
          next.push(old);
          previous.delete(el);
          continue;
        }
        seen.set(el,text);
        const live = !!el.closest('output,.scrub,.readout,.points,.arena-score,.shot-result,.launch-ball,.copy,.feedback');
        // A score or selected day must update immediately. Only its first
        // arrival uses a short fall. Changes retain the highlight and wake.
        const fall = !title && animate && prior!==text && (!live || prior===undefined);
        const caption=el.closest('.caption');
        const entrance = !!caption && prior===undefined && (!live || el.matches('.copy'));
        const actions = !!el.closest('.actions,.socials,.mailbox');
        const role = !!el.closest('.role');
        // Treat split roles and action rows as one line of falling water.
        // Give the line above time to clear before the next one fills.
        const row = entrance && (actions || role) ? el.closest('.actions,.socials,.mailbox,.role') : null;
        const edge = row?.getBoundingClientRect();
        const across = edge?.width ? Math.max(0,Math.min(1,(box.left-edge.left)/edge.width)) : 0;
        const delay = dock ? 0 : entrance ? (actions?742+across*148:role?355+across*116:534) : 0;
        const duration = entrance ? (actions?532:role?625:733) : game || live ? 225 : dock ? 405 : 460;
        const label: Label={el,nodes,box,start:fall?-1:-2,delay,duration,title};
        if (fall) {
          label.ink=paint(nodes);
          if (!label.ink) label.start=-2;
        }
        next.push(label);
      }
    }
    for(const label of previous.values()) show(label);
    labels=next;
    for(const label of labels) {
      if (label.start===-1) label.el.dataset.wet=label.delay>0?'waiting':'forming';
    }
  }

  let available=false, allowInitial=false, pending=false;
  const sync = () => {
    pending=false;
    if(!available || !ctx || !scratch || !CSS.supports('-webkit-text-fill-color','transparent')) {
      reset();
      enabled=false;
      return;
    }
    const modal = root.querySelector<HTMLDialogElement>('dialog[open]');
    const host = modal ?? root;
    const scopes: HTMLElement[] = modal ? [modal] : [nav];
    if (!modal && root.dataset.travel!=='moving') scopes.push(reading);
    if (overlay.parentElement!==host) {
      reset();
      host.appendChild(overlay);
    }
    const dpr=Math.min(2,devicePixelRatio,Math.sqrt(2600000/(innerWidth*innerHeight)));
    const w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
    if (overlay.width!==w || overlay.height!==h) {
      overlay.width=w;
      overlay.height=h;
      ctx.setTransform(w/innerWidth,0,0,h/innerHeight,0,0);
      reset();
    }
    const animate=first?allowInitial:enabled;
    try {
      collect(scopes,animate);
      enabled=true;
      first=false;
    } catch {
      // An unavailable font bitmap or blocked readback should cost only
      // decoration. Immediately restore the browser's real text.
      reset();
      enabled=false;
    }
  };
  function set(on: boolean, reveal: boolean) {
    available=on;
    allowInitial=reveal;
    sync();
  }
  function draw(sceneTime: number, playing: boolean) {
    if (pending) sync();
    if (!enabled || !ctx || !scratch) return;
    const wall=performance.now();
    const time=playing?wall:sceneTime;
    if (!running && !labels.some(l=>l.start!==-2 || wake.near(l.box,l.title?32:14))) return;
    running=false;
    ctx.clearRect(0,0,innerWidth,innerHeight);
    try {
      for (const label of labels) {
        if (!label.el.isConnected) continue;
        if (label.el.closest('.pin')) {
          // This label rides a rotating cabinet part. Track the projected
          // anchor through its last few frames without re-rasterizing it.
          const next=label.el.getBoundingClientRect();
          for(const row of label.ink ?? []) {
            row.box.x+=next.x-label.box.x;
            row.box.y+=next.y-label.box.y;
          }
          label.box=next;
        }
        if (label.start===-1) label.start=time;
        const elapsed=time-label.start-label.delay;
        // The FE and TCG links share an ink layer with their paragraph.
        // Never mask a keyboard-focused link or split its outline.
        const near = !ignoreSelection && wake.near(label.box, label.title?32:14);
        const focused = (near || label.start!==-2) &&
          (label.el.matches(':focus-visible') || !!label.el.querySelector('a:focus'));
        const touched = near && !focused;
        if (label.start!==-2 && (elapsed>=label.duration || ignoreSelection || focused)) {
          label.start=-2;
        }
        if (label.start===-2 && !touched) { show(label); continue; }
        if (label.title && !touched) continue;
        const rows = label.ink ??= paint(label.nodes);
        if (!rows) { show(label); label.start=-2; continue; }
        running=true;
        if (elapsed<0 && label.start!==-2) continue;
        if (label.el.dataset.wet==='waiting') label.el.dataset.wet='forming';
        // Limit replacement to the crossed part of long lines. Masking
        // preserves hit tests on an inline link, unlike cutting its clip path.
        const local = label.start===-2 && !label.title && label.el.matches('p,.role,.story') &&
          CSS.supports('mask-composite','exclude');
        if (label.start===-2 && !label.title) {
          const state=local?'parted':'wake';
          if (label.el.dataset.wet!==state) label.el.dataset.wet=state;
        }
        if (local) {
          const {left,top,width,height}=label.box;
          const range=Math.max(14,Math.ceil(rows[0].size*.93));
          let x0=width, y0=height, x1=0, y1=0;
          for (const s of wake.strokes) {
            const x=s.x-left, y=s.y-top;
            if (Math.max(x,x-s.dx)<-range || Math.min(x,x-s.dx)>width+range ||
                Math.max(y,y-s.dy)<-range || Math.min(y,y-s.dy)>height+range) continue;
            x0=Math.min(x0,x,x-s.dx); x1=Math.max(x1,x,x-s.dx);
            y0=Math.min(y0,y,y-s.dy); y1=Math.max(y1,y,y-s.dy);
          }
          if (x1<x0 || y1<y0) { show(label);continue; }
          const x=Math.floor(Math.max(0,x0-range)), y=Math.floor(Math.max(0,y0-range));
          const w=Math.ceil(Math.min(width,x1+range))-x, h=Math.ceil(Math.min(height,y1+range))-y;
          const cut=x+'px '+y+'px / '+w+'px '+h+'px';
          if (label.el.style.getPropertyValue('--cut')!==cut) label.el.style.setProperty('--cut',cut);
          ctx.save();
          ctx.beginPath();ctx.rect(left+x,top+y,w,h);ctx.clip();
        }
        for(const ink of rows) {
          if (!label.title) {
            if (label.start!==-2) {
              const x=(ink.box.left-label.box.left)/Math.max(1,label.box.width);
              const y=(ink.box.top-label.box.top)/Math.max(1,label.box.height);
              const offset=Math.min(.28,.28*Math.max(0,x)+.31*Math.max(0,y));
              form(ctx,ink,(elapsed/label.duration-offset)/(1-offset));
            } else {
              if (scratch.canvas.width<ink.image.width) scratch.canvas.width=ink.image.width;
              if (scratch.canvas.height<ink.image.height) scratch.canvas.height=ink.image.height;
              ripple(ctx,ink,wake,wall,scratch);
            }
          }
        }
        if (local) ctx.restore();
        if (touched) for(const ink of rows) beads(ctx,ink,wake,wall,label.title);
      }
      overlay.hidden=!running;
    } catch {
      reset(); enabled=false;
    }
  }
  const queue = () => { pending=true; invalidate(); };
  const updates=new MutationObserver(changes=>{
    if (changes.every(c=>c.target===overlay || (c.type==='childList' && [...c.addedNodes,...c.removedNodes].every(n=>n===overlay)))) return;
    // Measure new labels before paint, including changes with identical dimensions.
    if (available) { sync(); invalidate(); }
  });
  updates.observe(root,{childList:true,subtree:true,characterData:true,attributes:true,
    attributeFilter:['hidden','inert','open','data-testing','data-tight','aria-current','data-rows']});
  const select = () => {
    ignoreSelection=!!document.getSelection()?.toString();
    if (ignoreSelection) { wake.clear(); invalidate(); }
  };
  const scroll = () => { reset(); queue(); };
  reading.addEventListener('scroll',scroll,{passive:true});
  document.addEventListener('selectionchange',select);
  const dispose = () => {
    updates.disconnect();
    reading.removeEventListener('scroll',scroll);
    document.removeEventListener('selectionchange',select);
    reset();
    overlay.remove();
  };
  return {set,draw,dispose,get active(){return running||pending;}};
}
