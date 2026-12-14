import WorldLabel from "@/components/WorldLabel";
import Link from "next/link";
import RetroAbout from "@/components/RetroAbout";
import GitHubHeatmap from "@/components/GitHubHeatmap";
import AboutFloor from "@/components/AboutFloor";
import OnePieceEasterEgg from "@/components/OnePieceEasterEgg";
import { HoverEffect } from "@/components/ui/card-hover-effect";

export default function About({ playerStats = false }: { playerStats?: boolean }) {
  const Subheading = playerStats ? "h2" : "h3";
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
          <p>I studied Computer Engineering and Mathematics at Sacred Heart University. During my internship at Sentari AI, I built a dashboard to help the team follow referrals and retention. <a className="profile-jump" href="#experience">See my experience ↓</a></p>
          <p>I like tracing what happens between a physical input and the response on screen. That’s how I came to write the software for our team’s <Link className="profile-jump" href="/projects/pinball">pinball machine</Link> and build a two-player arcade cabinet.</p>
        </div>
        <HoverEffect items={[
          { label: "Production experience", title: "Sentari AI", description: <>Software Engineering Intern<br />Platform serving 500+ active users</> },
          { label: "Engineering foundation", title: "B.S. Computer Engineering", description: <>Mathematics minor · May 2026<br />GPA: 3.76</> },
          { label: "Engineering milestone", title: "FE exam passed", description: <>NCEES · April 2026</> },
        ]} />
        <div className="profile-columns">
          <div>
            <Subheading className="content-heading">What I bring to a team</Subheading>
            <ul className="profile-strengths">
              <li><strong>Full-stack development.</strong> I connect React and TypeScript interfaces to APIs, authentication and PostgreSQL.</li>
              <li><strong>Analytics.</strong> I write SQL queries and Python pipelines for dashboards and product reports.</li>
              <li><strong>Hardware integration.</strong> I connect switches and sensors to software and test how they work together.</li>
            </ul>
          </div>
          <div className="profile-career-panel">
            <p className="small-label">What I&apos;m looking for</p>
            <Subheading className="content-heading">A full-time software engineering role.</Subheading>
            <p>I’d like to work across a product with a team that reviews code together. I’m especially interested in games, sports, collectibles and consumer products.</p>
            <div className="profile-career-actions">
              <a href="/resume" className="dev-button dev-button-dark no-underline">View résumé <span aria-hidden="true">↗</span></a>
              <Link href="/contact" className="text-link">Let&apos;s talk <span aria-hidden="true">→</span></Link>
            </div>
          </div>
        </div>
      </div>
      <div className="github-glass-card relative z-10 mx-auto">
        <GitHubHeatmap heading={Subheading} />
      </div>
      <AboutFloor />
    </section>
  );
}
