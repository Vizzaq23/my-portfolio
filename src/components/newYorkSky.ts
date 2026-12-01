// Four swatches per sky, sampled from Ercan Keskin's Sky Gradient Palettes.
// https://x.com/ercankeskinx/status/2127653673090359747
const palettes = [
  "0B1026 1B2351 3A3F79 6D5A92", // Astronomical Dawn
  "1E2A5A 3E5A9B 8FA6CF D8C3D4", // Blue Hour
  "4A5E9B A58BB8 F2A7A1 FFD3A6", // First Light
  "8EB8E0 C0D6ED E9EEF4 F7EFE2", // Morning Haze
  "2D7FD3 5FA4E9 A9CFF3 EAF4FD", // High Noon
  "6FA2D7 B9C9D9 EBD7B2 F6C58A", // Afternoon Gold
  "F3C14E F39A4A E8644D A73D54", // Golden Hour
  "2B1B4A 8B2F5E E8554B FFB55E", // Sunset Fire
  "151B3D 3C2C6B 8B4F8D E58A87", // Dusk Violet
  "03060F 091023 14223F 22355F", // Midnight
].map(row => row.split(" "));

const radians = Math.PI / 180;
const latitude = 40.7128 * radians;
const longitude = -74.006;

export function newYorkSky(now: Date) {
  // Approximate solar coordinates from days since J2000.
  const days = now.getTime() / 86400000 - 10957.5;
  const anomaly = (357.5291 + 0.98560028 * days) * radians;
  const center = 1.9148 * Math.sin(anomaly) + 0.02 * Math.sin(2 * anomaly) + 0.0003 * Math.sin(3 * anomaly);
  const ecliptic = anomaly + (center + 102.9372 + 180) * radians;
  const tilt = 23.4397 * radians;
  const rightAscension = Math.atan2(Math.sin(ecliptic) * Math.cos(tilt), Math.cos(ecliptic));
  const declination = Math.asin(Math.sin(ecliptic) * Math.sin(tilt));
  const sidereal = (280.16 + 360.9856235 * days + longitude) * radians;
  const hour = Math.atan2(Math.sin(sidereal - rightAscension), Math.cos(sidereal - rightAscension));
  const horizon = -0.833 * radians;
  const sunsetHour = Math.acos((Math.sin(horizon) - Math.sin(latitude) * Math.sin(declination)) /
    (Math.cos(latitude) * Math.cos(declination)));
  // -1 is sunrise, 0 is solar noon, +1 is sunset.
  const phase = hour / sunsetHour;
  const stops = [-2, -1.35, -1.15, -1, -0.65, 0, 0.55, 0.9, 1, 1.15, 1.4];
  const sequence = [9, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const next = stops.findIndex(stop => phase < stop);
  let colors = palettes[9].map(hex => '#' + hex);
  if (next > 0) {
    const weight = (phase - stops[next - 1]) / (stops[next] - stops[next - 1]);
    colors = palettes[sequence[next - 1]].map((start, i) => {
      const end = palettes[sequence[next]][i];
      const channels = [0, 2, 4].map(offset => {
        const a = parseInt(start.slice(offset, offset + 2), 16);
        const b = parseInt(end.slice(offset, offset + 2), 16);
        return Math.round(a + (b - a) * weight);
      });
      return 'rgb(' + channels.join(',') + ')';
    });
  }
  return { phase, gradient: 'linear-gradient(to bottom,' + colors.join(',') + ')' };
}
