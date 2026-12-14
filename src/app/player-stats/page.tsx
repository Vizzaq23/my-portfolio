import { pageMetadata } from "@/lib/page-metadata";
import Experience from "@/components/Experience";
import About from "@/components/About";
import WorldMotion from "@/components/WorldMotion";

export const metadata = pageMetadata(
  "/player-stats",
  "Player stats — Experience and education",
  "My computer engineering background, software engineering internships and experience connecting software to hardware.",
  "player-stats",
);

export default function PlayerStatsPage() {
  return (
    <>
      <WorldMotion />
      <About playerStats />
      <Experience />
    </>
  );
}
