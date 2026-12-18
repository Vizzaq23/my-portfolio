import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import type { Journey } from './useJourney';
import calendar from './calendar.json';
import { Range } from './chapters';
import { clamp } from './path';
import { counts, countText, dateName, last, lastWeek, months, periodName, shades, shortDate, stats, weekdays } from './activity';
import { trailingDays } from './contributions';
import { firstWeek, screenWeek, weeksOnMonitor as desktopWeeks } from './weeks';

// Reflow into calendar rows before any target becomes too small to tap.
function visibleWeeks() {
  if (window.innerHeight <= 375 || window.innerHeight < 550 && window.innerWidth <= window.innerHeight) return 3;
  if (window.innerHeight <= 665) return 4;
  if (window.innerHeight < 700 || window.innerWidth < 970) return 5;
  return desktopWeeks;
}
const description = (n: number) => weekdays[n%7]+', '+dateName(n)+', '+countText(counts[n]);
const peakHint = 'Most recent peak · '+description(stats.peak);
const range = dateName(0)+' to '+dateName(last);

export function GitLog({
  journey, close, github,
}: {
  journey: Journey;
  close: () => void;
  github: string;
}) {
  const [day, read] = useState(last);
  const [hover, preview] = useState<number | null>(null);
  const [weeks, setWeeks] = useState(visibleWeeks);
  const compact = weeks !== desktopWeeks;
  const [start, setStart] = useState(lastWeek);
  const week = firstWeek(day, start, weeks, lastWeek);
  const first = week * 7;
  const pointed = hover !== null && hover >= first && hover < first + weeks*7 ? hover : day;
  const period = trailingDays(counts,pointed);
  const strip = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const focusDay = useRef(false);
  const { setObject } = journey;
  const choose = (date: number, focus = false) => {
    const i = clamp(date, 0, last);
    focusDay.current = focus;
    preview(null);
    setStart(firstWeek(i, week, weeks, lastWeek));
    read(i);
  };
  useEffect(() => {
    const update = () => { preview(null); setWeeks(visibleWeeks()); };
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);
  useEffect(() => {
    back.current?.focus({ preventScroll: true });
    return () => setObject({ day: -1, week: -1, activity: 0 });
  }, [setObject]);
  useEffect(() => {
    setObject({ day: pointed, week: screenWeek(week, weeks), activity: 1 });
  }, [pointed, week, setObject, weeks]);
  useEffect(() => {
    if (focusDay.current) {
      strip.current?.querySelector<HTMLButtonElement>('[data-selected=true]')?.focus({ preventScroll: true });
      focusDay.current = false;
    }
  }, [day, week, weeks]);

  const rows = compact ? Array.from({length:weeks},(_,i)=>shortDate(first+i*7)) : weekdays;
  const columns = compact ? weekdays : months(first);
  const weekSummary = period.values.length+(period.values.length===1?' day':' days')+' · '+period.total+' total';
  return (
    <div className="git-log appear" onKeyDownCapture={()=>preview(null)}>
      <button ref={back} className="back" aria-label="Back to Experience" onClick={close}>
        <ArrowLeft aria-hidden="true" size={17} /><span>Experience</span>
      </button>
      <h1>GitHub activity</h1>
      <dl className="year-stats" aria-label={'GitHub contributions, '+range}>
        <div><dt>Contributions</dt><dd>{stats.total.toLocaleString('en-US')}</dd></div>
        <div><dt>Active days</dt><dd>{stats.active}</dd></div>
        <div title={dateName(stats.end-stats.longest+1)+' – '+dateName(stats.end)}>
          <dt>Best streak</dt><dd>{stats.longest} days</dd>
        </div>
      </dl>
      <div className="garden-frame" data-rows={compact}>
        <div className="calendar-axis" aria-hidden="true">
          {columns.map((label, i) => <span key={i}>{label}</span>)}
        </div>
        <div className="calendar-side" aria-hidden="true">
          {rows.map((label,i)=><span key={i}>{label}</span>)}
        </div>
        <div
          data-week-rows={compact}
          ref={strip}
          role="group"
          aria-label="Daily contributions"
          aria-describedby="date-keys"
          className="garden"
          data-local-input=""
          onPointerLeave={() => preview(null)}
          onPointerCancel={() => preview(null)}
          onKeyDown={(e) => {
            const delta = {
              ArrowLeft: compact ? -1 : -7,
              ArrowRight: compact ? 1 : 7,
              ArrowUp: compact ? -7 : -1,
              ArrowDown: compact ? 7 : 1,
              Home: -last, End: last, PageUp: -weeks * 7, PageDown: weeks * 7,
            }[e.key];
            if (delta === undefined) return;
            e.preventDefault();
            choose(day + delta, true);
          }}
        >
          {calendar.days.slice(first, first + weeks * 7).map(([date, level], i) => {
            const n = first + i;
            return (
              <button
                type="button"
                key={date}
                data-day={date}
                tabIndex={n === day ? 0 : -1}
                aria-label={description(n)}
                aria-pressed={n === day}
                className={'level' + level}
                data-selected={n === day}
                data-pointed={n === pointed}
                onPointerMove={(e) => {
                  // Mounting a new month under an idle mouse triggers pointerenter.
                  // Only a real move should replace the keyboard's date preview.
                  if (e.pointerType !== 'mouse') return;
                  if (e.buttons === 1) {
                    if (day!==n) choose(n);
                  } else if (n!==hover) preview(n);
                }}
                onFocus={() => preview(null)}
                onClick={() => choose(n)}
              />
            );
          })}
        </div>
        <p className="sr" id="date-keys">
          Each square shows one day. Brighter green means more contributions.
          {compact
            ? ' Left and right move one day. Up and down move one week.'
            : ' Up and down move one day. Left and right move one week.'}
          {' '}Use the slider for any date in the year.
        </p>
      </div>
      <div className="calendar-key">
        <span>{journey.available==='ready' ? periodName : weekSummary}</span>
        <span className="scale" aria-hidden="true">Less
          {shades.map(color=><i key={color} style={{backgroundColor:color}} />)}
          More
        </span>
      </div>
      <label className="scrub">
        <span className="selected-date">{dateName(pointed)}</span>
        <span className="selected-count">{countText(counts[pointed])}</span>
        <Range label="Contribution date" max={last} value={day}
          description={description(day)} change={choose} />
      </label>
      <div className="calendar-links">
        <button className="external peak-day" title={peakHint} onClick={()=>choose(stats.peak)}>Peak day</button>
        <button className="external latest-day" title={description(last)} onClick={()=>choose(last)}>Latest</button>
        <a href={github} className="external" aria-label="Open @Vizzaq23 on GitHub">
          @Vizzaq23<ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <p className="sr" aria-live="polite">
        {description(day)}. {countText(trailingDays(counts,day).total)} over the
        {' '}{Math.min(7,day+1)} {day===0?'day':'days'} ending {shortDate(day)}.
      </p>
    </div>
  );
}
