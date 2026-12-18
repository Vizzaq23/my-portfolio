import { BriefcaseBusiness, Mail, Pause, Play, FileText } from 'lucide-react';
import { roomPaths } from './links';
import { About } from './About';
import { Contact } from './Contact';
import { Experience } from './Experience';
import { Pinball } from './Pinball';
import { PlayTable } from './PlayTable';
import { useJourney, type Journey } from './useJourney';
import { stops, titles } from './path';

function Dock({ journey }: { journey: Journey }) {
  // Explicit zero keeps the links in source order in WebKit's button-only Tab mode.
  return (
    <header className="header">
      <nav className="nav" aria-label="Primary">
        <a tabIndex={0} className="mark" aria-label="QV — Quintin Vizza home" href="/#top">
          <span>QV</span>
        </a>
        <a tabIndex={0} href="/castle#cave">Projects</a>
        {stops.map((id, i) => (
          <a
            tabIndex={0}
            key={id}
            data-stop={id}
            href={roomPaths[i] + '#' + id}
            onClick={journey.link(i)}
            aria-current={journey.step === i ? 'location' : undefined}
            aria-label={titles[i]}
            title={titles[i]}
          >
            {i < 2 ? titles[i] : <>
              {i === 2 ? <BriefcaseBusiness className="compactIcon" size={17} /> : <Mail className="compactIcon" size={17} />}
              <span className="fullLabel">{titles[i]}</span>
            </>}
          </a>
        ))}
        <a tabIndex={0} href="/resume" aria-label="Résumé" title="Résumé">
          <FileText size={17} className="compactIcon" />
          <span className="fullLabel">Résumé</span>
        </a>
        {journey.available === 'ready' && !journey.reduced && (
          <button
            className="motion-switch"
            aria-label={journey.paused ? 'Resume motion' : 'Pause motion'}
            title={journey.paused ? 'Resume motion' : 'Pause motion'}
            onClick={journey.toggle}>
            {journey.paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
          </button>
        )}
      </nav>
    </header>
  );
}

const views = [About, Pinball, Experience, Contact];
export function App({ start }: { start: number }) {
  const journey = useJourney(start);
  const Chapter = views[journey.step];
  const key = stops[journey.step];
  const poster = journey.collection ? 'collection' : key;
  return (
    <main
      className="passage"
      ref={journey.holder}
      tabIndex={-1}
      data-hydrated={journey.hydrated}
      data-stage={key}
      data-collection={journey.collection}
      data-ready={journey.available}
      data-still={journey.paused || journey.reduced}
      data-inspect={journey.inspecting}
      data-playing={!!journey.game}
    >
      <a
        tabIndex={0}
        className="skip"
        href="#bio"
        onClick={(e) => {
          e.preventDefault();
          if (journey.holder.current?.dataset.travel === 'moving') journey.go(journey.step, 'keyboard');
          else document.getElementById('bio')?.focus({ preventScroll: true });
        }}
      >
        Skip to content
      </a>
      <div className="stage" aria-hidden="true">
        {journey.available !== 'ready' && (
          <picture>
            <source
              media="(max-width:736px) and (orientation:portrait),(max-aspect-ratio:9/10)"
              srcSet={'/cave/assets/' + poster + '-p.webp'}
            />
            <img
              src={'/cave/assets/' + poster + '-l.webp'}
              fetchPriority="high"
              alt=""
              width="1440"
              height="900"
            />
          </picture>
        )}
        <canvas ref={journey.canvas} />
      </div>
      <div className="shade" aria-hidden="true" />
      <Dock journey={journey} />
      <div className="chapter">
        <div className="reading" tabIndex={-1} id="bio" aria-label={titles[journey.step]} role="region">
          <Chapter key={key} journey={journey} />
        </div>
      </div>
      {journey.game && <PlayTable game={journey.game} journey={journey} />}
      <div className="sr" role="status">
        {titles[journey.step]}
      </div>
    </main>
  );
}
