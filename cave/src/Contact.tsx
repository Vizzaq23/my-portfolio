import { useEffect, useRef, useState } from 'react';
import { WaterTitle } from './chapters';
import { IconBrandGithubFilled, IconBrandLinkedinFilled } from '@tabler/icons-react';
import { address, linkedin, github } from './links';
function CopyGlyph() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
      strokeLinecap="round"
      fill="none"
      aria-hidden="true"
    >
      <rect className="paper" x="9" y="9" width="12" height="12" rx="2" />
      <path className="paper" d="M15 6V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1" />
      <path className="tick-path" d="m4 12 5 5L20 6" pathLength="1" />
    </svg>
  );
}
export function Contact() {
  const [copy, setCopy] = useState<'copy' | 'copied' | 'select'>('copy');
  const timer = useRef<number>(0),
    attempt = useRef(0);
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const write = async () => {
    clearTimeout(timer.current);
    const id = ++attempt.current;
    try {
      await navigator.clipboard.writeText(address);
      if (!ref.current || id !== attempt.current) return;
      const selection = window.getSelection();
      if (selection && ref.current.contains(selection.anchorNode)) selection.removeAllRanges();
      setCopy('copied');
      timer.current = window.setTimeout(() => setCopy('copy'), 2400);
    } catch {
      if (!ref.current || id !== attempt.current) return;
      const range = document.createRange();
      // WebKit may append a line break when an entire flex item is copied.
      range.selectNodeContents(ref.current.firstElementChild ?? ref.current);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      setCopy('select');
    }
  };
  return (
    <div className="contact appear caption">
      <WaterTitle>Contact</WaterTitle>
      <p className="story">
        I’m looking for a full-time software engineering role in New York or on a remote team.
      </p>
      <div className="mailbox" data-state={copy}>
        <a tabIndex={0} ref={ref} aria-label={'Email Quintin at ' + address} href={'mailto:' + address}>
          <span>{address.slice(0, address.indexOf('@') + 1)}<wbr />{address.slice(address.indexOf('@') + 1)}</span>
        </a>
        <button className="copy" onClick={write} aria-label="Copy email address">
          <CopyGlyph />
          <span key={copy}>{copy === 'copied' ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <div className={'feedback ' + (copy === 'select' ? '' : 'sr')} role="status">
        {copy === 'select'
          ? 'Address selected. Use your device’s Copy command.'
          : copy === 'copied'
            ? 'Email copied.'
            : ''}
      </div>
      <nav className="socials" aria-label="Professional links">
        <a tabIndex={0} href={linkedin}>
          <IconBrandLinkedinFilled size={19} />
          LinkedIn
        </a>
        <a tabIndex={0} href={github}>
          <IconBrandGithubFilled size={19} />
          GitHub
        </a>
      </nav>
    </div>
  );
}
