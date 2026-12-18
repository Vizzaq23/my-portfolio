import { useState, useRef, useEffect, type CSSProperties } from 'react';
import { ArrowLeft, Plus, Rotate3D, Undo2 } from 'lucide-react';
import { BuildIcon, WaterTitle, Range, External, useDetailReturn, type ChapterProps } from './chapters';
const parts = [
  {
    title: 'Panels',
    name: 'Side panel',
    copy: 'I modeled the cabinet in Fusion 360 and cut the panels with a CNC router and a laser cutter.',
  },
  {
    title: 'Controls',
    name: 'Control deck',
    copy: 'I wired each joystick and button, then mapped the controls for both players.',
  },
  {
    title: 'Interface',
    name: 'Display',
    copy: 'I configured one menu so either player can choose games across multiple systems.',
  },
];

export function About({ journey }: ChapterProps) {
  const inspector = useDetailReturn(journey.inspecting, '.intro a');
  const [bio, showBio] = useState(false);
  const bioButton = useRef<HTMLButtonElement>(null);
  const [rotation, setRotation] = useState(6);
  const [pieces, setPieces] = useState(100);
  const [part, selectPart] = useState(0);
  const slots = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; id: number } | null>(null);
  const move = (angle: number) => {
    const deg = Math.round(Math.min(90, Math.max(-90, angle)));
    setRotation(deg);
    journey.setObject({ rotate: (deg * Math.PI) / 180 });
  };
  const separate = (amount: number) => {
    setPieces(amount);
    journey.setObject({ part: amount / 100 });
  };
  const choose = (idx: number) => {
    selectPart(idx);
    journey.setObject({ focus: idx });
    move([6, -9, -25][idx]);
    separate([100, 84, 63][idx]);
  };
  const enter = () => {
    journey.showParts(true);
    choose(0);
  };
  useEffect(() => {
    if (journey.inspecting && journey.available === 'ready')
      document.getElementById('inspect-title')?.focus({ preventScroll: true });
  }, [journey.inspecting, journey.available]);
  if (journey.inspecting && journey.available === 'ready')
    return (
      <>
        <div className="detail appear">
          <button className="back" aria-label="Back to About me" onClick={() => journey.showParts(false)}>
            <ArrowLeft size={17} />
            <span>About me</span>
          </button>
          <h1 id="inspect-title" tabIndex={-1}>
            Inside the cabinet
          </h1>
          <div className="parts">
            <div
              className="part-tabs"
              role="tablist"
              ref={slots}
              aria-label="Cabinet parts"
              data-local-input=""
              style={{ '--chosen': part } as CSSProperties}
              onKeyDown={(e) => {
                const n = { ArrowRight: (part + 1) % 3, ArrowLeft: (part + 2) % 3, Home: 0, End: 2 }[
                  e.key
                ];
                if (n === undefined) return;
                e.preventDefault();
                choose(n);
                slots.current?.querySelectorAll('button')[n].focus({ preventScroll: true });
              }}
            >
              {parts.map(({ title }, i) => (
                <button
                  key={title}
                  type="button"
                  role="tab"
                  aria-selected={part === i}
                  aria-controls="part-notes"
                  id={'part-' + i}
                  tabIndex={part === i ? 0 : -1}
                  onClick={() => choose(i)}
                >
                  {title}
                </button>
              ))}
            </div>
            <div role="tabpanel" id="part-notes" aria-labelledby={'part-' + part} tabIndex={0}>
              <p key={part} className="story">
                {parts[part].copy}
              </p>
            </div>
          </div>
          <div className="sliders">
            <label style={{ '--layer-gap': (pieces * .025) + 'px' } as CSSProperties}>
              <span>
                <BuildIcon />
                <span>
                  Separate<span className="roomy"> parts</span>
                </span>
              </span>
              <output aria-hidden="true">{pieces}%</output>
              <Range
                label="Separate cabinet parts"
                max={100}
                value={pieces}
                description={pieces + ' percent'}
                change={separate}
              />
            </label>
            <label style={{ '--yaw': rotation * .58 + 'deg' } as CSSProperties}>
              <span>
                <Rotate3D size={20} />
                Rotate
              </span>
              <output aria-hidden="true">{rotation}°</output>
              <Range
                label="Rotate cabinet"
                min={-90}
                max={90}
                value={rotation}
                description={rotation + ' degrees'}
                change={move}
              />
            </label>
          </div>
          <div className="actions">
            <External to="/projects/arcade">See the real cabinet</External>
            <button
              className="reset"
              onClick={() => {
                move(0);
                separate(0);
              }}
            >
              <Undo2 size={15} />
              Reset
            </button>
          </div>
        </div>
        <div
          className="turntable"
          aria-hidden="true"
          onPointerDown={(e) => {
            if (!e.isPrimary || e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            drag.current = { x: e.clientX, from: rotation, id: e.pointerId };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d || d.id !== e.pointerId) return;
            move(d.from + ((e.clientX - d.x) / Math.min(440, innerWidth * 0.82)) * 174);
          }}
          onLostPointerCapture={() => {
            drag.current = null;
          }}
        />
        <div aria-hidden="true" className="pin" ref={journey.marker} data-piece={part}>
          <i key={part} />
          <b />
          <span key={part}>{parts[part].name}</span>
        </div>
      </>
    );
  return (
    <div className="intro appear caption" onKeyDown={(event) => {
      if (bio && event.key === 'Escape') {
        showBio(false);
        bioButton.current?.focus({ preventScroll: true });
      }
    }}>
      <WaterTitle>Quintin Vizza</WaterTitle>
      <p className="role">Software engineer · New York</p>
      <p className="story" id="about-note" aria-live="polite" aria-atomic="true">
        {bio
          ? <>I’m a Sacred Heart grad and card collector. I built <a tabIndex={0} href="/projects/tcg-shelf">TCG Shelf</a> to track card prices.</>
          : 'I designed this cabinet in Fusion 360, wired it, then rebuilt it in React and Three.js.'}
      </p>
      <div className="actions">
        {journey.available !== 'fallback' && (
          <button ref={inspector} className="primary inspect-action" aria-label="Inside the cabinet" aria-busy={journey.inspecting} onClick={enter}>
            <BuildIcon />
            {journey.inspecting ? 'Loading…' : <span>Inside<span className="cabinet-long"> the cabinet</span></span>}
          </button>
        )}
        <External to="/projects/arcade">
          {journey.available === 'fallback' ? 'See the arcade cabinet' : 'Case study'}
        </External>
        <button ref={bioButton} type="button" className="external biography enhanced-only"
          aria-controls="about-note" aria-pressed={bio} onClick={() => showBio(!bio)}>
          Bio <Plus size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
