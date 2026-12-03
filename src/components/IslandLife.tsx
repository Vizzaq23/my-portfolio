import type { ReactNode } from "react";
import styles from "./map-wave.module.css";

// Coordinates are local to each MagicPixel island. Animated props sit on the
// painted canopy, wharf or machine while the island and its hit area stay still.
const scenes: Record<string, ReactNode> = {
  lavender: <g className={styles.butterfly}><g className={styles.wings}><path d="M-4-3h3v1h1v3h-2v-1h-2zm5 1h3v3H2v1H0v-3h1z" fill="#ffd589"/><path d="M-3-2h2v1h-2zm5 1h1v1H2z" fill="#c0628b"/></g></g>,
  arcade: <g><path className={styles.crt} d="M40 41h5v1h-3v1h-2z" fill="#94ffc8"/><g className={styles.marquee} fill="#fff5a8"><path d="M34 26h2v2h-2zm5 2h2v2h-2zm5 2h2v2h-2zm5 2h2v2h-2z"/></g></g>,
  "sunny-hq": <g transform="translate(43 24)"><g className={styles.lens}><path d="M-4 0h3v-3h1v3h4v1H0v4h-1V1h-3z" fill="#fff4bd"/></g></g>,
  "game-balancer": <g transform="translate(58 31)"><g className={styles.balance}><path d="M-10 0 8 4m-18-4-3 8m3-8 3 8M8 4l-3 7m3-7 3 7" fill="none" stroke="#b78b44" strokeWidth=".8"/><path d="M-14 8h8l-2 2h-4zm18 3h8l-2 2H6z" fill="#f6c774"/></g></g>,
  "tcg-coach": <g transform="translate(25 34)"><path className={styles.flagFly} d="M0 0h8L6 2l1 1H0z" fill="#bf6453"/></g>,
  "adaptive-shooter": <g transform="translate(27 55)"><g className={styles.arrow}><path d="m0 0 14-5m-2 0 3-1-2 3" stroke="#fff0b4" fill="none" strokeWidth="1.1"/><path d="m0 0-2-1m2 1-1 2" stroke="#c35b45"/></g></g>,
  pinball: <g transform="translate(41 57)"><g className={styles.pinball}><path d="M0-1h2v2H0z" fill="#40506a"/><path d="M0-2h2v2H0z" fill="#fefad9"/></g><g className={styles.marquee} fill="#ffce65"><path d="M-11 -22h2v2h-2zm5 2h2v2h-2zm6 3h2v2H0z"/></g></g>,
  "trading-agent": <g transform="translate(74 25)"><g className={styles.hoist}><path d="M0 0v18" stroke="#5e5344" strokeWidth="1"/><path d="M-3 17h6v5h-6z" fill="#b7834c" stroke="#493c35" strokeWidth=".8"/><path d="m-3 17 6 5" stroke="#edbf7e"/></g></g>,
  "tcg-shelf": <g transform="translate(48 49)"><path className={styles.foil} d="m-6 0 1-2 6 2-1 2z" fill="#ffedb6"/></g>,
};
export default function IslandLife({id}:{id:string}) {
  return <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className={styles.life}>{scenes[id]}</svg>;
}
