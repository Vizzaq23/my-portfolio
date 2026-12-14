import chart from "../../public/worlds/archipelago/chart.json";

// Artwork, bridge geometry and runner positions share this 840 × 560 chart.
export type MapPoint = readonly [number, number];
export type Island = (typeof chart)[number];
export const islands = chart.filter(island => island.id !== "gate");
export const gate = chart.find(island => island.id === "gate")!;
export const projectLevelOrder = islands.map(island => island.id);
// SVG, shortcut thumbnails and WebGL reflections must share one cache key.
export const islandImage = (id: string) => `/worlds/archipelago/${id}.png?v=20261201-biomes`;
export const dock: MapPoint = [423, 473];

// In the 840-unit chart this frames TCG Shelf and the castle together.
// Only the camera moves. The boat still leaves from its original mooring.
export function harborCenter(viewWidth: number, boatX: number) {
  return viewWidth <= 520 ? 678 : boatX;
}

export function islandPoint(island: Island, anchor: number[]): MapPoint {
  const [x, y, width, height] = island.box;
  return [Math.round(x + width * anchor[0]), Math.round(y + height * anchor[1])];
}

type Route = { from: string; points: MapPoint[]; surface: "pier" | "trail" };
export const routes: Record<string, Route> = {};

function branch(id: string, from: string, surface: Route["surface"], points: MapPoint[]) {
  const start = from === "dock" ? dock : routes[from].points.at(-1)!;
  routes[id] = { from, surface, points: [start, ...points] };
}

function connect(id: string, from: string, ...bends: MapPoint[]) {
  const island = chart.find(item => item.id === id)!;
  const jetty = id === "gate" ? "landing" : id + "-landing";
  branch(jetty, from, "pier", [...bends, islandPoint(island, island.landing)]);
  branch(id, jetty, "trail", [islandPoint(island, island.door)]);
}

// Each crossing meets the lower landing of an island. Branch from that shared
// landing so passing a shop never requires walking through the building.
connect("tcg-coach", "dock", [356,479], [309,486]);
connect("arcade", "tcg-coach-landing", [176,492], [133,465], [94,411]);
connect("lavender", "arcade-landing", [61,350], [46,336], [35,309], [42,284], [64,264], [82,232]);
connect("adaptive-shooter", "dock", [447,434], [443,383]);
connect("game-balancer", "adaptive-shooter-landing", [366,349], [325,335]);
connect("sunny-hq", "game-balancer-landing", [325,306], [346,296], [354,277], [349,252], [357,232], [363,208], [349,173]);
connect("pinball", "dock", [484,484], [526,498]);
connect("trading-agent", "pinball-landing", [661,495], [688,467], [710,411]);
connect("tcg-shelf", "trading-agent-landing", [655,350], [635,338], [621,311], [628,285], [620,260], [600,239], [593,210]);
connect("gate", "tcg-shelf-landing", [651,174], [691,156]);

export function itinerary(id: string): MapPoint[] {
  if (id === "dock") return [dock];
  const route = routes[id];
  return [...itinerary(route.from), ...route.points.slice(1)];
}

// Retarget halfway along a segment by retracing it to the last shared junction.
export function redirect(walked: MapPoint[], next: MapPoint[], position: MapPoint): MapPoint[] {
  let common = 0;
  while (common < walked.length && common < next.length && walked[common] === next[common]) common++;
  const anchor = Math.max(0, common - 1);
  const previous = walked.at(-1)!;
  const following = next[walked.length];
  if (common === walked.length && following) {
    const [x,y] = position;
    const segment = Math.hypot(following[0]-previous[0],following[1]-previous[1]);
    if (Math.hypot(x-previous[0],y-previous[1]) + Math.hypot(x-following[0],y-following[1]) < segment + .001) return next.slice(common);
  }
  return [...walked.slice(anchor).reverse(), ...next.slice(anchor+1)];
}
