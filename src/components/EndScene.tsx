import styles from "./hero-landscape.module.css";
import Link from "next/link";
import CastleArtwork from "./CastleArtwork";

export default function EndScene() {
  return (
    <div className="level-finish">
      <div className="level-flagpole" aria-hidden="true">
        <svg className="flagpole-art" viewBox="104 0 48 256" width="36" height="192"><image href="/worlds/home-magicpixel/flagpole-detail.png" width="256" height="256" /></svg>
        <span className={`level-pennant ${styles.flag}`}>
          <svg viewBox="7 27 112 78" width="56" height="39" aria-hidden="true"><image href="/worlds/home-magicpixel/flag-detail.png" width="128" height="128" /></svg>
        </span>
        <span className="flag-base" />
      </div>
      <Link href="/castle" aria-label="Enter the castle — projects, about and experience" title="Enter the castle" className={`${styles.castleEntrance} pointer-events-auto block focus-visible:outline-2 focus-visible:outline-offset-4`}>
        <svg aria-hidden="true" className="level-castle retro-castle" viewBox="0 0 80 76" width="200" height="190">
          <defs>
            <g id="castle-art"><CastleArtwork /></g>
            <clipPath id="castle-left-leaf"><path d="M30 71V53h1v-4h3v-3h4v-1h2v26Z" /></clipPath>
            <clipPath id="castle-right-leaf"><path d="M40 45h2v1h4v3h3v4h1v18H40Z" /></clipPath>
          </defs>
          <use href="#castle-art" />
          <path fill="#302c40" d="M30 71V53h1v-4h3v-3h4v-1h4v1h4v3h3v4h1v18Z" />
          <g className={styles.cardPeek} aria-hidden="true">
            <path fill="#ffc969" stroke="#483545" d="M37 66h8v6h-8z" />
            <path fill="#43668b" d="M38 68h6v3h-6z" />
            <path fill="#fff0bd" d="M39 69h2v1h-2z" />
          </g>
          <g className={styles.leftDoor} style={{transformOrigin:"30px 71px"}}><use href="#castle-art" clipPath="url(#castle-left-leaf)" /></g>
          <g className={styles.rightDoor} style={{transformOrigin:"50px 71px"}}><use href="#castle-art" clipPath="url(#castle-right-leaf)" /></g>
        </svg>
        <span className={styles.marquee} aria-hidden="true">Projects</span>
        <span className={styles.spill} aria-hidden="true" />
      </Link>
    </div>
  );
}
