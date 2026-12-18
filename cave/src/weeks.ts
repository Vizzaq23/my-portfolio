// Weeks start on Sunday, the first day in the saved contribution calendar.
export const weeksOnMonitor = 13;

export function firstWeek(day: number, preferred: number, width: number, lastWeek: number) {
  const selected = Math.floor(day / 7);
  const low = Math.max(0, selected - width + 1);
  const high = Math.min(lastWeek - width + 1, selected);
  return Math.max(low, Math.min(high, preferred));
}

// Keep the compact rows inside the landscape display. Week -1 is reserved for
// the resting monitor, so the first rows must clamp at zero.
export function screenWeek(week: number, rows: number) {
  return Math.max(0, week + rows - weeksOnMonitor);
}
