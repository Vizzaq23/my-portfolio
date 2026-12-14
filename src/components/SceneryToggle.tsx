"use client";

import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";

const key = "portfolio-scenery-paused";
const Scenery = createContext({ paused: false, reduced: false, toggle: () => {} });

export function SceneryProvider({ children }: { children: ReactNode }) {
  const preference = useRef(false);
  const [state, setState] = useState({ paused: false, reduced: false });

  useLayoutEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    try { preference.current = sessionStorage.getItem(key) === "true"; } catch { /* Use in-memory state. */ }
    function sync() {
      const paused = preference.current || media.matches;
      document.documentElement.dataset.sceneryPaused = String(paused);
      setState({ paused, reduced: media.matches });
    }
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  function toggle() {
    if (state.reduced) return;
    const paused = !preference.current;
    preference.current = paused;
    try { sessionStorage.setItem(key, String(paused)); } catch { /* Storage is optional. */ }
    document.documentElement.dataset.sceneryPaused = String(paused);
    setState({ paused, reduced: false });
  }
  return <Scenery.Provider value={{ ...state, toggle }}>{children}</Scenery.Provider>;
}

export function useScenery() {
  return useContext(Scenery);
}

export default function SceneryToggle() {
  const { paused, reduced, toggle } = useScenery();
  return (
    <button type="button" className="scenery-toggle" disabled={reduced} onClick={toggle}
      aria-pressed={paused}>
      {reduced ? "Reduced motion enabled" : paused ? "Resume scenery" : "Pause scenery"}
    </button>
  );
}
