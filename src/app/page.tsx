import HeroClouds from "@/components/HeroClouds";
import HeroSun from "@/components/HeroSun";
import PlayableHero from "@/components/PlayableHero";
import HeroProfile from "@/components/HeroProfile";
import WorldMotion from "@/components/WorldMotion";
import RetroSky from "@/components/RetroSky";
import OnePieceEasterEgg from "@/components/OnePieceEasterEgg";
import styles from "./home-refresh.module.css";


export default function Home() {
  return (
    <>
      <WorldMotion />

      <section
        id="top"
        className={`${styles.hero} hero-cursor-zone relative flex flex-col items-center overflow-hidden px-4 text-center`}
      >
        <HeroClouds />
        <HeroSun />
        <RetroSky world="home" />

        <HeroProfile />

        <PlayableHero />
        <OnePieceEasterEgg kind="nami" />

      </section>
      <div id="hero-game-controls" className={styles.levelControls} role="group" aria-label="Level controls" />

    </>
  );
}
