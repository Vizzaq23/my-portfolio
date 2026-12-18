import { useLayoutEffect, useRef, useState } from 'react';
import { Undo2, Play, Plus } from 'lucide-react';
import { WaterTitle, External, type ChapterProps } from './chapters';
import { scoreSignals } from './bumper';
export function Pinball({ journey }: ChapterProps) {
  const playButton = useRef<HTMLButtonElement>(null);
  const wasPlaying = useRef(false);
  const playing = !!journey.game;
  // Restore focus in the same commit that unhides the room. Waiting for a
  // frame can steal the visitor's next focus or leave it on the page body.
  useLayoutEffect(() => {
    if (wasPlaying.current && !playing) playButton.current?.focus({ preventScroll: true });
    wasPlaying.current = playing;
  }, [playing]);
  const [testing, setTesting] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const [run, setRun] = useState({
    count: 0,
    total: journey.score.current,
    points: 0,
    last: -Infinity,
    feedback: false,
  });
  const [mode, setMode] = useState<'one' | 'two'>('one');
  const switchTo = (next: typeof mode) => {
    if (mode !== next) {
      setMode(next);
      setRun((r) => ({ ...r, feedback: false }));
    }
  };
  const send = () => {
    const now = Math.round(performance.now());
    // Keep only the last accepted event. A second switch pulse is part of the same sample.
    const preceding = Number.isFinite(run.last) ? [{ at: run.last, bumper: 'A' }] : [];
    const sample = [{ at: now, bumper: 'A' }];
    if (mode === 'two') sample.push({ at: now + 120, bumper: 'A' });
    const scored = scoreSignals([...preceding, ...sample]).slice(preceding.length);
    const accepted = scored.find((x) => x.points > 0);
    const points = accepted?.points ?? 0,
      total = run.total + points;
    if (points) journey.strike(total);
    setRun({ count: run.count + 1, total, points, last: accepted?.at ?? run.last, feedback: true });
  };
  const reset = () => {
    setRun({ count: 0, points: 0, total: 0, last: -Infinity, feedback: false });
    journey.strike(0);
  };
  const feedback = !run.feedback
    ? mode === 'two'
      ? 'Two signals, 120 ms apart.'
      : 'One signal scores 500.'
    : run.points === 0
      ? 'Repeat filtered. No points.'
      : mode === 'two'
        ? 'One of two counted. +500'
        : 'Hit counted. +500';
  return (
    <div
      className="pinball appear caption"
      data-testing={testing}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !testing) return;
        event.preventDefault();
        setTesting(false);
        toggle.current?.focus({ preventScroll: true });
      }}
    >
      <WaterTitle>Pinball</WaterTitle>
      <p className="story" id="pinball-note">
        {testing
          ? 'A switch can fire twice on one hit. My code ignores repeats for 300 ms so the score stays accurate.'
          : 'I led software development for our team’s machine. My Python code turns bumper hits into points, lights and sound.'}
      </p>
      <div className="actions">
        <button ref={playButton} className="primary play-pinball" aria-haspopup="dialog" onClick={journey.play}>
          <Play size={17} strokeWidth={2.5} fill="currentColor" aria-hidden="true" /> Play pinball
        </button>
        <External to="/projects/pinball">Case study</External>
        <button
          type="button"
          className="try-switch enhanced-only"
          ref={toggle}
          aria-expanded={testing}
          aria-controls="bumper-test"
          onClick={() => setTesting(!testing)}
        >
          <Plus size={15} aria-hidden="true" /> Scoring
        </button>
      </div>
      <div id="bumper-test" role="group" aria-label="Bumper test" aria-describedby="pinball-note" className="tester" hidden={!testing}>
        <div className="signal-row">
          <div role="group" aria-label="Bumper input" className="signal-choice" data-side={mode}>
            <button aria-pressed={mode === 'one'} onClick={() => switchTo('one')}>
              One hit
            </button>
            <button aria-pressed={mode === 'two'} onClick={() => switchTo('two')}>
              Double tap
            </button>
          </div>
          <div className="points">
            <span key={run.count}>{String(run.total).padStart(5, '0')}</span>
            <button className="icon" onClick={reset} aria-label="Reset score">
              <Undo2 size={16} />
            </button>
          </div>
        </div>
        <div className="signal-test">
          <button className="hit" onClick={send}>
            <i className="button-cap" aria-hidden="true" />
            Hit bumper
          </button>
          <div className="readout" role="status">
            <svg viewBox="0 0 63 22" width="52" height="20" aria-hidden="true" key={run.count + mode}>
              <path d="M1 18H12V4H21V18H62" />
              {mode === 'two' && <path className="bounce" d="M32 18V4H41V18" />}
            </svg>
            <span>{feedback}</span>
            <span className="sr">Total {run.total}.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
