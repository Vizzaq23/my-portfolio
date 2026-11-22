import SceneryToggle from "@/components/SceneryToggle";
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
        <p className={styles.introLabel}>Software × game systems</p>
        <h1 aria-label="Quintin Vizza.">
          <ScrambleReveal text="Quintin" duration={550} />
          <br />
          <ScrambleReveal text="Vizza" duration={550} />
          <span className="hero-title-dot">.</span>
        </h1>
        <p className={`hero-role ${styles.role}`}>
          <span className={styles.roleScope}>Full-stack</span>{" "}
          <span className={styles.roleTitle}>Software engineer<span className={styles.roleDot}>.</span></span>
        </p>
        <p className="hero-description">From full-stack apps to real-world game systems. Built with an engineer’s mindset and a player’s curiosity.</p>
        <div className="hero-actions">
          <a href="/castle" className="dev-button dev-button-primary no-underline">Enter castle <span aria-hidden="true">→</span></a>
          <a href="/resume" className="dev-button dev-button-outline no-underline">View résumé <span aria-hidden="true">↗</span></a>
          <a href="/contact" className="hero-contact-link no-underline">Get in touch <span aria-hidden="true">→</span></a>
        </div>
        <p className="availability"><span aria-hidden="true" /> Open to software engineering roles</p>
        <p className={`${styles.location} hero-location`}>NYC · Long Island · Remote</p>
      </div>
      <aside className="hero-proof" aria-label="Engineering at a glance">
        <div>
        <div className={styles.profileHeader}>
          <p className={styles.proofTitle}>A little about the player</p>
        </div>
        <dl>
          <div><dt>Production experience</dt><dd><strong>Sentari AI</strong><span>Software Engineering Intern · 2025</span><span>Contributed to a platform serving 500+ active users.</span></dd></div>
          <div><dt>Core stack</dt><dd><TitleCardSkills /></dd></div>
          <div><dt>Engineering foundation</dt><dd><strong>B.S. Computer Engineering</strong><span>Sacred Heart University · 2026</span></dd></div>
        </dl>
        <div className="scenery-controls"><SceneryToggle /></div>
        </div>
      </aside>
      <div id="hero-game-controls" className={styles.gameControlsSlot} />
    </HeroRender>
  );
}
