import sceneryStyles from "./playable-hero.module.css";
import ScrambleReveal from "@/components/ScrambleReveal";

import styles from "@/app/home-refresh.module.css";
import HeroRender from "@/components/HeroRender";
import TitleCardEffects from "./TitleCardEffects";
import TitleCardSkills from "./TitleCardSkills";
import cardStyles from "./title-card.module.css";

export default function HeroProfile() {
  return (
    <HeroRender className={`${styles.heroCopy} ${cardStyles.surface} hero-copy relative z-10 mx-auto`}>
      <TitleCardEffects />
      <div className="hero-profile-main">
        <p className={styles.introLabel}><ScrambleReveal text="Software × game systems" /></p>
        <h1 aria-label="Quintin Vizza.">
          <ScrambleReveal text="Quintin" duration={550} />
          <br />
          <ScrambleReveal text="Vizza" duration={550} />
          <span className="hero-title-dot">.</span>
        </h1>
        <p className={`hero-role ${styles.role}`}>
          <span className={styles.roleScope}><ScrambleReveal text="Full-stack" /></span>{" "}
          <span className={styles.roleTitle}><ScrambleReveal text="Software engineer" /><span className={styles.roleDot}>.</span></span>
        </p>
        <p className="hero-description"><ScrambleReveal text="From full-stack apps to real-world game systems. Built with an engineer’s mindset and a player’s curiosity." /></p>
        <div className="hero-actions">
          <a href="/castle" data-castle-preview="" style={{transform:"none"}} className={`dev-button dev-button-primary no-underline ${sceneryStyles.projectButton}`}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 16 16" fill="currentColor" shapeRendering="crispEdges"><path d="M1 3h2v2h2V3h2v4h2V3h2v2h2V3h2v11H9v-3H7v3H1z" /></svg> <bdi>View projects</bdi></a>
          <a href="/resume" className="hero-contact-link no-underline"><ScrambleReveal text="Résumé" /> <span aria-hidden="true">↗</span></a>
        </div>
        <p className="availability"><span aria-hidden="true" /><ScrambleReveal text="Open to software engineering roles" /></p>
        <p className={`${styles.location} hero-location`}><ScrambleReveal text="NYC · Long Island · Remote" /></p>
      </div>
      <aside className="hero-proof" aria-label="Engineering at a glance">
        <div>
        <div className={styles.profileHeader}>
          <p className={styles.proofTitle}><ScrambleReveal text="A little about the player" /></p>
        </div>
        <dl>
          <div><dt><ScrambleReveal text="Production experience" /></dt><dd><strong><ScrambleReveal text="Sentari AI" /></strong><span><ScrambleReveal text="Software Engineering Intern · 2025" /></span><span><ScrambleReveal text="Contributed to a platform serving 500+ active users." /></span></dd></div>
          <div><dt><ScrambleReveal text="Core stack" /></dt><dd><TitleCardSkills /></dd></div>
          <div><dt><ScrambleReveal text="Engineering foundation" /></dt><dd><strong><ScrambleReveal text="B.S. Computer Engineering" /></strong><span><ScrambleReveal text="Sacred Heart University · 2026" /></span></dd></div>
        </dl>
        </div>
      </aside>
    </HeroRender>
  );
}
