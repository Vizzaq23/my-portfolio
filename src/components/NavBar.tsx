"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IconBriefcase2, IconMail } from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { trackPortfolioEvent } from "@/lib/analytics";
import styles from "./nav-bar.module.css";

const destinations: Record<string, string> = {
  about: "/player-stats#about",
  experience: "/player-stats#experience",
  contact: "/contact",
  projects: "/castle#projects",
  "all-projects": "/castle#all-projects",
};

export default function NavBar() {
  const pathname = usePathname();
  const router = useRouter();
  const castle = pathname === "/castle";
  const [statsSection, setStatsSection] = useState("about");

  useEffect(() => {
    function followOldLink() {
      const id = location.hash.slice(1);
      if (pathname === "/" || (castle && ["about", "experience", "contact"].includes(id))) {
        if (Object.hasOwn(destinations, id)) router.replace(destinations[id]);
      }
    }
    followOldLink();
    window.addEventListener("hashchange", followOldLink);
    return () => window.removeEventListener("hashchange", followOldLink);
  }, [castle, pathname, router]);

  useEffect(() => {
    if (pathname !== "/player-stats") return;
    function updateSection() {
      const top = document.getElementById("experience")?.getBoundingClientRect().top ?? Infinity;
      setStatsSection(top <= 160 ? "experience" : "about");
    }
    const frame = requestAnimationFrame(updateSection);
    window.addEventListener("scroll", updateSection, { passive: true });
    window.addEventListener("resize", updateSection);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateSection);
      window.removeEventListener("resize", updateSection);
    };
  }, [pathname]);

  return <header className={styles.header}>
    <nav className={styles.nav} aria-label="Primary">
      <Link href="/#top" aria-label="QV — Quintin Vizza home" className={styles.mark}>QV</Link>
      <Link href={destinations.projects} aria-current={castle ? "page" : undefined}>Projects</Link>
      <Link href={destinations.about} aria-current={pathname === "/player-stats" && statsSection === "about" ? "location" : undefined}>About</Link>
      <Link href={destinations.experience} aria-label="Experience" aria-current={pathname === "/player-stats" && statsSection === "experience" ? "location" : undefined}>
        <IconBriefcase2 className={styles.compactIcon} size={17} aria-hidden="true" /><span className={styles.fullLabel}>Experience</span>
      </Link>
      <Link href={destinations.contact} aria-label="Contact" aria-current={pathname === "/contact" ? "page" : undefined}>
        <IconMail className={styles.compactIcon} size={17} aria-hidden="true" /><span className={styles.fullLabel}>Contact</span>
      </Link>
      <a href="/resume" onClick={() => trackPortfolioEvent("resume_click", { source: "nav" })}>Résumé</a>
    </nav>
  </header>;
}
