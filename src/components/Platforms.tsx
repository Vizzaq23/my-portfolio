import { MeadowPlatform } from "./SceneTiles";

export default function Platforms({ collected }: { collected: ReadonlySet<number> }) {
  return (
    <div className="level-platforms" aria-hidden="true">
      {[0, 1].map(index => (
        <div className={`level-platform level-platform-${index}`} key={index}>
          <span className="level-coin" data-collected={collected.has(index) || undefined} />
          <MeadowPlatform />
        </div>
      ))}
    </div>
  );
}
