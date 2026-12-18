import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { ballsPerGame, letters, type Match, type Control, type Readout } from './match';
import type { Journey } from './useJourney';
import { cabinetSound } from './sound';
import { drawRink } from './flatRink';

const format=(score:number)=>score.toLocaleString('en-US');
const bestKey='qv.pioneers.best.v1';
const keys: Record<string, Control> = {
  ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', Space:'launch', ArrowDown:'launch'
};
function readBest(){
  try { const n=Number(localStorage.getItem(bestKey)); return Number.isSafeInteger(n)&&n>0 ? n : 0; }
  catch { return 0; }
}
function label(state:Readout) {
  if(state.paused) return 'Game paused';
  if(state.phase==='ready') return 'Hold to launch';
  if(state.phase==='charging') return 'Release to launch';
  if(state.phase==='drained') return state.ball===ballsPerGame ? 'Last ball' : 'Next ball';
  if(state.phase==='over') return 'Game over';
  if(!state.event) return '';
  const what=state.event==='jackpot'?'Jackpot':state.event==='goal'?'Goal':state.event==='bumper'?'Bumper':'Target';
  return what+' +'+format(state.award);
}

function Rules({lit}:{lit:number}) {
  return <div className="house-rules" role="group" aria-label="Scoring">
    <dl>
      <div><dt><i className="goal-icon" aria-hidden="true" />Goal</dt><dd>2,000</dd></div>
      <div><dt><i className="pop-icon" aria-hidden="true" />Bumper</dt><dd>500</dd></div>
      <div><dt><i className="target-icon" aria-hidden="true" />Target</dt><dd>100</dd></div>
    </dl>
    <div className="marquee" role="img" aria-label={lit+' of 7 PIONEER letters lit'}>
      {[...letters].map((letter,i)=><span aria-hidden="true" key={i} data-lit={i<lit}>{letter}</span>)}
    </div>
    <p>Seven goals earn 10,000 extra points.</p>
  </div>;
}

export function PlayTable({game,journey}:{game:Match; journey:Journey}) {
  const modal=useRef<HTMLDialogElement>(null), flat=useRef<HTMLCanvasElement>(null);
  const launch=useRef<HTMLButtonElement>(null), resume=useRef<HTMLButtonElement>(null);
  const sound=useRef<ReturnType<typeof cabinetSound>|null>(null);
  const [audio,setAudio]=useState<'off'|'on'|'unavailable'>(()=>
    typeof AudioContext==='function' ? 'off' : 'unavailable'
  );
  const [state,update]=useState(()=>game.view());
  const [best,setBest]=useState(readBest);
  const {leave,replay,redraw,available}=journey;
  const finish=state.phase==='over';
  const serving=state.phase==='ready'||state.phase==='charging';
  const overlay=finish || state.paused;
  const held=useRef(new Map<string,Control>());
  const [down,setDown]=useState<Control[]>([]);
  const input=(source:string,key:Control|null,cancelled=false)=>{
    const hands=held.current;
    const before=hands.get(source);
    if((before??null)===key || (key&&(game.paused||game.phase==='over')))return;
    hands.delete(source);
    if(before && ![...hands.values()].includes(before)){
      if(cancelled && before==='launch') game.cancelLaunch();
      else game.input(before,false);
    }
    if(key) {
      if(![...hands.values()].includes(key))game.input(key,true);
      hands.set(source,key);
    }
    setDown([...hands.values()]);
    redraw();
  };
  const pause=()=>{
    held.current.clear();setDown([]);
    game.setPaused(!game.paused);
    redraw();
  };
  const toggleSound=()=>{
    // Return keyboard control to the table after using the sound switch.
    if(!overlay) modal.current?.focus({preventScroll:true});
    if(sound.current) {
      sound.current.dispose();sound.current=null;setAudio('off');
      return;
    }
    try {
      const bank=sound.current=cabinetSound();
      bank.start().then(()=>{
        if(sound.current===bank){bank.play('target');setAudio('on');}
      }).catch(()=>{ if(sound.current===bank){bank.dispose();sound.current=null;setAudio('unavailable');} });
    }catch{setAudio('unavailable');}
  };
  useLayoutEffect(()=>{
    const el=modal.current!;
    el.showModal();
    return ()=>{el.close();sound.current?.dispose();sound.current=null;};
  },[]);
  useLayoutEffect(()=>{
    update(game.view());
    const hands=held.current;
    hands.clear();setDown([]);
    game.sound=cue=>sound.current?.play(cue);
    game.onChange=s=>{
      update(s);
      if(s.phase==='over'){hands.clear();setDown([]);}
      if(s.score>0)setBest(old=>Math.max(old,s.score));
    };
    const stop=()=>{
      hands.clear();setDown([]);
      if(game.phase==='ready'||game.phase==='charging')game.releaseAll();
      else game.setPaused(true);
      redraw();
    };
    const visibility=()=>{ if(document.hidden)stop(); };
    window.addEventListener('blur',stop);
    document.addEventListener('visibilitychange',visibility);
    return ()=>{
      hands.clear();
      window.removeEventListener('blur',stop);
      document.removeEventListener('visibilitychange',visibility);
      game.onChange=undefined;game.sound=undefined;
      game.releaseAll();
    };
  },[game,redraw]);
  useLayoutEffect(()=>{
    const board=flat.current;
    // A usable rink must be present from the first frame, even during a slow
    // model load, WebGL context loss or a failed request for the Cycles plate.
    const plate=board ? new Image() : undefined;
    if(board && plate){
      plate.onload=()=>{
        board.style.backgroundImage='url("/cave/assets/rink.webp")';
        board.dataset.plate='loaded';
        drawRink(board,game);
      };
      plate.src='/cave/assets/rink.webp';
    }
    const frame=(m:Match)=>{
      if(launch.current)launch.current.style.setProperty('--power',String(m.charge));
      if(flat.current)drawRink(flat.current,m);
    };
    game.onFrame=frame;
    frame(game);
    return ()=>{game.onFrame=undefined;if(plate)plate.onload=null;};
  },[game,available]);
  useLayoutEffect(()=>{
    // The focused launcher disappears on release. Without this handoff the
    // next key can go to the document instead of the cabinet.
    (overlay ? resume.current : modal.current)?.focus({preventScroll:true});
  },[overlay,game,serving]);
  useEffect(()=>{
    if(best>readBest())try {localStorage.setItem(bestKey,String(best));} catch {}
  },[best]);
  const pad=(control:Control)=>({
    onPointerDown:(e:React.PointerEvent<HTMLButtonElement>)=>{
      if(e.button!==0)return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      input('p'+e.pointerId,control);
    },
    onPointerUp:(e:React.PointerEvent<HTMLButtonElement>)=>input('p'+e.pointerId,null),
    onPointerCancel:(e:React.PointerEvent<HTMLButtonElement>)=>input('p'+e.pointerId,null,true),
    onLostPointerCapture:(e:React.PointerEvent<HTMLButtonElement>)=>input('p'+e.pointerId,null,true),
    onContextMenu:(e:React.MouseEvent)=>e.preventDefault(),
    onClick:(e:React.MouseEvent)=>{
      // Switch controls, assistive clicks and Enter generate no pointer events.
      if(e.detail===0){input('assist',control);input('assist',null);}
    },
    'data-down':down.includes(control)
  });
  const flipper=(side:'left'|'right')=>{
    const left=side==='left', name=left?'Left':'Right', Icon=left?ArrowLeft:ArrowRight;
    return <button {...pad(side)} className={'flipper '+side} aria-label={name+' flipper'}
      aria-keyshortcuts={left?'ArrowLeft A':'ArrowRight D'}>
      <kbd><Icon aria-hidden="true" size={18}/></kbd>
      <span>{name} <span className="long-word">flipper</span></span>
    </button>;
  };
  const message=label(state);
  return <dialog ref={modal} className="play-table" aria-label="Pioneer Arena pinball" aria-describedby="rules-help"
    data-phase={state.phase} data-interrupted={overlay} data-world={available}
    onCancel={e=>{e.preventDefault(); leave();}}
    onKeyDown={e=>{
      if(e.metaKey||e.altKey||e.ctrlKey)return;
      if(e.code==='Escape'){e.preventDefault();if(!e.repeat)leave();return;}
      if(e.code==='KeyP' && !finish){e.preventDefault();if(!e.repeat)pause();return;}
      const key=keys[e.code];
      if(!key || overlay)return;
      if(e.code==='Space' && e.target instanceof HTMLButtonElement && !e.target.classList.contains('launch-ball'))return;
      e.preventDefault();
      if(!e.repeat)input(e.code,key);
    }}
    onKeyUp={e=>{
      if(held.current.has(e.code)){e.preventDefault();input(e.code,null);}
    }}>
    <p className="sr" id="rules-help">Hold Space and release to launch. Use the arrow keys or A and D to flip. Press P to pause and see scoring. Escape returns to the cave.</p>
    {available!=='ready' && <canvas className="flat-rink" width="900" height="1350" ref={flat} aria-hidden="true" />}
    <div className="table-header">
      <button className="step-back" onClick={leave} aria-label="Step back" aria-keyshortcuts="Escape">
        <ChevronLeft size={19}/><span>Step back</span>
      </button>
      <div className="table-options">
        <button className="round-control" aria-label={audio==='on'?'Mute sound':audio==='off'?'Turn on sound':'Sound unavailable'}
          title={audio==='unavailable'?'Sound unavailable in this browser':undefined}
          disabled={audio==='unavailable'} onClick={toggleSound}>
          {audio==='on'?<Volume2 size={19}/>:<VolumeX size={19}/>}
        </button>
        {!overlay && <button className="round-control" aria-label="Pause game" title="Pause and see scoring (P)" aria-keyshortcuts="P" onClick={pause}>
          <Pause size={17} fill="currentColor" /></button>}
      </div>
    </div>
    <div className="arena-score" role="group" aria-label="Score">
      <strong>{format(state.score)}</strong>
      <div className="ball-count"><i key={state.ball} aria-hidden="true"/>Ball {state.ball} <span>/ {ballsPerGame}</span></div>
      <div className="record"><span>Best</span> {format(best)}</div>
    </div>
    <div role="status" className="sr" aria-atomic="true">{message || 'Ball in play'}. Ball {state.ball} of {ballsPerGame}. Score {format(state.score)}. {state.lit} of 7 letters lit.</div>
    {!overlay && <div className="play-zones" aria-hidden="true"
        onPointerDown={e=>{
          if(e.button!==0)return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          input('p'+e.pointerId,e.clientX<innerWidth/2?'left':'right');
        }}
        onLostPointerCapture={e=>input('p'+e.pointerId,null)}
        onPointerCancel={e=>input('p'+e.pointerId,null)}
        onPointerUp={e=>input('p'+e.pointerId,null)}
        onContextMenu={e=>e.preventDefault()} />}
      <div className="play-controls" inert={overlay}>
        {flipper('left')}
        {serving ?
          <button ref={launch} className="launch-ball" {...pad('launch')} aria-keyshortcuts="Space ArrowDown">
            <kbd aria-hidden="true">Space</kbd><span>{message}</span><i aria-hidden="true"/>
          </button> :
          <div key={state.sequence+'-'+state.phase} className="shot-result">{message}</div>}
        {flipper('right')}
      </div>
    {overlay && <div className="intermission">
      <div className="pause-content">
        <h2>{finish?'Game over':'Paused'}</h2>
        <div className="round-total">{format(state.score)} <span>points</span></div>
        {!finish && <Rules lit={state.lit}/>}
        {finish && best>0 && (best===state.score ?
          <p className="round-record">
            <svg width="18" height="16" viewBox="0 0 18 16" shapeRendering="crispEdges" aria-hidden="true">
              <path fill="currentColor" fillRule="evenodd" d="M4 0h10v2h4v5h-2v2h-4v1h-2v3h3v1h1v2H4v-2h1v-1h3v-3H6V9H2V7H0V2h4zM2 4v2h1v1h2V6H4V4zm14 0h-2v2h-1v1h2V6h1z"/>
              <path fill="var(--paper)" d="M6 2h2v4H6z"/>
            </svg>
            Personal best
          </p> : <p>Best score <strong>{format(best)}</strong></p>)}
        <button className="primary" ref={resume} onClick={finish?replay:pause}>
          {finish?<RotateCcw size={17}/>:<Play size={17} fill="currentColor"/>}
          {finish?'Play again':'Resume game'}
        </button>
        <button className="back-to-cave" onClick={leave}>Back to the cave</button>
      </div>
    </div>}
  </dialog>;
}
