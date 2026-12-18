import { clamp, ease } from './path';
import { scale, type Ink } from './typeRuns';
import { lifetime, type Wake } from './wake';

type Painter = CanvasRenderingContext2D;

// A miniature version of the heading. Neighboring columns share a current,
// while each tip still lands on the first painted pixel of its own letter.
export function form(ctx: Painter, ink: Ink, progress: number) {
  if (progress <= 0) return;
  const {box,columns,dark,image} = ink;
  const rise = Math.min(box.height*.94, 30, Math.max(6,box.top+3));
  const wet = new Path2D(), water = new Path2D(), glints = new Path2D(), spray = new Path2D();
  const n = columns.length;
  const phase = Math.sin(box.width)*7;
  ctx.save();
  ctx.translate(box.left,box.top);
  for (let x=0;x<n;x++) {
    const floor = columns[x];
    if (floor<0) continue;
    const seed = .5+.5*Math.sin(x*11.09+Math.cos(x*.9));
    const swell = Math.sin(x*.195+phase);
    const curl = Math.sin(x*.69+.7*swell);
    const start = .044+.395*x/n + .026*swell + .012*curl + seed*.008;
    const flight = .195+.07*floor/box.height;
    const t = progress-start, contact = t-flight;
    if (t<=0) continue;
    if (contact>0) {
      const y = floor+clamp(contact/.173)*box.height;
      wet.rect(x,0,1.04,y);
      if (contact<.104 && seed>.77) {
        glints.moveTo(x+.5,floor);
        glints.lineTo(x+.5,floor+1.3);
      }
      if (contact<.178 && seed>.918) {
        const a=contact/.178, bx=x+Math.sin(x*8.26)*6*a, by=floor+26*a*(a-.92);
        spray.moveTo(bx,by);spray.lineTo(bx+.27,by+.95);
      }
    }
    if (contact>.12 || t<.016) continue;
    // A thread narrows as it accelerates. Bend its tail toward the same
    // small feeder as its neighbors, then let the tip spread into the glyph.
    const span = rise+floor;
    const head = clamp(t/flight);
    const tail = clamp((t-.075-.026*curl-.018*seed)/flight);
    const tipY = span*head*head-rise, tailY = span*tail*tail-rise;
    const bend = 2.75*swell+1.1*curl;
    const tipX = x+.5+bend*(1-head*head);
    const tailX = x+.5+bend*(1-tail*tail);
    const middle = (tipX+tailX)/2 + .85*Math.sin(phase+progress*14+swell);
    const midY=(tipY+tailY)/2;
    if (tipY-tailY>.4) {
      water.moveTo(tailX,tailY);
      water.quadraticCurveTo(middle,midY,tipX,tipY);
      if (seed>.65) {
        glints.moveTo(middle,midY);
        glints.quadraticCurveTo((middle+tipX)/2,(midY+tipY)/2,tipX,tipY);
      }
    }
    if (contact<=0 && seed>.62) {
      spray.moveTo(tipX,tipY);
      spray.lineTo(tipX,tipY-1.25);
    }
  }
  const sheet=ctx.createLinearGradient(0,-rise,0,box.height*.57);
  const tint=dark?'24,44,62':ink.sunset?'255,184,114':'124,217,251';
  sheet.addColorStop(0,'rgba('+tint+',0)');
  sheet.addColorStop(.48,'rgba('+tint+',.22)');
  sheet.addColorStop(.84,'rgba('+tint+',.55)');
  sheet.addColorStop(1,'rgba('+tint+',.15)');
  ctx.lineCap='round';
  ctx.lineWidth=1.4;
  ctx.strokeStyle=sheet;
  ctx.stroke(water);
  ctx.lineWidth=.67;
  ctx.strokeStyle=dark?'rgba(27,42,56,.53)':ink.sunset?'rgba(255,238,203,.67)':'rgba(227,255,255,.61)';
  ctx.stroke(glints);
  ctx.lineWidth=1.06;
  ctx.strokeStyle=dark?'#344454':'rgba(242,255,255,.86)';
  ctx.stroke(spray);
  ctx.clip(wet);
  ctx.drawImage(image,0,0,image.width/scale,image.height/scale);
  ctx.restore();
}

// Displace a small run in its own resolution. Only the crossed letters are
// sampled. The untouched side and inactive labels incur no per-pixel work.
export function ripple(ctx: Painter, ink: Ink, trail: Wake, now: number, scratch: Painter) {
  const {box,pixels,dark} = ink;
  const {width:w,height:h,data:source} = pixels;
  const radius = Math.min(12,ink.size*.56);
  const strokes = trail.strokes.filter(s=>now-s.time<lifetime*.84 &&
    Math.max(s.x,s.x-s.dx)>box.left-2*radius && Math.min(s.x,s.x-s.dx)<box.right+2*radius &&
    Math.max(s.y,s.y-s.dy)>box.top-2*radius && Math.min(s.y,s.y-s.dy)<box.bottom+2*radius);
  if (!strokes.length) {
    ctx.drawImage(ink.image,box.left,box.top,w/scale,h/scale);
    return;
  }
  const output = ink.displaced ??= scratch.createImageData(w,h);
  const dest = output.data;
  dest.set(source);
  let left=w,right=0;
  const path=strokes.map(s=>{
    const x=s.x-box.left,y=s.y-box.top;
    const age = clamp((now-s.time)/(lifetime*.84));
    const weight = s.force*Math.exp(-3.45*age)*(1-ease((age-.52)/.48));
    const length=Math.max(1,Math.hypot(s.dx,s.dy));
    left=Math.min(left,(Math.min(x,x-s.dx)-radius*2)*scale);
    right=Math.max(right,(Math.max(x,x-s.dx)+radius*2)*scale);
    return {x,y,age,weight,u:s.dx/length,v:s.dy/length,length};
  });
  const x0=Math.max(0,Math.floor(left)),x1=Math.min(w,Math.ceil(right));
  for(let j=0;j<h;j++)for(let i=x0;i<x1;i++){
    const x=(i+.5)/scale,y=(j+.5)/scale;
    let best=0,mx=0,my=0,fade=1;
    for(const s of path){
      let dx=x-s.x,dy=y-s.y;
      const t=clamp(dx*s.u+dy*s.v,-s.length,0);
      dx-=t*s.u;dy-=t*s.v;
      const d2=(dx*dx+dy*dy)/(radius*radius);
      if(d2>=4)continue;
      const d=Math.sqrt(d2);
      const weight=s.weight*(1-ease((d-.09)/1.91));
      if(weight<=best)continue;
      best=weight;
      const outward=.51*Math.cos(s.age*9-d*.6)/Math.max(.22,d);
      const tow=.4*radius*Math.cos(s.age*8);
      mx=weight*(outward*dx+tow*s.u);
      my=weight*(outward*dy+tow*s.v);
      fade=1-weight*(1-ease(d/.46));
    }
    if(best<.003)continue;
    // Sample coverage as well as color. Nearest-pixel displacement made
    // thin diagonals flicker, particularly while the wave was settling.
    const u=i-mx*scale,v=j-my*scale;
    const sx=Math.floor(u),sy=Math.floor(v);
    const a=4*(j*w+i);
    if(sx<0||sx>=w-1||sy<0||sy>=h-1){dest[a+3]=0;continue}
    const b=4*(sy*w+sx), c=b+4, d=b+4*w, e=d+4;
    const fx=u-sx,fy=v-sy;
    const wb=source[b+3]*(1-fx)*(1-fy), wc=source[c+3]*fx*(1-fy);
    const wd=source[d+3]*(1-fx)*fy, we=source[e+3]*fx*fy;
    const alpha=wb+wc+wd+we;
    dest[a+3]=alpha*fade;
    if(!dest[a+3])continue;
    const light=(dark?-22:44)*best;
    for(let k=0;k<3;k++){
      const tint = k===1 ? .86 : k===0 ? (ink.sunset ? 1 : .4) : (ink.sunset ? .42 : 1);
      dest[a+k]=(source[b+k]*wb+source[c+k]*wc+source[d+k]*wd+source[e+k]*we)/alpha+light*tint;
    }
  }
  scratch.putImageData(output,0,0);
  ctx.drawImage(scratch.canvas,0,0,w,h,box.left,box.top,w/scale,h/scale);
}

// Pinpricks of spray detach only where the path actually intersects ink.
export function beads(ctx: Painter, ink: Ink, trail: Wake, now: number, title=false) {
  const { box, pixels } = ink;
  const radius = ink.size*(title?.41:.44);
  const life = title?468:315;
  ctx.save();
  ctx.fillStyle=ink.dark?'#354150':ink.sunset?'#ffedc2':'#d0f8ff';
  for(const s of trail.strokes) {
    const t = (now-s.time)/life;
    if (t<0 || t>=1) continue;
    const n=Math.min(13,Math.ceil(Math.hypot(s.dx,s.dy)/(title?3.3:6)));
    for(let i=0;i<n;i++) {
      const x=s.x-s.dx*(i+.5)/n-box.left, y=s.y-s.dy*(i+.5)/n-box.top;
      if(x<0||y<0||x>=box.width||y>=box.height)continue;
      const seed=.5+.5*Math.sin(37*x+y*6);
      const origin=y+(seed-.5)*radius;
      const px=Math.floor(x*scale),py=Math.floor(origin*scale);
      if(py<0||py>=pixels.height||pixels.data[4*(py*pixels.width+px)+3]<72)continue;
      const speed=radius*(.52+.9*s.force);
      const bx=box.left+x + t*(s.dx*.6+speed*Math.sin(x*4.3));
      const by=box.top+origin + speed*(t*(t*3.9-3.65-.7*seed));
      ctx.globalAlpha=Math.min(1,.28+t*7)*(1-t);
      ctx.beginPath();
      ctx.arc(bx,by,(title?.84:.52)*(1+.98*seed)*(1-.56*t),0,Math.PI*2);
      ctx.fill();
    }
  }
  ctx.restore();
}
