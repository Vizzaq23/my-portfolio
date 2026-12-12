"use client";

import { useEffect, useState } from "react";

// Devicon paths from public/profile-icons (MIT). Separate groups keep each
// animation independent of the label, hit target and original path geometry.
const marks = {
  typescript: (
    <svg width="25" height="25" viewBox="0 0 128 128" fill="white">
      <rect width="128" height="128" rx="13" fill="#007acc" />
      <path data-part="t" d="M72.89 64.15v5.12H56.66v46.23H45.15V69.26H28.88v-5a49.19 49.19 0 01.12-5.17C29.08 59 39 59 51 59h21.83z"/>
      <path data-part="s" d="M102.23 58.91a15.56 15.56 0 017.82 4.5 20.58 20.58 0 013 4c0 .16-5.4 3.81-8.69 5.85-.12.08-.6-.44-1.13-1.23a7.09 7.09 0 00-5.87-3.53c-3.79-.26-6.23 1.73-6.21 5a4.58 4.58 0 00.54 2.34c.83 1.73 2.38 2.76 7.24 4.86 8.95 3.85 12.78 6.39 15.16 10 2.66 4 3.25 10.46 1.45 15.24-2 5.2-6.9 8.73-13.83 9.9a38.32 38.32 0 01-9.52-.1 23 23 0 01-12.72-6.63c-1.15-1.27-3.39-4.58-3.25-4.82a9.34 9.34 0 011.15-.73L82 101l3.59-2.08.75 1.11a16.78 16.78 0 004.74 4.54c4 2.1 9.46 1.81 12.16-.62a5.43 5.43 0 00.69-6.92c-1-1.39-3-2.56-8.59-5-6.45-2.78-9.23-4.5-11.77-7.24a16.48 16.48 0 01-3.43-6.25 25 25 0 01-.22-8c1.33-6.23 6-10.58 12.82-11.87a31.66 31.66 0 019.49.26z"/>
    </svg>
  ),
  react: (
    <svg width="32" height="32" viewBox="-16 -16 32 32" fill="none" stroke="#058eb3" strokeWidth="1.5">
      {[0,60,120].map(angle=>(
        <g key={angle} transform={`rotate(${angle})`}>
          <ellipse data-part="orbit" rx="15" ry="5.8"/>
        </g>
      ))}
      <circle data-part="core" r="2.8" fill="#058eb3" stroke="none"/>
    </svg>
  ),
  nextjs: (
    <svg width="28" height="28" viewBox="0 0 128 128">
        <circle cx="64" cy="64" r="64"/>
        <path data-part="slash" fill="url(#tool-next-a)" d="M106.317 112.014 49.167 38.4H38.4v51.179h8.614v-40.24l52.54 67.884a64.216 64.216 0 0 0 6.763-5.209z"/>
        <path data-part="stem" fill="url(#tool-next-b)" d="M81.778 38.4h8.533v51.2h-8.533z"/>
        <defs>
        <linearGradient id="tool-next-a" x1="109" x2="144.5" y1="116.5" y2="160.5" gradientTransform="scale(.71111)" gradientUnits="userSpaceOnUse">
        <stop stopColor="#fff"/>
        <stop offset="1" stopColor="#fff" stopOpacity="0"/>
        </linearGradient>
        <linearGradient id="tool-next-b" x1="121" x2="120.799" y1="54" y2="106.875" gradientTransform="scale(.71111)" gradientUnits="userSpaceOnUse">
        <stop stopColor="#fff"/>
        <stop offset="1" stopColor="#fff" stopOpacity="0"/>
        </linearGradient>
        </defs>
        </svg>
  ),
  python: (
    <svg width="28" height="28" viewBox="0 0 128 128">
        <linearGradient id="python-original-a" gradientUnits="userSpaceOnUse" x1="70.252" y1="1237.476" x2="170.659" y2="1151.089" gradientTransform="matrix(.563 0 0 -.568 -29.215 707.817)">
        <stop offset="0" stopColor="#5A9FD4"/>
        <stop offset="1" stopColor="#306998"/>
        </linearGradient>
        <linearGradient id="python-original-b" gradientUnits="userSpaceOnUse" x1="209.474" y1="1098.811" x2="173.62" y2="1149.537" gradientTransform="matrix(.563 0 0 -.568 -29.215 707.817)">
        <stop offset="0" stopColor="#FFD43B"/>
        <stop offset="1" stopColor="#FFE873"/>
        </linearGradient>
        <g data-part="blue">
        <path fill="url(#python-original-a)" d="M63.391 1.988c-4.222.02-8.252.379-11.8 1.007-10.45 1.846-12.346 5.71-12.346 12.837v9.411h24.693v3.137H29.977c-7.176 0-13.46 4.313-15.426 12.521-2.268 9.405-2.368 15.275 0 25.096 1.755 7.311 5.947 12.519 13.124 12.519h8.491V67.234c0-8.151 7.051-15.34 15.426-15.34h24.665c6.866 0 12.346-5.654 12.346-12.548V15.833c0-6.693-5.646-11.72-12.346-12.837-4.244-.706-8.645-1.027-12.866-1.008zM50.037 9.557c2.55 0 4.634 2.117 4.634 4.721 0 2.593-2.083 4.69-4.634 4.69-2.56 0-4.633-2.097-4.633-4.69-.001-2.604 2.073-4.721 4.633-4.721z" transform="translate(0 10.26)"/>
        </g>
        <g data-part="yellow">
        <path fill="url(#python-original-b)" d="M91.682 28.38v10.966c0 8.5-7.208 15.655-15.426 15.655H51.591c-6.756 0-12.346 5.783-12.346 12.549v23.515c0 6.691 5.818 10.628 12.346 12.547 7.816 2.297 15.312 2.713 24.665 0 6.216-1.801 12.346-5.423 12.346-12.547v-9.412H63.938v-3.138h37.012c7.176 0 9.852-5.005 12.348-12.519 2.578-7.735 2.467-15.174 0-25.096-1.774-7.145-5.161-12.521-12.348-12.521h-9.268zM77.809 87.927c2.561 0 4.634 2.097 4.634 4.692 0 2.602-2.074 4.719-4.634 4.719-2.55 0-4.633-2.117-4.633-4.719 0-2.595 2.083-4.692 4.633-4.692z" transform="translate(0 10.26)"/>
        </g>
        <radialGradient id="python-original-c" cx="1825.678" cy="444.45" r="26.743" gradientTransform="matrix(0 -.24 -1.055 0 532.979 557.576)" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#B8B8B8" stopOpacity=".498"/>
        <stop offset="1" stopColor="#7F7F7F" stopOpacity="0"/>
        </radialGradient>
        <path opacity=".444" fill="url(#python-original-c)" d="M97.309 119.597c0 3.543-14.816 6.416-33.091 6.416-18.276 0-33.092-2.873-33.092-6.416 0-3.544 14.815-6.417 33.092-6.417 18.275 0 33.091 2.872 33.091 6.417z"/>
        </svg>
  ),
  csharp: (
    <svg width="28" height="28" viewBox="0 0 128 128">
        <path data-part="upper" fill="#9B4F96" d="M115.4 30.7L67.1 2.9c-.8-.5-1.9-.7-3.1-.7-1.2 0-2.3.3-3.1.7l-48 27.9c-1.7 1-2.9 3.5-2.9 5.4v55.7c0 1.1.2 2.4 1 3.5l106.8-62c-.6-1.2-1.5-2.1-2.4-2.7z"/>
        <path data-part="lower" fill="#68217A" d="M10.7 95.3c.5.8 1.2 1.5 1.9 1.9l48.2 27.9c.8.5 1.9.7 3.1.7 1.2 0 2.3-.3 3.1-.7l48-27.9c1.7-1 2.9-3.5 2.9-5.4V36.1c0-.9-.1-1.9-.6-2.8l-106.6 62z"/>
        <path fill="#fff" d="M85.3 76.1C81.1 83.5 73.1 88.5 64 88.5c-13.5 0-24.5-11-24.5-24.5s11-24.5 24.5-24.5c9.1 0 17.1 5 21.3 12.5l13-7.5c-6.8-11.9-19.6-20-34.3-20-21.8 0-39.5 17.7-39.5 39.5s17.7 39.5 39.5 39.5c14.6 0 27.4-8 34.2-19.8l-12.9-7.6z"/>
        <path fill="#fff" data-part="hash" d="M97 66.2l.9-4.3h-4.2v-4.7h5.1L100 51h4.9l-1.2 6.1h3.8l1.2-6.1h4.8l-1.2 6.1h2.4v4.7h-3.3l-.9 4.3h4.2v4.7h-5.1l-1.2 6h-4.9l1.2-6h-3.8l-1.2 6h-4.8l1.2-6h-2.4v-4.7H97zm4.8 0h3.8l.9-4.3h-3.8l-.9 4.3z"/>
        </svg>
  ),
  sql: (
    <svg width="28" height="28" viewBox="0 0 28 28" stroke="#215c80" strokeWidth="2" fill="var(--home-paper,#fff5de)">
      {[19,12,5].map((y,i)=>(
        <g key={y} transform={`translate(0 ${y})`}>
          <g data-part={["base","middle","top"][i]}>
            <path d="M4 0v5c0 4 20 4 20 0V0" />
            <ellipse cx="14" rx="10" ry="3"/>
          </g>
        </g>
      ))}
    </svg>
  ),
};

export default function ProfileIcon({slug,label}: {slug:keyof typeof marks; label:string}) {
  const [active,setActive] = useState(false);
  useEffect(()=>{
    if (!active) return;
    const timer = window.setTimeout(()=>setActive(false), 870);
    return ()=>window.clearTimeout(timer);
  },[active]);
  function play() {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches &&
        document.documentElement.dataset.sceneryPaused !== "true") setActive(true);
  }
  return (
    <button type="button" aria-label={`Animate ${label} icon`}
      onPointerEnter={event=>{ if(event.pointerType==="mouse") play(); }}
      onClick={play}
      data-animate={active || undefined}>
      <span aria-hidden="true" data-mark={slug}>{marks[slug]}</span>
      {label}
    </button>
  );
}
