import { notFound } from "next/navigation";
import { projects, projectPath } from "@/data/projects";
import { pageMetadata } from "@/lib/page-metadata";
import ProjectPage from "../ProjectPage";
import BumperTrace from "../BumperTrace";

type Props = { params: Promise<{ id: string }> };

const pages = projects.filter(p => p.id !== "tcg-shelf");
export const dynamicParams = false;
export const generateStaticParams = () => pages.map(({ id }) => ({ id }));

async function getProject({ params }: Props) {
  const { id } = await params;
  return pages.find(p => p.id === id) ?? notFound();
}

export async function generateMetadata(props: Props) {
  const project = await getProject(props);
  return pageMetadata(projectPath(project.id), project.title, project.summary, project.id);
}

export default async function Project(props: Props) {
  const project = await getProject(props);
  const pinball = project.id === "pinball";
  return (
    <ProjectPage project={project} role={pinball
      ? "I led software development on our team’s full-size pinball machine. I connected the playfield switches to a Raspberry Pi scoreboard built with Python and Pygame."
      : undefined}>
      {pinball && (
        <section id="scoring">
          <h2>Three signals. How many points?</h2>
          <p>A switch can send more than one signal for a hit. I gave each bumper its own 300 ms cooldown. Each accepted hit adds 500 points, updates the scoreboard and plays a sound.</p>
          <BumperTrace />
          <p>The keyboard and physical switches call the same scoring function. The example follows that function with chosen timestamps. Testing the real switches still matters, since two genuine hits less than 300 ms apart on the same bumper also count as one.</p>
          <p><a href="https://github.com/Vizzaq23/pinball-scoreboard/blob/f5e171e7317e84725de08a4b210d1b4e7bfb8dc3/game.py#L372-L381">Read the scoring function ↗</a></p>
        </section>
      )}
      <section>
        <h2>{pinball ? "My part in the team build" : "What I worked on"}</h2>
        <ul>{project.highlights.map(line => <li key={line}>{line}</li>)}</ul>
        {project.detail && <p>{project.detail}</p>}
        {project.id === "adaptive-shooter" && <p>The original public prototype and the September 2026 recording cover different builds. The video opens with “AI Aim Balancer” and shows Flick and Tracking sessions from a newer local build. <a href="https://github.com/Vizzaq23/AdpativeShooter/blob/726873116501c2b674a3b73869014c17551cfcdc/README.md#L28-L32">Compare the versions ↗</a></p>}
        {project.id === "game-balancer" && <p>The 2025 prototype used Flask and Streamlit. The <a href="https://github.com/Vizzaq23/ai-game-balancer-/blob/ecb5909d7b86b601e78f3eab07226ff76fb1495a/README.md#L34-L42">later dashboard</a> uses React and TypeScript with a Flask backend and offers synthetic demo data.</p>}
      </section>
    </ProjectPage>
  );
}
