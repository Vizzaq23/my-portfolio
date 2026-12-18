"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IconBriefcase2, IconMail } from "@tabler/icons-react";
import { useEffect } from "react";
import { trackPortfolioEvent } from "@/lib/analytics";
import styles from "./nav-bar.module.css";

const destinations: Record<string, string> = {
  about: "/player-stats#about",
  experience: "/experience#experience",
  contact: "/contact",
  projects: "/castle#projects",
  "all-projects": "/castle#all-projects",
};

export default function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const castle = pathname === "/castle";

  useEffect(() => {
    function followOldLink() {
      const id = location.hash.slice(1);
      if (pathname === "/" || (castle && ["about", "experience", "contact"].includes(id))) {
        if (!Object.hasOwn(destinations, id)) return;
        if (id === "projects" || id === "all-projects") router.replace(destinations[id]);
        else window.location.replace(destinations[id]);
      }
    }
    followOldLink();
    window.addEventListener("hashchange", followOldLink);
    return () => window.removeEventListener("hashchange", followOldLink);
  }, [castle, pathname, router]);

  return <header className={styles.header}>
    <nav className={styles.nav} aria-label="Primary">
      <Link href="/#top" aria-label="QV — Quintin Vizza home" className={styles.mark}>QV</Link>
      <Link href={destinations.projects} aria-current={castle ? "page" : undefined}>Projects</Link>
      <a href={destinations.about}>About</a>
      <a href={destinations.experience} aria-label="Experience">
        <IconBriefcase2 className={styles.compactIcon} size={17} aria-hidden="true" /><span className={styles.fullLabel}>Experience</span>
      </a>
      <a href={destinations.contact} aria-label="Contact">
        <IconMail className={styles.compactIcon} size={17} aria-hidden="true" /><span className={styles.fullLabel}>Contact</span>
      </a>
      <a href="/resume" onClick={() => trackPortfolioEvent("resume_click", { source: "nav" })}>Résumé</a>
    </nav>
  </header>;
}
