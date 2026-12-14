"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import styles from "./title-card.module.css";

type Reveal = { start?: number; duration: number; update: (progress: number) => void };
const reveals = new Map<Element, Reveal>();
let observer: IntersectionObserver | undefined;
let interval: number | undefined;

function tick() {
  const now = performance.now();
  for (const [element, reveal] of reveals) {
    if (reveal.start === undefined) continue;
    const progress = Math.min(1, (now - reveal.start) / reveal.duration);
    reveal.update(progress);
    if (progress === 1) reveals.delete(element);
  }
  if (![...reveals.values()].some(reveal => reveal.start !== undefined)) {
    window.clearInterval(interval);
    interval = undefined;
  }
  if (!reveals.size) stopWatching();
}

function finish() {
  for (const reveal of reveals.values()) reveal.update(1);
  reveals.clear();
  stopWatching();
}

function stopWatching() {
  observer?.disconnect();
  observer = undefined;
  window.clearInterval(interval);
  interval = undefined;
  document.removeEventListener("pointerdown", finish, true);
  document.removeEventListener("keydown", finish, true);
  matchMedia("(prefers-reduced-motion: reduce)").removeEventListener("change", finish);
}

function watch(element: Element, reveal: Reveal) {
  if (!observer) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const item = reveals.get(entry.target);
        if (!entry.isIntersecting || !item) continue;
        item.start = performance.now();
        observer?.unobserve(entry.target);
      }
      tick();
      if (interval === undefined && [...reveals.values()].some(item => item.start !== undefined)) {
        interval = window.setInterval(tick, 55);
      }
    }, { threshold: .25 });
    document.addEventListener("pointerdown", finish, true);
    document.addEventListener("keydown", finish, true);
    matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", finish);
  }
  reveals.set(element, reveal);
  observer.observe(element);
  return () => {
    observer?.unobserve(element);
    reveals.delete(element);
    if (!reveals.size) stopWatching();
  };
}

export default function ScrambleReveal({ text, duration = 620 }: { text: string; duration?: number }) {
  const root = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (!root.current || document.documentElement.dataset.sceneryPaused === "true" || matchMedia("(prefers-reduced-motion: reduce)").matches ||
        document.documentElement.dataset.portfolioWalking === "true") {
      setProgress(1);
      return;
    }
    return watch(root.current, { duration, update: setProgress });
  }, [text, duration]);

  // Hold each signal tear, reverse once, then cut straight to the intact text.
  const distance = progress < .45 ? 1 : progress < .72 ? -.8 : .55;
  return <bdi ref={root} className={styles.scramble} data-revealing={progress < 1 || undefined}
    style={{ "--scatter": distance } as CSSProperties}>
    <bdi>{text}</bdi>
    {progress < 1 && <bdi aria-hidden="true" className={styles.pixelFragments}>
      <bdi>{text}</bdi><bdi>{text}</bdi><bdi>{text}</bdi>
    </bdi>}
  </bdi>;
}
