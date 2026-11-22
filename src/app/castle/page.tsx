import About from "@/components/About";
import Experience from "@/components/Experience";
import Projects from "@/components/Projects";
import WorldMotion from "@/components/WorldMotion";

export const metadata = { title: "The Castle" };

export default function CastlePage() {
  return (
    <div className="pt-20">
      <WorldMotion />
      <h1 className="sr-only">The castle — projects, about and experience</h1>
      <div id="projects" className="scroll-mt-20"><Projects /></div>
      <About />
      <Experience />
    </div>
  );
}
