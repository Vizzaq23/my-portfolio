/** Small walking silhouettes with each crew's identifying costume and equipment. */
export const crews: Record<string, { label: string; members: string[] }> = {
  "going-merry": { label: "Straw Hat Pirates", members: ["Luffy", "Zoro", "Nami"] },
  "polar-tang": { label: "Heart Pirates", members: ["Law", "Bepo", "Shachi"] },
  "red-force": { label: "Red Hair Pirates", members: ["Shanks", "Benn Beckman", "Lucky Roux"] },
  "moby-dick": { label: "Whitebeard Pirates", members: ["Whitebeard", "Marco", "Ace"] },
  "kuja-ship": { label: "Kuja Pirates", members: ["Hancock", "Sandersonia", "Marigold"] },
};

export default function VisitingCrew({ name }: { name: string }) {
  const slug=name.toLowerCase().replaceAll(" ","-");
  return <g data-character={name}>
    <title>{name}</title>
    <ellipse cy=".5" rx="4" ry="1.2" fill="#092d48" opacity=".25"/>
    {[0,1].map(pose=><image key={pose} data-crew-pose={pose} visibility={pose===0?"inherit":"hidden"}
      href={`/worlds/archipelago/ocean-upgrade/${slug}-${pose}.png`}
      x="-8" y="-24" width="16" height="24" style={{imageRendering:"pixelated"}} />)}
  </g>;
}
