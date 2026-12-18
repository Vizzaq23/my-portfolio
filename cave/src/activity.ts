import calendar from './calendar.json';
import { firstWeek, weeksOnMonitor } from './weeks';
import { mark } from './github';
import { summarize, trailingDays } from './contributions';

export const counts = calendar.days.map((row) => Number(row[2]));
export const stats = summarize(counts);
export const last = counts.length - 1;
const weekOf = (n: number) => Math.floor(n / 7);
export const lastWeek = weekOf(last);
const bright = '#f4f9ff', secondary = '#c0d5e8', accent = '#ffce75';
export const shades = ['#27384c','#136641','#199757','#41d97c','#a3ffac'];
const date = (i: number) => new Date(String(calendar.days[i][0]) + 'T12:00:00Z');
const format = (opts:Intl.DateTimeFormatOptions) => {
  const fmt = new Intl.DateTimeFormat('en-US',{ ...opts, timeZone:'UTC' });
  return (i:number) => fmt.format(date(i));
};
export const dateName = format({month:'short',day:'numeric',year:'numeric'});
export const shortDate = format({month:'short',day:'numeric'});
export const month = format({month:'short'});
const monthYear = format({month:'short',year:'numeric'});
export const periodName = monthYear(0)+' – '+monthYear(last);
export const weekdays = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
export const countText = (value: number) => value.toLocaleString('en-US') + (value===1 ? ' contribution' : ' contributions');

// Label the month once per group. Never put two names in neighboring columns.
export function months(first:number) {
  const result = Array<string>(weeksOnMonitor).fill('');
  let previous = -2;
  for(let i=0; i<result.length; i++) {
    const start = first + i*7;
    if (start>last) break;
    const label = month(start);
    if (i>0 && label===month(start-7)) continue;
    if (i-previous<2) result[previous]='';
    result[i]=label;
    previous=i;
  }
  return result;
}

export function windowStart(day:number, week:number) {
  return firstWeek(day < 0 ? last : day, week < 0 ? lastWeek : week, weeksOnMonitor, lastWeek);
}

// The far view is a year summary and a 13-week sample. On approach the LCD
// becomes a detail chart for the date under the visitor's pointer or focus.
export function drawActivity(c:CanvasRenderingContext2D,day:number,week=-1) {
  c.save();
  const block = (x:number,y:number,w:number,h:number,r:number,color:string) => {
    c.fillStyle=color;
    c.beginPath(); c.roundRect(x,y,w,h,r); c.fill();
  };
  const label = (s:string,x:number,y:number,size:number,color=bright,align:CanvasTextAlign='left',weight=700) => {
    c.font=weight+' '+size+'px Arial,sans-serif';
    c.textAlign=align;
    c.fillStyle=color;
    c.fillText(s,x,y);
  };
  // The edge of the window picks up the blue light of the desktop wallpaper.
  const light=c.createLinearGradient(0,0,1024,568);
  light.addColorStop(0,'#1956c8'); light.addColorStop(.45,'#55c5fa');
  light.addColorStop(.72,'#6974fe'); light.addColorStop(1,'#182a74');
  c.fillStyle=light;
  c.fillRect(0,0,1024,568);
  block(14,12,996,544,21,'#081321');
  c.textBaseline='middle';
  c.save();
  c.translate(53,42); c.scale(3.05,3.05);
  c.fillStyle=bright; c.fill(new Path2D(mark)); c.restore();
  label('GitHub',143,84,75);
  block(48,145,928,3,1,'#25405b');
  if(day < 0) {
    label('@Vizzaq23',960,84,54,secondary,'right');
    label('Past year',54,190,40,secondary);
    label(stats.total.toLocaleString('en-US'),50,282,130,bright);
    label('contributions',54,363,48,secondary);
    label(String(stats.active),53,435,78,'#81efa5');
    label('active days',55,500,46,secondary);
    const first=windowStart(day,week)*7;
    const x=447, y=225, dx=41, dy=43;
    months(first).forEach((s,i) => {
      if(s) label(s,Math.min(901,x+i*dx),190,37,secondary);
    });
    for (const n of [1,3,5]) label(weekdays[n][0],428,y+dy*n+19,35,secondary,'right');
    for(let i=0; i<weeksOnMonitor*7 && i+first<=last; i++) {
      block(x+weekOf(i)*dx,y+(i%7)*dy,36,37,5,shades[Number(calendar.days[first+i][1])]);
    }
  } else {
    const period=trailingDays(counts,day);
    const length=period.values.length;
    const periodLabel=length===1 ? dateName(day) : shortDate(period.first)+' – '+shortDate(day);
    label(periodLabel,963,84,50,secondary,'right');
    label(countText(period.total),56,207,65);
    label(length===1 ? '1 day' : length+' days',963,207,48,secondary,'right');
    // Equal horizontal spacing. A dash at the baseline means exactly zero.
    // Dates outside the saved window remain blank.
    for(let i=0; i<length; i++) {
      const n=period.first+i, count=counts[n], chosen=n===day;
      const x=118+(i+7-length)*131, h=count ? Math.max(8,141*count/period.max) : 5;
      const color=chosen ? accent : count ? '#4dda8a' : '#58748a';
      block(x-43,457-h,86,h,Math.min(8,h/2),color);
      label(String(count),x,422-h,45,chosen?accent:bright,'center');
      label(weekdays[n%7],x,502,40,chosen?accent:secondary,'center');
      if(chosen) block(x-37,530,74,5,2,accent);
    }
  }
  c.restore();
}
