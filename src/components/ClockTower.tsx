"use client";

import { useEffect, useId, useState } from "react";
import { nyClock } from "@/lib/home-daylight";
import styles from "./playable-hero.module.css";

/** MagicPixel landmark; the foreground grove hides its foundation. */
export default function ClockTower() {
  const [now, setNow] = useState<Date | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const readoutId = useId();
  const open = !dismissed && (hovered || focused || pinned);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  const parts = now ? nyClock.formatToParts(now) : [];
  const value = (type: string) => parts.find(part => part.type === type)?.value ?? "";
  const hour = Number(value("hour"));
  const minute = Number(value("minute"));
  const label = now ? "New York clock tower, " + nyClock.format(now) : "New York clock tower, loading time";

  return <div className={styles.clockTower} data-open={open}
    onPointerEnter={event => { if(event.pointerType !== "touch") {setHovered(true);setDismissed(false);} }}
    onPointerLeave={() => setHovered(false)}>
    <button type="button" className={styles.towerButton} aria-label={label} aria-expanded={open} aria-controls={readoutId}
      onFocus={() => {setFocused(true);setDismissed(false);}}
      onBlur={() => {setFocused(false);setPinned(false);setDismissed(false);}}
      onClick={() => {if(pinned){setPinned(false);setDismissed(true);}else{setPinned(true);setDismissed(false);}}}
      onKeyDown={event => {if(event.key === "Escape"){event.stopPropagation();setPinned(false);setDismissed(true);}}}>
    <svg className={styles.towerArt} viewBox="80 0 100 256" width="90" height="180" aria-hidden="true" shapeRendering="crispEdges">
      <image href="/worlds/home-magicpixel/clock-tower.png" width="256" height="256" />
      {/* Generated dial has no hands; these retain real NY time and DST. */}
      <g fill="#463932">
        <path data-clock-hand="hour" d="M121 101V93h2v8Z" transform={"rotate(" + (hour % 12 * 30 + minute * .5) + " 122 100)"} />
        <path data-clock-hand="minute" d="M121 101V89h2v12Z" transform={"rotate(" + minute * 6 + " 122 100)"} />
        <path d="M120 98h4v4h-4Z" />
      </g>
    </svg>
    <span id={readoutId} className={styles.towerReadout} aria-hidden={!open}>
      <span className={styles.towerDetails}>
      <span className={styles.towerLocation}>NEW YORK</span>
      <time dateTime={now?.toISOString()}>{now ? `${value("hour")}:${value("minute")}` : "—:—"}<small>{value("dayPeriod")}</small></time>
      <span className={styles.towerZone}><i />{value("timeZoneName") || "ET"}</span>
      </span>
    </span>
    </button>
  </div>;
}
