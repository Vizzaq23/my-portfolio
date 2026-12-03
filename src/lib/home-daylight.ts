export const NY_ZONE = "America/New_York";
export const nyDate = (date: Date) => new Intl.DateTimeFormat("en-CA", {
  timeZone: NY_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
}).format(date);
export const nyClock = new Intl.DateTimeFormat("en-US", {
  timeZone: NY_ZONE, hour: "2-digit", minute: "2-digit", hour12: true, timeZoneName: "short",
});
export type SunTimes = { date: string; sunrise: number; sunset: number; source: "api" | "estimated" };
const minute = 60_000;
const rad = Math.PI / 180;

/** NOAA fractional-year approximation; keeps the scene seasonal when offline.
 * https://gml.noaa.gov/grad/solcalc/solareqns.PDF (minutes of UTC solar noon).
 */
export function estimateSunTimes(date: string): SunTimes {
  const day = Date.parse(`${date}T12:00:00Z`);
  const year = new Date(day).getUTCFullYear();
  const n = Math.floor((day - Date.UTC(year, 0, 1)) / 86400000) + 1;
  const days = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86400000;
  const g = 2 * Math.PI / days * (n - 1);
  const eq = 229.18 * (.000075 + .001868 * Math.cos(g) - .032077 * Math.sin(g) - .014615 * Math.cos(2*g) - .040849 * Math.sin(2*g));
  const dec = .006918 - .399912 * Math.cos(g) + .070257 * Math.sin(g) - .006758 * Math.cos(2*g) + .000907 * Math.sin(2*g) - .002697 * Math.cos(3*g) + .00148 * Math.sin(3*g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(40.7128 * rad) * Math.cos(dec)) - Math.tan(40.7128 * rad) * Math.tan(dec)) / rad;
  const noon = Date.parse(`${date}T00:00:00Z`) + (720 - 4 * -74.006 - eq) * minute;
  return { date, sunrise: noon - ha * 4 * minute, sunset: noon + ha * 4 * minute, source: "estimated" };
}

// Ercan's Sky Gradient Palettes, attachments 1–10, 180°, stops 0/33/67/100%.
// https://x.com/ercankeskinx/status/2127653673090359747
export const SKY_PALETTES = [
  ["#0B1026", "#1B2350", "#3A3F7A", "#6E5A93"],
  ["#1E2A5A", "#3E5A9A", "#8FA6CF", "#D7C3D3"],
  ["#4B5E9C", "#A58CB8", "#F2A7A0", "#FFD3A5"],
  ["#8FB8E0", "#BFD6EC", "#E8EEF3", "#F7EFE2"],
  ["#2D7FD3", "#5FA4E8", "#A9CFF3", "#E9F4FD"],
  ["#6FA3D8", "#B9C9D9", "#EBD7B1", "#F6C58A"],
  ["#F2C14E", "#F29A4A", "#E8644C", "#A63D55"],
  ["#2B1B4A", "#8A2F5E", "#E8554A", "#FFB45E"],
  ["#141B3D", "#3D2C6B", "#8C4F8E", "#E58A86"],
  ["#04060F", "#0A1024", "#14213F", "#22355E"],
];
const clamp = (n: number) => Math.max(0, Math.min(1, n));
function mix(a: string, b: string, t: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
  return `rgb(${[1, 3, 5].map(i => Math.round(channel(a, i) * (1-t) + channel(b, i) * t)).join(", ")})`;
}
export function daylightScene(now: number, sun: SunTimes) {
  const r = sun.sunrise, s = sun.sunset, noon = (r+s)/2;
  const anchors = [r-150*minute,r-100*minute,r-45*minute,r,r+90*minute,noon,s-90*minute,s-30*minute,s,s+35*minute,s+100*minute];
  const indexes = [9,0,1,2,3,4,5,6,7,8,9];
  let index = anchors.findIndex((time, i) => i < anchors.length-1 && now >= time && now < anchors[i+1]);
  if (index < 0) index = 10;
  const t = index === 10 ? 0 : clamp((now-anchors[index])/(anchors[index+1]-anchors[index]));
  const a = SKY_PALETTES[indexes[index]], b = SKY_PALETTES[indexes[Math.min(10,index+1)]];
  const colors = a.map((color, i) => mix(color,b[i],t));
  const progress = clamp((now-r)/(s-r));
  const daylight = now >= r && now < s;
  const night = now < noon ? 1-clamp((now-(r-100*minute))/(100*minute)) : clamp((now-s)/(100*minute));
  return { colors, gradient: `linear-gradient(180deg, ${colors[0]} 0%, ${colors[1]} 33%, ${colors[2]} 67%, ${colors[3]} 100%)`, progress, daylight, night,
    phase: now < r-100*minute || now >= s+100*minute ? "Night" : now < r ? "Dawn" : now < s-60*minute ? "Daylight" : now < s ? "Golden hour" : "Dusk" };
}

