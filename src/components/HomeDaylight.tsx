"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import HeroSun from "./HeroSun";
import { daylightScene, estimateSunTimes, nyDate } from "@/lib/home-daylight";
import styles from "./home-daylight.module.css";

export default function HomeDaylight({ children, className }: { children: ReactNode; className: string }) {
  const [now, setNow] = useState<Date | null>(null);
  const date = now ? nyDate(now) : null;
  useEffect(() => {
    const tick = () => { if (!document.hidden) setNow(new Date()); };
    tick();
    const timer = window.setInterval(tick, 15_000);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", tick); };
  }, []);
  const sun = date ? estimateSunTimes(date) : null;
  const scene = now && sun ? daylightScene(now.getTime(), sun) : null;
  const arc = Math.sin((scene?.progress ?? .5) * Math.PI);
  // Fade the existing sprite over the first and last few minutes of daylight.
  const sunlight = Math.min(1, arc * 16);
  const css = { background: scene?.gradient, "--night": scene?.night ?? 0,
    ...Object.fromEntries((scene?.colors ?? []).map((color, i) => [`--sky-color-${i}`, color])),
  } as CSSProperties;
  return <section id="top" className={`${className} ${styles.world}`} style={css} data-sky-phase={scene?.phase} data-sun-source={sun?.source}>
    <div className={styles.stars} aria-hidden="true" />
    {scene?.daylight && <div className={styles.sun} style={{ opacity: sunlight, left: `${6+88*scene.progress}%`, top: `calc(${(1-arc)*100}% + ${100*arc-300*(1-arc)}px)` }} aria-hidden="true"><HeroSun /></div>}
    {children}
  </section>;
}
