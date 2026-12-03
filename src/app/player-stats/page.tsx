import Experience from "@/components/Experience";
import About from "@/components/About";
import WorldMotion from "@/components/WorldMotion";

export const metadata = { title: "Player stats" };

export default function PlayerStatsPage() {
  return (
    <>
      <WorldMotion />
      <About playerStats />
      <Experience />
    </>
  );
}
