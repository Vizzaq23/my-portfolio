"use client";

import { useEffect, useRef } from "react";
import styles from "./hero-landscape.module.css";
import ClockTower from "./ClockTower";

/** Decorative image layer; game objects and their collision bounds remain separate. */
export default function RetroOverworld() {
  const landscape = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const root = landscape.current;
    const scene = root?.closest<HTMLElement>('[aria-label="Original Mario level"]');
    if (!root || !scene) return;
    // Keep the foundation behind the grove while the roof follows the card.
    const card = root.closest("#top")?.querySelector(".hero-copy");
    const tower = root.querySelector<SVGForeignObjectElement>("foreignObject");
    const placeTower = () => {
      const scale = root.getScreenCTM()?.d;
      if (!card || !tower || !scale) return;
      const box = card.getBoundingClientRect();
      const y = (box.bottom + box.height * .1 - root.getBoundingClientRect().top) / scale;
      tower.setAttribute("y", String(y));
      tower.setAttribute("height", String(Math.max(1, 88 - y)));
    };
    const layout = new ResizeObserver(placeTower);
    if (card) layout.observe(card);
    layout.observe(root);
    layout.observe(scene);
    window.addEventListener("resize", placeTower);
    placeTower();
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let enabled = false;
    let frame = 0;
    const render = () => {
      frame = 0;
      if (!enabled) return;
      // Scroll-driven depth only: no frame loop or React updates while idle.
      const vertical = Math.max(-10, Math.min(14, (innerHeight * .6 - root.getBoundingClientRect().top) * .035));
      root.style.setProperty("--hill-x", `${Math.min(85, scene.scrollLeft * .11).toFixed(1)}px`);
      root.style.setProperty("--hill-y", `${vertical.toFixed(1)}px`);
    };
    const schedule = () => { if (enabled && !frame) frame = requestAnimationFrame(render); };
    const sync = () => {
      enabled = visible && !document.hidden && !preference.matches && document.documentElement.dataset.sceneryPaused !== "true" && document.documentElement.dataset.portfolioWalking !== "true";
      root.dataset.alive = String(enabled);
      if (!enabled) { cancelAnimationFrame(frame); frame = 0; }
      if (preference.matches) { root.style.removeProperty("--hill-x"); root.style.removeProperty("--hill-y"); }
      schedule();
    };
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { rootMargin: "40px" });
    intersection.observe(root);
    const settings = new MutationObserver(sync);
    settings.observe(document.documentElement, { attributes: true, attributeFilter: ["data-scenery-paused", "data-portfolio-walking"] });
    window.addEventListener("scroll", schedule, { passive: true });
    scene.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    document.addEventListener("visibilitychange", sync);
    preference.addEventListener("change", sync);
    return () => {
      cancelAnimationFrame(frame);
      layout.disconnect(); window.removeEventListener("resize", placeTower);
      intersection.disconnect(); settings.disconnect();
      window.removeEventListener("scroll", schedule); scene.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("visibilitychange", sync); preference.removeEventListener("change", sync);
    };
  }, []);

  return (
    <svg ref={landscape} className={`retro-overworld ${styles.landscape}`} data-alive="false" viewBox="0 0 960 260" preserveAspectRatio="none" focusable="false">
      <g className={styles.horizon}>
        {/* The ridge paints over the foundations so the village follows its skyline. */}
        <svg data-scenery="ridge-village" x="50" y="-12" width="250" height="88" viewBox="0 83 256 90" overflow="hidden" aria-hidden="true">
          <image href="/worlds/home-magicpixel/village-detail.png" width="256" height="256" />
        </svg>        <image href="/worlds/home-magicpixel/hills-distance.png" x="-120" y="25" width="1200" height="245" preserveAspectRatio="none" />
      </g>
      <foreignObject className={styles.towerPlacement} x="695" y="-92" width="90" height="180" overflow="visible">
        <ClockTower />
      </foreignObject>
      <g className={styles.ridge}>
        <image href="/worlds/home-magicpixel/hills-near.png" x="-120" y="25" width="1200" height="245" preserveAspectRatio="none" />
      </g>
      <g className={styles.woodland}>
        <defs>
          <linearGradient id="leaf-wind-band">
            <stop stopColor="white" stopOpacity="0" />
            <stop offset=".52" stopColor="white" stopOpacity=".68" />
            <stop offset="1" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <mask id="leaf-wind-mask" maskUnits="userSpaceOnUse" x="-100" y="24" width="1160" height="128">
            <rect className={styles.windBand} x="-190" y="24" width="155" height="128" fill="url(#leaf-wind-band)" />
          </mask>
          <g id="woodland-art">
        {/* Keep the grove's native proportions; open meadow separates both groups. */}
        <image href="/worlds/home-magicpixel/woodland-grove.png" x="-62.2" y="24" width="392.6" height="236" preserveAspectRatio="xMidYMax meet" />
        <image href="/worlds/home-magicpixel/woodland-grove.png" x="626.4" y="30" width="382.7" height="230" preserveAspectRatio="xMidYMax meet" />
          </g>
        </defs>
        <use href='#woodland-art' />
        <g className={styles.leafLight} mask='url(#leaf-wind-mask)'><use href='#woodland-art' /></g>
      </g>
      <g className={styles.grass} fill="#4d713e">
        {/* A shared grass edge tucks the grove bases into the meadow. */}
        <path fill="#70a255" d="M-120 260V255H30V251H44V255H202V253H216V255H370V251H382V255H532V253H550V255H704V251H718V255H866V253H880V255H1080V260Z" />
        {[350, 606].map((x) => <g key={`flower-${x}`} transform={`translate(${x} 253)`}>
          <path fill="#4d713e" d="M0 0V-9H2V0ZM5 0V-5H7V0Z" />
          <path fill="#f8e2b4" d="M-2-11H4V-7H-2ZM3-7H9V-3H3Z" />
          <path fill="#d0a49f" d="M0-10H2V-8H0ZM5-6H7V-4H5Z" />
        </g>)}
        {[48, 142, 310, 536, 720, 918].map((x, i) => <g key={x} transform={`translate(${x} 258)`}>
          <g className={styles.tuft} style={{ animationDelay: `${i * -.7}s` }}>
            <path d="M0 0V-8H-3V-14H0V-10H3V-4H5V-14H8V-20H10V-11H8V0ZM10 0V-6H13V-12H16V-6H14V0Z" />
            <path fill="#9cad5b" d="M5 0V-10H7V-16H9V-10H8V0Z" />
          </g>
        </g>)}
      </g>
      {[{ x: 140, y: 104 }, { x: 660, y: 138 }].map(({ x, y }, i) => <g key={x} transform={`translate(${x} ${y})`} className={i ? styles.secondButterfly : undefined}>
        <g className={styles.flight} style={{ animationDelay: `${i * -12}s`, color: i ? "#967bb4" : "#d69a50" }}>
          <g className={styles.butterfly}>
          <g className={styles.wings}>
            <svg x="-9" y="-8" width="18" height="13.5" viewBox="28 36 72 54" overflow="visible">
              <image href="/worlds/home-magicpixel/butterfly-detail.png" width="128" height="128" />
            </svg>
          </g>
          </g>
        </g>
      </g>)}
    </svg>
  );
}
