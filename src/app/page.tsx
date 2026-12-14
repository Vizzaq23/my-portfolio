import { pageMetadata } from "@/lib/page-metadata";
import HeroClouds from "@/components/HeroClouds";
import HomeDaylight from "@/components/HomeDaylight";
import PlayableHero from "@/components/PlayableHero";
import HeroProfile from "@/components/HeroProfile";
import WorldMotion from "@/components/WorldMotion";
import RetroSky from "@/components/RetroSky";

import styles from "./home-refresh.module.css";

export const metadata = pageMetadata(
  "/",
  "Quintin Vizza — Software Engineer",
  "I build full-stack tools, interactive games and software that connects to hardware. Explore my One Piece card tracker, team pinball machine and other projects.",
  "home",
);

export default function Home() {
  return (
    <>
      <WorldMotion />

      <HomeDaylight
        className={`${styles.hero} hero-cursor-zone relative flex flex-col items-center overflow-hidden px-4 text-center`}
      >
        <HeroClouds />
        <RetroSky world="home" />

        <HeroProfile />

        <PlayableHero />


      </HomeDaylight>
      <div id="hero-game-controls" className={styles.levelControls} role="group" aria-label="Level controls" />

    </>
  );
}
