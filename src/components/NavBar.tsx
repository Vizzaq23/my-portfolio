"use client";

import { useEffect, useState } from "react";
import PillNav from "./reactbits/PillNav";
import { ScrollProgress } from "@/components/magicui/scroll-progress";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { trackPortfolioEvent } from "@/lib/analytics";
import styles from "./nav-bar.module.css";

const sections = ["projects", "about", "experience"];

const navItems = ["Projects", "About", "Experience", "Contact"].map(label => ({ label, href: label === "Contact" ? "/contact" : label === "Projects" ? "/castle" : "/castle#" + label.toLowerCase() }));

export default function NavBar() {
  const [active, setActive] = useState("top");

  const pathname = usePathname();


  useEffect(() => {
    if (pathname === "/") {
      const followOldLink = () => {
        const hash = window.location.hash;
        if (hash === "#contact") window.location.replace("/contact");
        else if (["#projects", "#all-projects", "#about", "#experience"].includes(hash)) window.location.replace("/castle" + hash);
      };
      followOldLink();
      window.addEventListener("hashchange", followOldLink);
      return () => window.removeEventListener("hashchange", followOldLink);
    }
    if (pathname !== "/castle") return;
    let frame = 0;
    const update = () => {
      const marker = (document.querySelector(".site-header")?.getBoundingClientRect().height ?? 80) + 100;
      let current = "projects";
      sections.forEach((id) => {
        if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= marker) current = id;
      });
      setActive(current);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  const homeActive = pathname === "/";
  return (
    <header className={`site-header ${styles.header}`}>
      <div className={styles.toolbar}>
        <div className={styles.navSpace}>
          <PillNav
            logo={<span className={styles.brandMark} data-home={homeActive}>QV</span>}
            logoAlt="Quintin Vizza — home" logoHref="/#top"
            linkComponent={Link} ariaLabel="Primary"
            items={navItems} activeHref={pathname === "/castle" ? (active === "about" || active === "experience" ? "/castle#" + active : "/castle") : pathname === "/contact" ? "/contact" : ""}
            layout="split" theme="light" surface="solid" size="lg"
            hoverEffect="fill" indicator="dot" intro={false}
            barColor="#fff3d2" textColor="#232a4a"
            highlightColor="#f4cc99" highlightTextColor="#232a4a"
            className={styles.pills}
          />
          <Link className={styles.brandName} href="/#top">Quintin Vizza</Link>
        </div>
        <a href="/resume" className={styles.resume} onClick={() => trackPortfolioEvent("resume_click", { source: "nav" })}>Résumé ↗</a>
      </div>
      <ScrollProgress className="reading-progress" aria-hidden="true" />
    </header>
  );
}