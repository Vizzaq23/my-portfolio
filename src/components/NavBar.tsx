"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { IconBuildingCastle, IconUserScan, IconBriefcase2, IconMail, IconFileText, IconMenu2, IconX } from "@tabler/icons-react";
import { usePathname } from "next/navigation";
import { trackPortfolioEvent } from "@/lib/analytics";
import styles from "./nav-bar.module.css";

const sections = ["projects", "about", "experience", "contact"];
const sectionIcons: Record<string, typeof IconMail> = { projects: IconBuildingCastle, about: IconUserScan, experience: IconBriefcase2, contact: IconMail };
const destinations: Record<string, string> = { projects: "/castle#projects", about: "/player-stats#about", experience: "/player-stats#experience", contact: "/contact" };

export default function NavBar() {
  const pathname = usePathname();
  const [active, setActive] = useState("about");
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (pathname === "/") {
      const followOldLink = () => {
        const hash = window.location.hash;
        if (hash === "#contact") window.location.replace("/contact");
        else if (["#about", "#experience"].includes(hash)) window.location.replace("/player-stats" + hash);
        else if (["#projects", "#all-projects"].includes(hash)) window.location.replace("/castle" + hash);
      };
      followOldLink();
      window.addEventListener("hashchange", followOldLink);
      return () => window.removeEventListener("hashchange", followOldLink);
    }
    if (pathname === "/castle") {
      const id = window.location.hash.slice(1);
      if (["about", "experience", "contact"].includes(id)) window.location.replace(destinations[id]);
    }
    if (pathname !== "/player-stats") return;
    let frame = 0;
    const update = () => {
      let current = "about";
      ["about", "experience"].forEach(id => {
        if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) <= 160) current = id;
      });
      setActive(current);
    };
    const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(update); };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [pathname]);

  const selected = pathname === "/castle" ? "projects" : pathname === "/contact" ? "contact" : pathname === "/player-stats" ? active : "";
  function navigate(event: MouseEvent<HTMLAnchorElement>, id: string) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    setOpen(false);
    setActive(id);
    if (destinations[id].split("#")[0] !== pathname) return;
    const section = document.getElementById(id);
    if (!section) return;
    event.preventDefault();
    window.history.pushState(null, "", destinations[id]);
    section.scrollIntoView({ behavior: "instant", block: "start" });
    section.focus({ preventScroll: true });
    setActive(id);
  }

  return (
    <motion.header layoutRoot className={"site-header " + styles.header}>
      <div className={styles.toolbar} onKeyDown={event => {
        if (event.key === "Escape" && open) { setOpen(false); menu.current?.focus(); }
      }}>
        <Link className={styles.brand} href="/#top" onClick={() => setOpen(false)} aria-label="Quintin Vizza — home">
          <span className={styles.brandMark}>QV</span><span className={styles.brandName}>Quintin Vizza</span>
        </Link>
        <button ref={menu} className={styles.toggle} aria-label="Navigation menu" aria-expanded={open} aria-controls="primary-navigation" onClick={() => setOpen(!open)}>{open ? <IconX size={18} stroke={1.8} aria-hidden="true" /> : <IconMenu2 size={18} stroke={1.8} aria-hidden="true" />}{open ? "Close" : "Menu"}</button>
        <LayoutGroup id="primary-navigation">
          <nav id="primary-navigation" aria-label="Primary" className={styles.navigation} data-open={open}>
            {sections.map(id => { const Icon=sectionIcons[id]; return <Link key={id} href={destinations[id]} className={styles.link} aria-current={selected === id ? "location" : undefined} onClick={event => navigate(event, id)}>
              {selected === id && <motion.span layoutId="glass-selection" initial={false} className={styles.selection} aria-hidden="true" transition={reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 38, mass: .8 }} style={{ borderRadius: 9 }}>
                <span className={styles.coin} />
              </motion.span>}
              <span className={styles.label}><Icon className={styles.navIcon} size={18} stroke={1.8} aria-hidden="true" />{id[0].toUpperCase() + id.slice(1)}</span>
            </Link>; })}
          </nav>
        </LayoutGroup>
        <a href="/resume" className={styles.resume} onClick={() => trackPortfolioEvent("resume_click", { source: "nav" })}><IconFileText size={18} stroke={1.8} aria-hidden="true" />Résumé</a>
      </div>
    </motion.header>
  );
}
