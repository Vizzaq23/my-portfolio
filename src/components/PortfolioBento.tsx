import { IconCode, IconCpu, IconDeviceGamepad2, IconStack2 } from "@tabler/icons-react";
import { BentoGrid, BentoGridItem } from "@/components/ui/bento-grid";

const areas = [
  { title: "Interfaces with a purpose", label: "01 / SOFTWARE", description: "React and TypeScript interfaces connected to APIs, authentication, and PostgreSQL data models.", stack: "React · TypeScript · PostgreSQL", Icon: IconCode, wide: true },
  { title: "From inputs to play", label: "02 / GAMES", description: "Responsive controls, adaptive difficulty, and the feedback that makes a game feel alive.", stack: "Gameplay · Controls · Feedback", Icon: IconDeviceGamepad2, wide: false },
  { title: "Beyond the screen", label: "03 / HARDWARE", description: "A full-scale pinball machine and custom arcade cabinet connect physical inputs to on-screen experiences.", stack: "Hardware · Software · Integration", Icon: IconCpu, wide: false },
  { title: "Connecting the pieces", label: "04 / SYSTEMS", description: "From local AI workspaces to replay systems: clear interfaces, traceable data, and modular code.", stack: "Electron · Node.js · Python", Icon: IconStack2, wide: true },
];

export default function PortfolioBento() {
  return (
    <section aria-labelledby="bento-heading" className="relative z-10 bg-[#112d3b] px-4 py-16 text-[#f6f2df] sm:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="mb-3 font-mono text-sm tracking-widest text-[#f8d05e]">THE TOOLKIT</p>
        <h2 id="bento-heading" className="mb-4 font-display text-2xl leading-relaxed sm:text-3xl">What I build.</h2>
        <p className="mb-8 max-w-2xl text-lg text-[#bed1d8]">Software, games, and the systems that connect them.</p>
        <BentoGrid className="max-w-none md:auto-rows-auto">
          {areas.map(({ title, label, description, stack, Icon, wide }) => (
            <BentoGridItem
              key={title}
              className={`min-w-0 border-[#9bb6b8] bg-[#f4f2e6] p-6 dark:border-[#9bb6b8] dark:bg-[#f4f2e6] motion-reduce:transition-none [&>div:last-child]:motion-reduce:transform-none [&>div:last-child]:motion-reduce:transition-none ${wide ? "md:col-span-2" : ""}`}
              header={
                <div aria-hidden="true" className="flex min-h-28 items-center justify-between gap-4 rounded-lg border-2 border-[#315565] bg-[#173e50] p-5 text-[#f8d05e]">
                  <span className="font-mono text-xs tracking-widest">{label}</span>
                  <Icon size={48} stroke={1.5} className="shrink-0" />
                </div>
              }
              title={<h3 className="text-xl text-[#123447]">{title}</h3>}
              description={<div className="text-base leading-relaxed text-[#34586a]"><p>{description}</p><p className="mt-4 text-xs font-semibold text-[#123447]">{stack}</p></div>}
            />
          ))}
        </BentoGrid>
      </div>
    </section>
  );
}
