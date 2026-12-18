// GitHub supplies both bucket levels and exact counts. Never add the levels.
export function summarize(counts: number[]) {
  let total=0, active=0, streak=0, longest=0, end=-1, peak=0;
  counts.forEach((n, i) => {
    total += n;
    if (n) active++;
    streak = n ? streak + 1 : 0;
    if (streak > longest) { longest = streak; end = i; }
    // In a tie, the shortcut goes to the more recent date.
    if (n >= counts[peak]) peak = i;
  });
  return { total, active, longest, end, peak };
}

export function trailingDays(counts: number[], index: number) {
  const first = Math.max(0,index-6);
  const values = counts.slice(first,index+1);
  return { first, values, total:values.reduce((sum,n)=>sum+n,0), max:Math.max(1,...values) };
}
