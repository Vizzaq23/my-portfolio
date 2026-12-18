import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { IconBrandGithubFilled, IconCards } from '@tabler/icons-react';
import { github } from './links';
import { WaterTitle, useDetailReturn, type ChapterProps } from './chapters';
import { GitLog } from './GitLog';
const badge = 'https://www.credly.com/badges/bab7b21d-e63a-4634-a44a-cfa8990246b3';

export function Experience({ journey }: ChapterProps) {
  const { collection, showCase } = journey;
  const [education, showEducation] = useState(false);
  const [team, showTeam] = useState(false);
  const [log, showLog] = useState(false);
  const activity = useDetailReturn(log);
  useEffect(() => {
    if (!log && !collection && !education && !team) return;
    const dismiss = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const inNav = document.activeElement?.closest('.nav');
      if (log) showLog(false);
      else if (team) {
        showTeam(false);
        if (!inNav) document.querySelector<HTMLElement>('.internship')?.focus({ preventScroll: true });
      } else if (education) {
        showEducation(false);
        if (!inNav) document.querySelector<HTMLElement>('.degree')?.focus({ preventScroll: true });
      } else {
        showCase(false);
        if (!inNav) document.querySelector<HTMLElement>('.case-button')?.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [log, collection, showCase, education, team]);
  if (log) return <GitLog close={() => showLog(false)} journey={journey} github={github} />;
  return (
    <div className="experience appear caption">
      <WaterTitle>{collection ? 'Card case' : 'Experience'}</WaterTitle>
      {collection ? (
        <p className="story">Twenty cards from my One Piece collection.</p>
      ) : (
        <div className="credentials" id="credentials" aria-live="polite" aria-atomic="true">
          {education ? <>
            <p className="role">Sacred Heart University · May 2026</p>
            <p className="story">
              B.S. in Computer Engineering, math minor, 3.76 GPA. <a tabIndex={0} href={badge}>FE exam</a> passed April 2026.
            </p>
          </> : <>
            <div className="role work-line">
              <a tabIndex={0} href="https://withsentari.com/">Sentari AI</a>
              <span aria-hidden="true">·</span>
              {journey.hydrated ? (
                <button type="button" className="internship" aria-pressed={team}
                  aria-controls="work-note" onClick={() => showTeam(!team)}>
                  Software engineering intern · 2025 <Plus size={14} aria-hidden="true" />
                </button>
              ) : <span>Software engineering intern · 2025</span>}
            </div>
            <p className="story" id="work-note">
              {team
                ? 'I built React screens, REST APIs and data pipelines for an app with 500+ active users.'
                : 'I built a referral and retention dashboard in SQL and Supabase for our team of 10+.'}
            </p>
          </>}
        </div>
      )}
      <div className="actions">
        <button ref={activity} className="external activity-button" aria-label="GitHub activity" onClick={() => {
          showEducation(false);
          showTeam(false);
          showCase(false);
          showLog(true);
        }}>
          <IconBrandGithubFilled aria-hidden="true" size={18} />
          <span>GitHub<span className="activity-long"> activity</span></span>
        </button>
        {journey.hydrated && (
          <button
            className="external case-button"
            aria-label={collection ? 'Back to desk' : 'Card case'}
            aria-pressed={collection}
            aria-describedby="collection-detail"
            onClick={() => { showEducation(false); showTeam(false); showCase(!collection); }}
          >
            <IconCards aria-hidden="true" size={18} />
            {collection ? 'Back to desk' : 'Card case'}
          </button>
        )}
        <span className="sr" id="collection-detail">
          {collection ? 'Showing four rows of five cards in the glass case. Press again or Escape to see the desk.' :
            'Look closer at the trading cards above my monitors.'}
        </span>
        {!collection && (
          <button className="external degree enhanced-only" aria-controls="credentials" aria-expanded={education}
            onClick={() => { showTeam(false); showEducation(!education); }}>
            {education ? 'Work' : 'Education'}<Plus size={14} aria-hidden="true" />
          </button>
        )}
        {!journey.hydrated && <a tabIndex={0} className="external" href={github}>GitHub</a>}
      </div>
    </div>
  );
}
