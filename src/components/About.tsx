import WorldLabel from "@/components/WorldLabel";
import Link from "next/link";
import RetroAbout from "@/components/RetroAbout";
import GitHubHeatmap from "@/components/GitHubHeatmap";
import AboutFloor from "@/components/AboutFloor";
import OnePieceEasterEgg from "@/components/OnePieceEasterEgg";
import { HoverEffect } from "@/components/ui/card-hover-effect";

export default function About({ playerStats = false }: { playerStats?: boolean }) {
  return (
    <section id="about" aria-labelledby="about-heading" className="about-sky-world relative overflow-hidden px-4">
      <RetroAbout />
      <OnePieceEasterEgg kind="zoro" />
      <div className="about-profile-panel relative z-10 mx-auto">
        <div className="section-heading section-heading-dark">
          <WorldLabel world={3} subtitle="Player Profile" tone="light" />
          {playerStats ? <h1 id="about-heading" className="font-display text-3xl font-bold">Player stats</h1> :
            <h2 id="about-heading">The engineer behind the projects.</h2>}
        </div>
        <div className="profile-introduction">
          <p>I&apos;m a Computer Engineering graduate from Sacred Heart University with a Mathematics minor and production software experience at Sentari AI. I enjoy connecting the pieces of a system—from a clear interface to the data and hardware behind it.</p>
          <p>Video games are part of how I build. My projects explore responsive controls, adaptive difficulty, and the connection between physical inputs and on-screen feedback. That interest also shows up in my full-scale pinball machine and custom arcade cabinet.</p>
        </div>
        <HoverEffect items={[
          { label: "Production experience", title: "Sentari AI", description: <>Software Engineering Intern<br />Platform serving 500+ active users</> },
          { label: "Engineering foundation", title: "B.S. Computer Engineering", description: <>Mathematics minor · May 2026<br />GPA: 3.76</> },
          { label: "Engineering milestone", title: "FE exam passed", description: <>NCEES · April 2026</> },
        ]} />
        <div className="profile-columns">
          <div>
            <h3 className="content-heading">What I bring to a team</h3>
            <ul className="profile-strengths">
              <li><strong>Full-stack implementation.</strong> React and TypeScript interfaces connected to APIs, authentication, and PostgreSQL data models.</li>
              <li><strong>Data-informed development.</strong> SQL analytics, product dashboards, and Python pipelines that turn activity into useful information.</li>
              <li><strong>Systems thinking.</strong> Modular gameplay code and hardware integration, supported by testing, code reviews, and documentation.</li>
            </ul>
          </div>
          <aside className="profile-career-panel">
            <p className="small-label">What I&apos;m looking for</p>
            <h3 className="content-heading">A team building something useful.</h3>
            <p>I&apos;m seeking a full-time software engineering role where I can contribute across a product and grow through collaboration. Gaming, sports, collectibles, and consumer products are particular interests.</p>
            <div className="profile-career-actions">
              <a href="/resume" className="dev-button dev-button-dark no-underline">View résumé <span aria-hidden="true">↗</span></a>
              <Link href="/contact" className="text-link">Let&apos;s talk <span aria-hidden="true">→</span></Link>
            </div>
          </aside>
        </div>
      </div>
      <div className="github-glass-card relative z-10 mx-auto">
        <GitHubHeatmap />
      </div>
      <AboutFloor />
    </section>
  );
}
