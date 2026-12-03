import HeroClouds from "@/components/HeroClouds";
import HomeDaylight from "@/components/HomeDaylight";
import PlayableHero from "@/components/PlayableHero";
import HeroProfile from "@/components/HeroProfile";
import WorldMotion from "@/components/WorldMotion";
import RetroSky from "@/components/RetroSky";

import styles from "./home-refresh.module.css";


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
