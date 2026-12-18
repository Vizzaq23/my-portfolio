import { renderToString } from 'react-dom/server';
import { App } from './App';
import { roomPaths } from './links';
import { pauseKey, titles, waterPreference } from './path';

// Opt in before the first paint, outside the React root. Without this script
// the heading is ordinary HTML. If the app or the scene stalls, show it once
// and let a late renderer pass through without hiding it a second time.
const prepareWater = `<script>
  (() => {
    if (!window.WebGL2RenderingContext || !matchMedia('${waterPreference}').matches) return;
    try { if (sessionStorage.getItem('${pauseKey}') === 'true') return; } catch {}
    const page = document.documentElement;
    page.setAttribute('data-water-start', '');
    setTimeout(() => page.removeAttribute('data-water-start'), 3600);
  })();
</script>`;
const descriptions = [
  'Quintin Vizza, a New York software engineer. Explore a two-player arcade cabinet I designed, wired and rebuilt in React and Three.js.',
  'Play a browser version of the pinball machine I built with my team and explore the logic that handles bumper switches.',
  'My software engineering internship at Sentari AI, Computer Engineering degree at Sacred Heart University and GitHub activity.',
  'Get in touch with Quintin Vizza about software engineering and hardware projects. Find my email, résumé and professional profiles.',
];
const shareImages = ['player-stats', 'pinball', 'player-stats', 'contact'];

export function page(start: number) {
  const url = 'https://www.quintinvizza.dev' + roomPaths[start];
  const image = 'https://www.quintinvizza.dev/projects/preview/' + shareImages[start];
  const description = descriptions[start];
  const title = titles[start];
  const body = renderToString(<App start={start} />);
  return `<!doctype html><html lang="en"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
 <meta name="theme-color" content="#050d1a">
 <link rel="canonical" href="${url}"><meta name="description" content="${description}">
 <meta property="og:type" content="website"><meta property="og:site_name" content="Quintin Vizza">
 <meta property="og:url" content="${url}"><meta property="og:title" content="${title} · Quintin Vizza">
 <meta property="og:description" content="${description}"><meta property="og:image" content="${image}">
 <meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
 <meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${image}">
 <title>${title} · Quintin Vizza</title><link rel="icon" href="/favicon.ico">
 ${prepareWater}
 <link rel="stylesheet" href="/cave/nav.css"><link rel="stylesheet" href="/cave/passage.css"><link rel="stylesheet" href="/cave/controls.css"><link rel="stylesheet" href="/cave/play.css">
 </head><body><div id="app" data-start="${start}">${body}</div>
 <script src="/cave/app.js" defer onerror="document.documentElement.removeAttribute('data-water-start')"></script><script defer src="/_vercel/insights/script.js"></script></body></html>`;
}
