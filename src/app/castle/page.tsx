import Link from "next/link";
import Projects from "@/components/Projects";
import WorldMotion from "@/components/WorldMotion";

export const metadata = { title: "The Castle" };

export default function CastlePage() {
  return (
    <div className="pt-20">
      <WorldMotion />
      <h1 className="sr-only">The castle — projects, about and experience</h1>
      <div id="projects" className="scroll-mt-20"><Projects /></div>
      <div className="bg-[#162b42] px-5 text-[#fff5d9]">
        <div className="mx-auto grid max-w-4xl divide-y divide-white/20 py-3 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
          <section id="about" className="scroll-mt-24 py-5 sm:pr-8">
            <h2 className="text-lg font-bold">About Quintin</h2>
            <p className="my-2 text-sm">I build full-stack software and playable systems.</p>
            <Link href="/player-stats" className="text-sm font-semibold text-amber-200 underline">Player stats →</Link>
          </section>
          <section id="experience" className="scroll-mt-24 py-5 sm:pl-8">
            <h2 className="text-lg font-bold">Experience &amp; education</h2>
            <p className="my-2 text-sm">Sentari AI · B.S. Computer Engineering</p>
            <Link href="/player-stats#experience" className="text-sm font-semibold text-amber-200 underline">View timeline →</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
