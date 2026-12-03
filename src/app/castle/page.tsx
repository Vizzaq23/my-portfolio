import Projects from "@/components/Projects";
import styles from "@/components/map-wave.module.css";
import WorldMotion from "@/components/WorldMotion";

export const metadata = { title: "The Castle" };

export default function CastlePage() {
  return (
    <div className={styles.castleScene}>
      <WorldMotion />
      <h1 className="sr-only">The castle — project islands</h1>
      <div id="projects" tabIndex={-1} style={{ scrollMarginTop: 0 }}><Projects /></div>
    </div>
  );
}
