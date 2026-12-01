"use client";

import { useEffect, useState } from "react";
import { newYorkSky } from "./newYorkSky";

const clock = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", hour: "numeric", minute: "2-digit", timeZoneName: "short",
});
export default function HeroSun() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    let timer: number;
    function refresh() {
      window.clearTimeout(timer);
      setNow(new Date());
      timer = window.setTimeout(refresh, 60000 - Date.now() % 60000);
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  if (!now) return null;
  const { phase, gradient } = newYorkSky(now);
  return (
    <>
      <div className="ny-sky" aria-hidden="true" style={{ background: gradient }} />
      <time className="ny-clock" dateTime={now.toISOString()}>New York · {clock.format(now)}</time>
      {Math.abs(phase) <= 1 && (
        <div className="hero-sun" aria-hidden="true" style={{ left: (48 + 46 * phase) + "%", top: (77 - 65 * Math.cos(phase * Math.PI / 2)) + "%" }}>
          <svg viewBox="0 0 32 32" width="40" height="40" shapeRendering="crispEdges">
            <path d="M10 2h12v4h6v6h2v10h-4v6h-6v2H10v-4H4v-6H2V10h4V6h4Z" fill="#deaa3a" />
            <path d="M10 4h12v4h4v14h-4v4H10v-4H6V10h4Z" fill="#f5d66e" />
            <path d="M10 6h10v4H10v8H6v-8h4Z" fill="#fff0a6" />
          </svg>
        </div>)}
    </>
  );
}
