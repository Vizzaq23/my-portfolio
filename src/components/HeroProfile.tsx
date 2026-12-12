import sceneryStyles from "./playable-hero.module.css";
import Image from "next/image";
import Link from "next/link";
import {
  IconBrandX, IconBrandLinkedin, IconBrandGithub,
  IconArrowUpRight, IconBrandCSharp, IconBrandNextjs, IconBrandPython,
  IconBrandReact, IconBrandTypescript, IconDatabase, IconMapPin,
} from "@tabler/icons-react";
import ProfileIcon from "./ProfileIcon";

import styles from "@/app/home-refresh.module.css";
import HeroRender from "@/components/HeroRender";
import TitleCardEffects from "./TitleCardEffects";
import cardStyles from "./title-card.module.css";

const profiles = [
  ["X", "https://x.com/qmviz23", IconBrandX],
  ["LinkedIn", "https://www.linkedin.com/in/quintin-vizza/", IconBrandLinkedin],
  ["GitHub", "https://github.com/Vizzaq23", IconBrandGithub],
] as const;

const toolkit = [
  ["TypeScript", IconBrandTypescript, "#185ca0"],
  ["React", IconBrandReact, "#006e8d"],
  ["Next.js", IconBrandNextjs, "#0a0a1f"],
  ["Python", IconBrandPython, "#27578a"],
  ["C#", IconBrandCSharp, "#7b2cbf"],
  ["SQL", IconDatabase, "#a6441a"],
] as const;

export default function HeroProfile() {
  return (
    <HeroRender className={`${styles.heroCopy} ${cardStyles.surface} hero-copy relative z-10 mx-auto`}>
      <TitleCardEffects />
      <div className={`hero-profile-main ${cardStyles.paper}`}>
        <p className={`${styles.introLabel} ${cardStyles.kicker}`}><ProfileIcon kind="pad" size={26} /><bdi>Software × game systems</bdi></p>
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
          <Link href="/castle" data-castle-preview="" style={{transform:"none"}} className={`dev-button dev-button-primary no-underline ${sceneryStyles.projectButton}`}><ProfileIcon kind="castle" size={21} /> <bdi>View projects</bdi></Link>
          <a href="/resume" className="hero-contact-link no-underline"><ProfileIcon kind="file" size={20} /><bdi>Résumé</bdi> <IconArrowUpRight size={18} stroke={1.8} aria-hidden="true" /></a>
        </div>
        <Link href="/contact" className={styles.availabilityButton}><span className={styles.availabilityDot} aria-hidden="true" />Open to software engineering roles<IconArrowUpRight size={16} stroke={1.8} aria-hidden="true" /></Link>
        <p className={`${styles.location} hero-location`}><IconMapPin size={16} stroke={2} aria-hidden="true" /><bdi>NYC · Long Island · Remote</bdi></p>
        <nav aria-label="Social profiles" className={cardStyles.socials}>
          {profiles.map(([label, url, Mark]) => (
            <a key={label} href={url} target="_blank" rel="noopener noreferrer"
              aria-label={(label === "X" ? "X @qmviz23" : label) + " profile (opens in a new tab)"}>
              <Mark size={22} stroke={2} aria-hidden="true" />
              {label === "X" ? "@qmviz23" : label}
            </a>
          ))}
        </nav>
      </div>
      <aside className={cardStyles.profile} aria-label="Engineering at a glance">
        <dl>
          <div className={cardStyles.work}>
            <dt><Image src="/sentari.png" alt="" width={40} height={40} />Sentari AI</dt>
            <dd><span>Software Engineering Intern · 2025</span><p>Helped build a platform serving <strong>500+ active users.</strong></p></dd>
          </div>
          <div className={cardStyles.tools}>
            <dt><ProfileIcon kind="laptop" />Tools I build with</dt>
            <dd>
              <ul className={cardStyles.toolkit} aria-label="Technologies">
                {toolkit.map(([label, Mark, color]) => (
                  <li key={label}>
                    <Mark size={22} stroke={1.9} color={color} aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
              <span>Full-stack apps &amp; game systems</span>
            </dd>
          </div>
          <div className={cardStyles.school}>
            <dt><Image src="/sacred-heart.svg" alt="Sacred Heart University" width={166} height={40} unoptimized /></dt>
            <dd><strong>B.S. Computer Engineering</strong> · 2026</dd>
          </div>
        </dl>
      </aside>
    </HeroRender>
  );
}
