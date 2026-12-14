import { useLayoutEffect } from "react";

// Keep the scene mounted so pausing a dialog never resets the camera or the boat.
export function useMapCover(covered: boolean) {
  useLayoutEffect(() => {
    if (!covered) return;
    const root = document.documentElement;
    root.dataset.mapCovered = "true";
    return () => { delete root.dataset.mapCovered; };
  }, [covered]);
}

export function mapBlocked() {
  return document.hidden || document.documentElement.dataset.mapCovered === "true";
}

export function ambientMotion(reduced: MediaQueryList) {
  const { sceneryPaused, portfolioWalking } = document.documentElement.dataset;
  return !mapBlocked() && !reduced.matches && sceneryPaused !== "true" && portfolioWalking !== "true";
}

export function watchMapMotion(reduced: MediaQueryList, sync: () => void) {
  const observer = new MutationObserver(sync);
  observer.observe(document.documentElement, {
    attributes: true, attributeFilter: ["data-map-covered", "data-scenery-paused", "data-portfolio-walking"],
  });
  reduced.addEventListener("change", sync);
  document.addEventListener("visibilitychange", sync);
  return () => {
    observer.disconnect();
    reduced.removeEventListener("change", sync);
    document.removeEventListener("visibilitychange", sync);
  };
}
