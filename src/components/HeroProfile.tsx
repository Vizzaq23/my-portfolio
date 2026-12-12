import sceneryStyles from "./playable-hero.module.css";
import Link from "next/link";
import { IconBuildingCastle, IconArrowUpRight, IconBriefcase, IconCode, IconSchool } from "@tabler/icons-react";

import styles from "@/app/home-refresh.module.css";
import HeroRender from "@/components/HeroRender";
import TitleCardEffects from "./TitleCardEffects";
import cardStyles from "./title-card.module.css";

export default function HeroProfile() {
  return (
    <HeroRender className={`${styles.heroCopy} ${cardStyles.surface} hero-copy relative z-10 mx-auto`}>
      <TitleCardEffects />
      <div className="hero-profile-main">
        <p className={styles.introLabel}><bdi>Software × game systems</bdi></p>
        <h1 aria-label="Quintin Vizza.">
          <bdi>Quintin</bdi>
          <br />
          <bdi>Vizza</bdi>
          <span className="hero-title-dot">.</span>
        </h1>
        <p className={`hero-role ${styles.role}`}>
          <span className={styles.roleScope}><bdi>Full-stack</bdi></span>{" "}
          <span className={styles.roleTitle}><bdi>Software engineer</bdi><span className={styles.roleDot}>.</span></span>
        </p>
        <p className="hero-description"><bdi>From full-stack apps to real-world game systems. Built with an engineer’s mindset and a player’s curiosity.</bdi></p>
        <div className="hero-actions">
          <Link href="/castle" data-castle-preview="" style={{transform:"none"}} className={`dev-button dev-button-primary no-underline ${sceneryStyles.projectButton}`}><IconBuildingCastle size={18} stroke={1.8} aria-hidden="true" /> <bdi>View projects</bdi></Link>
          <a href="/resume" className="hero-contact-link no-underline"><bdi>Résumé</bdi> <IconArrowUpRight size={18} stroke={1.8} aria-hidden="true" /></a>
        </div>
        <Link href="/contact" className={styles.availabilityButton}><span className={styles.availabilityDot} aria-hidden="true" />Open to software engineering roles<IconArrowUpRight size={16} stroke={1.8} aria-hidden="true" /></Link>
        <p className={`${styles.location} hero-location`}><bdi>NYC · Long Island · Remote</bdi></p>
      </div>
      <aside className={`hero-proof ${styles.profileDetails}`} aria-label="Engineering at a glance">
        <div className={styles.profileHeader}>
          <p className={styles.proofTitle}>A little about me</p>
        </div>
        <dl>
          <div>
            <dt><IconBriefcase size={20} stroke={1.8} aria-hidden="true" />Sentari AI</dt>
            <dd><span>Software Engineering Intern · 2025</span><p>Helped build a platform serving <strong>500+ active users.</strong></p></dd>
          </div>
          <div>
            <dt><IconCode size={20} stroke={1.8} aria-hidden="true" />Tools I build with</dt>
            <dd><p>TypeScript · React · Next.js<br />Python · C# · SQL</p><span>Full-stack apps &amp; game systems</span></dd>
          </div>
          <div>
            <dt><IconSchool size={20} stroke={1.8} aria-hidden="true" />B.S. Computer Engineering</dt>
            <dd><span>Sacred Heart University · 2026</span></dd>
          </div>
        </dl>
      </aside>
    </HeroRender>
  );
}
