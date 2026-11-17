import SceneryToggle from "@/components/SceneryToggle";
import ScrambleReveal from "@/components/ScrambleReveal";
import ArcadeHover from "@/components/ArcadeHover";

import styles from "@/app/home-refresh.module.css";
import PixelCard from "@/components/ui/pixel-card/PixelCard";
import HeroRender from "@/components/HeroRender";

export default function HeroProfile() {
  return (
    <HeroRender className={`${styles.heroCopy} hero-copy relative z-10 mx-auto`}>
      <div className="hero-profile-main">
        <h1 aria-label="Quintin Vizza.">
          <ScrambleReveal text="Quintin" />
          <br />
          <ScrambleReveal text="Vizza" />
          <span className="hero-title-dot">.</span>
        </h1>
        <p className={`hero-role ${styles.role}`}>
          <span className={styles.roleScope}><ScrambleReveal text="Full-stack" /></span>{" "}
          <span className={styles.roleTitle}><ScrambleReveal text="Software engineer" /><span className={styles.roleDot}>.</span></span>
        </p>
        <p className="hero-description"><ScrambleReveal text="From full-stack apps to real-world game systems. Built with an engineer’s mindset and a player’s curiosity." /></p>
        <div className="hero-actions">
          <a href="#projects" className="dev-button dev-button-primary no-underline">View projects <span aria-hidden="true">↓</span></a>
          <a href="/resume" className="dev-button dev-button-outline no-underline">View résumé <span aria-hidden="true">↗</span></a>
          <a href="#contact" className="hero-contact-link no-underline">Get in touch <span aria-hidden="true">→</span></a>
        </div>
        <p className="availability"><span aria-hidden="true" /> Open to software engineering roles</p>
        <p className={`${styles.location} hero-location`}>NYC · Long Island · Remote</p>
      </div>
      <ArcadeHover as="aside" illuminated className="hero-proof" label="Engineering at a glance">
        <PixelCard className="hero-pixel-card" variant="yellow" gap={18} pixelSize={3} fade={1} glow={0.12} opacity={0.7} origin="pointer" revealDuration={450} intro={false}>
        <p className={styles.proofTitle}><ScrambleReveal text="A little about the player" /></p>
        <dl>
          <div><dt><ScrambleReveal text="Production experience" /></dt><dd><strong><ScrambleReveal text="Sentari AI" /></strong><span>Software Engineering Intern · 2025</span><span>Contributed to a platform serving 500+ active users.</span></dd></div>
          <div><dt><ScrambleReveal text="Core stack" /></dt><dd><strong className="hero-stack">TypeScript · React · Next.js<br />Python · C# · SQL</strong></dd></div>
          <div><dt><ScrambleReveal text="Engineering foundation" /></dt><dd><strong><ScrambleReveal text="B.S. Computer Engineering" /></strong><span>Sacred Heart University · 2026</span></dd></div>
        </dl>
        <div className="scenery-controls"><SceneryToggle /></div>
        </PixelCard>
      </ArcadeHover>
    </HeroRender>
  );
}
