import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Castle, FileText, Gamepad2, MapPin } from "lucide-react";
import { IconBrandGithubFilled, IconBrandLinkedinFilled, IconBrandXFilled } from "@tabler/icons-react";

import styles from "@/app/home-refresh.module.css";
import HeroRender from "./HeroRender";
import ProfileIcon from "./ProfileIcon";
import TitleCardEffects from "./TitleCardEffects";
import card from "./title-card.module.css";
import scenery from "./playable-hero.module.css";

const technologies = [
  ["TypeScript", "typescript"], ["React", "react"], ["Next.js", "nextjs"],
  ["Python", "python"], ["C#", "csharp"], ["SQL", "sql"],
] as const;

const profiles = [
  ["@qmviz23", "https://x.com/qmviz23", IconBrandXFilled],
  ["LinkedIn", "https://www.linkedin.com/in/quintin-vizza/", IconBrandLinkedinFilled],
  ["GitHub", "https://github.com/Vizzaq23", IconBrandGithubFilled],
] as const;

export default function HeroProfile() {
  return (
    <HeroRender className={`${styles.heroCopy} ${card.surface} hero-copy relative z-10 mx-auto`}>
      <TitleCardEffects />
      <header className={card.bar}>
        <p><Gamepad2 size={25} aria-hidden="true" />Software × game systems</p>
        <Link href="/contact">
          <span aria-hidden="true" />Open to software engineering roles
          <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </header>
      <div className={`hero-profile-main ${card.identity}`}>
        <h1 aria-label="Quintin Vizza.">
          <bdi>Quintin</bdi><br />
          <bdi>Vizza</bdi><span className="hero-title-dot">.</span>
        </h1>
        <p className={`hero-role ${styles.role}`}>
          <span className={styles.roleScope}>Full-stack</span>{" "}
          <span className={styles.roleTitle} data-walk-start="">Software engineer<span className={styles.roleDot}>.</span></span>
        </p>
        <p className="hero-description">I built <Link prefetch={false} href="/projects/tcg-shelf">TCG Shelf</Link> for card collectors and led software development for our team’s <Link prefetch={false} href="/projects/pinball">pinball machine</Link>.</p>
        <div className="hero-actions">
          <Link href="/castle" data-castle-preview="" className={`dev-button dev-button-primary no-underline ${scenery.projectButton}`}>
            <Castle size={20} aria-hidden="true" />View projects
          </Link>
          <a href="/resume" className="hero-contact-link no-underline">
            <FileText size={19} aria-hidden="true" /><bdi>Résumé</bdi><ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
        <p className={card.location}><MapPin size={16} aria-hidden="true" />NYC · Long Island · Remote</p>
        <nav aria-label="Social profiles" className={card.socials}>
          {profiles.map(([label, url, Mark]) => (
            <a key={label} href={url} target="_blank" rel="noopener noreferrer"
              aria-label={(label === "@qmviz23" ? "X @qmviz23" : label) + " profile (opens in a new tab)"}>
              <Mark size={22} aria-hidden="true" />{label}
            </a>
          ))}
        </nav>
      </div>
      <section className={card.profile} aria-label="Engineering at a glance">
        <dl>
          <div>
            <dt>Experience</dt>
            <dd>
              <div className={card.employer}>
                <Image src="/sentari.png" alt="" width={40} height={40} />
                <div><strong>Sentari AI</strong><p>Software Engineering Intern · 2025</p></div>
              </div>
              <p className={card.impact}>
                I built a SQL and Supabase dashboard to track referrals and retention.
                <strong><span>500+</span> active platform users</strong>
              </p>
            </dd>
          </div>
          <div>
            <dt>Toolkit</dt>
            <dd>
              <ul className={card.toolkit} aria-label="Technologies">
                {technologies.map(([label, slug]) => (
                  <li key={slug}><ProfileIcon slug={slug} label={label} /></li>
                ))}
              </ul>
            </dd>
          </div>
          <div>
            <dt>Education</dt>
            <dd className={card.school}>
              <Image src="/sacred-heart.svg" alt="Sacred Heart University" width={158} height={38} unoptimized />
              <p><strong>B.S. Computer Engineering</strong> · 2026</p>
            </dd>
          </div>
        </dl>
      </section>
    </HeroRender>
  );
}
