import styles from "./hero-landscape.module.css";

export default function EndScene() {
  return (
    <div className="level-finish">
      <div className="level-flagpole" aria-hidden="true">
        <span className={`level-pennant ${styles.flag}`}><i /></span>
        <span className="flag-base" />
      </div>
      <a href="/castle" aria-label="Enter the castle — projects, about and experience" title="Enter the castle" className={`${styles.castleEntrance} pointer-events-auto block focus-visible:outline-2 focus-visible:outline-offset-4`}>
        <svg aria-hidden="true" className="level-castle retro-castle" viewBox="0 0 80 76" width="200" height="190">
          <defs>
            <image id="castle-art" href="/worlds/home-magicpixel/castle.png" width="80" height="76" preserveAspectRatio="none" />
            <clipPath id="castle-left-leaf"><path d="M34 73V54h2v-1h1v-1h1v-2h3v23Z" /></clipPath>
            <clipPath id="castle-right-leaf"><path d="M41 50h3v2h1v1h1v1h1v19h-6Z" /></clipPath>
          </defs>
          <use href="#castle-art" />
          <path fill="#302c40" d="M34 73V54h2v-1h1v-1h1v-2h6v2h1v1h1v1h1v19Z" />
          <g className={styles.cardPeek} aria-hidden="true">
            <path fill="#ffc969" stroke="#483545" d="M37 66h8v6h-8z" />
            <path fill="#43668b" d="M38 68h6v3h-6z" />
            <path fill="#fff0bd" d="M39 69h2v1h-2z" />
          </g>
          <g className={styles.leftDoor}><use href="#castle-art" clipPath="url(#castle-left-leaf)" /></g>
          <g className={styles.rightDoor}><use href="#castle-art" clipPath="url(#castle-right-leaf)" /></g>
        </svg>
        <span className={styles.marquee} aria-hidden="true">Projects</span>
        <span className={styles.spill} aria-hidden="true" />
      </a>
    </div>
  );
}
