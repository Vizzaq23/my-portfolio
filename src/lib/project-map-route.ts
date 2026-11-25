// Coordinates are pixels in the original 840 × 560 island painting.
export type MapPoint = readonly [number, number];
type Route = { from: string; points: MapPoint[]; surface: "trail" | "pier" };
export const dock: MapPoint = [465, 456];
export const routes: Record<string, Route> = {};
function branch(id: string, from: string, surface: Route["surface"], ...points: MapPoint[]) {
  const start = from === "dock" ? dock : routes[from].points.at(-1)!;
  routes[id] = { from, surface, points: [start, ...points] };
}

// The capped north face of the dock and the water north of it are free for expansion.
branch("west", "dock", "trail", [447,456],[428,462],[400,464],[380,463]);
branch("tcg-coach","west","pier",[350,463],[350,446]);
branch("west-shore","west","pier",[328,461]);
branch("mill","west-shore","trail",[301,456],[269,453],[235,449]);
branch("game-balancer","mill","trail",[225,452],[217,461],[205,466]);
branch("grove","mill","trail",[203,439],[179,425],[158,407],[151,382],[160,347]);
branch("sunny-pier","grove","trail",[183,339],[203,347],[216,354]);
branch("sunny-hq","sunny-pier","pier",[231,355],[243,362],[279,362]);
branch("arcade-junction","grove","trail",[161,323],[146,304],[131,289]);
branch("arcade","arcade-junction","trail",[129,277],[119,260],[117,250],[126,246],[140,245],[140,236]);
branch("high-road","arcade-junction","trail",[118,270],[108,250],[82,250],[57,244],[59,216],[77,197],[100,175],[108,147],[115,128]);
branch("lavender","high-road","trail",[132,124],[146,125],[157,133],[169,134]);
branch("east","dock","trail",[490,454],[518,449],[544,447],[570,448]);
branch("adaptive-shooter","east","trail",[561,456],[549,463],[542,474]);
branch("east-shore","east","pier",[636,434]);
branch("bluff","east-shore","trail",[664,429],[702,424],[745,413]);
branch("pinball","bluff","trail",[759,416],[773,425],[773,435]);
branch("east-road","bluff","trail",[762,399],[755,376],[753,356],[770,341],[789,328]);
branch("east-landing","east-road","trail",[776,307],[757,291],[741,274]);
branch("trading-agent","east-landing","pier",[721,271],[710,264],[697,262]);
branch("falls-crossing","east-road","pier",[798,308],[805,282],[815,251]);
branch("keep-road","falls-crossing","trail",[807,223],[791,206],[779,184],[784,163],[799,145],[793,136],[768,133]);
branch("landing","keep-road","trail",[752,131],[746,125]);
branch("gate","landing","trail",[757,111],[764,99]);
branch("tcg-shelf","keep-road","trail",[744,128],[731,115],[709,110],[691,107]);

// Stable card and atlas order. Each entry reuses its route endpoint as the threshold.
type Island = { id: string; label: string; ground: string; sprite?: string };
export const islands: Island[] = [
  {id:"lavender", label:"Project Lavender", ground:"garden"},
  {id:"arcade", label:"Arcade Cabinet", ground:"deck"},
  {id:"sunny-hq", label:"Sunny HQ", ground:"islet"},
  {id:"game-balancer", label:"Game Balancer", ground:"stone"},
  {id:"tcg-coach", label:"TCG Coach", ground:"water"},
  {id:"adaptive-shooter", label:"Combat Trainer", ground:"sand"},
  {id:"pinball", label:"Pinball", ground:"deck"},
  {id:"trading-agent", label:"Trading Agent", ground:"islet"},
  {id:"tcg-shelf", label:"TCG Shelf", ground:"stone"},
];
export const projectLevelOrder = islands.map(island => island.id);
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
