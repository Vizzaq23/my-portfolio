import Link from "next/link";
import Image from "next/image";
import type { ReactNode } from "react";
import { mapLink, projects, type Project } from "@/data/projects";
import { islandImage } from "@/lib/project-map-route";
import ProjectDemo from "@/components/ProjectDemo";
import styles from "./case.module.css";

export default function ProjectPage({ project, role, children }: {
  project: Project;
  role?: string;
  children: ReactNode;
}) {
  const { id, title, year, category, image, imageAlt, summary, link, linkLabel, status, tags } = project;
  const number = String(projects.findIndex(p => p.id === id) + 1).padStart(2, "0");
  const demo = id === "adaptive-shooter" || id === "tcg-shelf";
  return (
    <div className={styles.sea}>
      <article className={styles.case}>
        <div className={styles.breadcrumb}>
          <Link href={mapLink(id)} prefetch={false}>
            <Image src={islandImage(id)} alt="" width={40} height={40} unoptimized />
            ← Back to {project.shortTitle ?? title} on the map
          </Link>
          <span>World 02 · Level {number}</span>
        </div>
        <header className={styles.intro}>
          <div>
            <p className={styles.category}>{category} · {year}</p>
            <h1>{title}</h1>
            <p className={styles.lead}>{role ?? summary}</p>
            {status && <p className={styles.status}>{status}</p>}
            <div className={styles.actions}>
              {link && <a href={link} target="_blank" rel="noopener noreferrer">{linkLabel} ↗</a>}
              {id === "tcg-shelf" && <a href="https://github.com/Vizzaq23/TCG">Source code ↗</a>}
              {id === "pinball" && <a href="#scoring">Try the scoring rule ↓</a>}
              {id === "adaptive-shooter" && <a href="https://vizzaq23.itch.io/adaptive-shooter">Original prototype ↗</a>}
            </div>
          </div>
          <div className={styles.artifact}>
            {demo ? <ProjectDemo id={id} title={title} image={image} imageAlt={imageAlt} /> :
              <figure>
                <div className={styles.photo} data-pinball={id === "pinball" || undefined}>
                  <Image src={image} alt={imageAlt} fill unoptimized={image.endsWith(".svg")}
                    sizes="(max-width: 760px) 94vw, 520px" loading="eager" />
                  {id === "pinball" && <Image src="/demos/pinball-reveal.webp" alt="The playfield and its red bumpers" width={596} height={318} unoptimized />}
                </div>
                <figcaption>{imageAlt}{id === "pinball" && <> · <a href="https://www.linkedin.com/feed/update/urn:li:activity:7453827527732539392/">Watch the team showcase ↗</a></>}</figcaption>
              </figure>}
          </div>
        </header>
        <div className={styles.paper}>
          <p className={styles.stack}>{tags.join("  ·  ")}</p>
          {children}
        </div>
        <nav aria-label="After this project" className={styles.end}>
          <Link href={mapLink(id)} prefetch={false}>← Return to the map</Link>
          <a href="/resume">Résumé</a>
          <Link href="/contact">Contact me →</Link>
        </nav>
      </article>
    </div>
  );
}
