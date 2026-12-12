type Point = { x: number; y: number };
type Mark = Point & { radius: number; age: number; ux:number; uy:number };
const lifetime = .85;

// Cache a soft paper backing for the actual line boxes, logos and controls.
// The animated layer never receives input or moves the foreground content.
function protect(mask: CanvasRenderingContext2D, surface: HTMLElement, rect: DOMRect) {
  const sx = mask.canvas.width / rect.width, sy = mask.canvas.height / rect.height;
  mask.fillStyle = "rgba(0,0,0,.88)";
  mask.shadowColor = "black";
  mask.shadowBlur = 3;
  function cover(box: DOMRect) {
    if (box.width && box.height) {
      mask.fillRect(Math.floor((box.left-rect.left)*sx)-1, Math.floor((box.top-rect.top)*sy)-1,
        Math.ceil(box.width*sx)+3, Math.ceil(box.height*sy)+3);
    }
  }
  const range = document.createRange();
  const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    if (!walker.currentNode.textContent?.trim()) continue;
    range.selectNodeContents(walker.currentNode);
    Array.from(range.getClientRects()).forEach(cover);
  }
  surface.querySelectorAll("header,svg,img,a,button,strong").forEach(el=>cover(el.getBoundingClientRect()));
}

// Fibers belong to the sheet. Reusing the same grain keeps a stationary
// rip still and lets two crossing strokes share one continuous edge.
function paperField(w: number, h: number) {
  const grain = new Float32Array(w*h);
  const depth = new Float32Array(w*h);
  for (let i=0;i<grain.length;i++) {
    const x=i%w, y=Math.floor(i/w);
    grain[i]=Math.sin(x*.47+y*.29)*1.45+Math.sin(y*1.47-x*.28)*.85+
      Math.sin(x*78.23+y*12.87)*1.1+Math.sin(y*.34-x*.18)*1.6;
  }
  return (marks: Mark[]) => {
    depth.fill(-10);
    for (const m of marks) {
      const r=m.radius*(1-(m.age/lifetime)**2.6);
      const reach=r*1.52+5;
      const x0=Math.max(0,Math.floor(m.x-reach)), x1=Math.min(w,m.x+reach);
      const y0=Math.max(0,Math.floor(m.y-reach)), y1=Math.min(h,m.y+reach);
      // Split along the pull direction, tapering to a narrow leading crack.
      for(let y=y0;y<y1;y++) for(let x=x0;x<x1;x++) {
        const dx=x-m.x,dy=y-m.y;
        const along=dx*m.ux+dy*m.uy, across=Math.abs(dy*m.ux-dx*m.uy);
        const opening=r-Math.abs(along)*.69-across*(1.23+Math.max(0,along)*.023);
        const i=y*w+x;
        depth[i]=Math.max(depth[i],opening+grain[i]*Math.min(1,r/7));
      }
    }
    const hole=new Path2D(), pulp=new Path2D(), fold=new Path2D();
    // Merge rows before painting so overlapping marks never leave seams.
    for(let y=0;y<h;y++) {
      let a=-1,b=-1,c=-1;
      for(let x=0;x<=w;x++){
        const i=y*w+x,d=x===w ? -10 : depth[i];
        if(d>0){if(a<0)a=x;}else if(a>=0){hole.rect(a,y,x-a,1);a=-1;}
        if(d> -1.3){if(b<0)b=x;}else if(b>=0){pulp.rect(b,y,x-b,1);b=-1;}
        if(d> -3.2-.65*(grain[i]||0)){if(c<0)c=x;}else if(c>=0){fold.rect(c,y,x-c,1);c=-1;}
      }
    }
    return {hole,pulp,fold};
  };
}

function liftEdge(ctx:CanvasRenderingContext2D, tip: Mark) {
  const r=tip.radius*(1-(tip.age/lifetime)**2.6);
  if(r<6) return;
  ctx.save();
  ctx.translate(tip.x,tip.y);
  ctx.rotate(Math.atan2(tip.uy,tip.ux));
  ctx.scale(r/22,r/22);
  // A bent triangle catches the light on its ridge and shades the sky below.
  const curl=ctx.createLinearGradient(11,-12,17,3);
  curl.addColorStop(0,"#c69556");
  curl.addColorStop(.35,"#f3d59d");
  curl.addColorStop(.58,"#fffdf1");
  curl.addColorStop(1,"#cc9855");
  ctx.fillStyle=curl;
  ctx.shadowColor="#311e1b77";
  ctx.shadowBlur=2;
  ctx.shadowOffsetY=2;
  ctx.beginPath();
  ctx.moveTo(1,-16);
  ctx.quadraticCurveTo(13,-7,31,0);
  ctx.lineTo(18,-1);
  ctx.lineTo(15,1);
  ctx.lineTo(11,0);
  ctx.lineTo(9,2);
  ctx.lineTo(6,1);
  ctx.quadraticCurveTo(8,-8,1,-16);
  ctx.fill();
  ctx.restore();
}

export function skyTear(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  const paper = document.createElement("canvas");
  const mask = paper.getContext("2d");
  if (!ctx || !mask) return;
  const hills = new Image();
  hills.src = "/worlds/home-magicpixel/hills-distance.png";
  const marks: Mark[] = [];
  let colors: string[] = [], night = false;
  let pointer: Point | null = null, previous: Point | null = null;
  let horizon = 0, pan = 0, burst = 0, touch = 0, speed = 0;
  let origin = {x:0,y:0};
  let field=paperField(0,0), ux=.84, uy=-.54;
  let dirty = false;

  function clear() {
    ctx?.clearRect(0,0,canvas.width,canvas.height);
    pointer = previous = null;
    marks.length = 0;
    ux=.84; uy=-.54;
    burst = touch = speed = 0;
    dirty = false;
  }

  return {
    palette(css: CSSStyleDeclaration) {
      night = Number(css.getPropertyValue("--night"))>.7;
      colors = night ? ["#10152c","#2a1650","#7b2cbf","#e05297","#ffc2e0"]
        : [0,1,2,3].map(i=>css.getPropertyValue("--sky-color-"+i).trim() || "#74baff");
    },
    layout(surface: HTMLElement, rect: DOMRect) {
      clear();
      canvas.width = paper.width = Math.ceil(rect.width/3);
      canvas.height = paper.height = Math.ceil(rect.height/3);
      field=paperField(canvas.width,canvas.height);
      ctx.imageSmoothingEnabled = false;
      if (rect.width && rect.height) protect(mask,surface,rect);
    },
    point(event: PointerEvent) {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer = {x:(event.clientX-rect.left)*canvas.width/rect.width,
        y:(event.clientY-rect.top)*canvas.height/rect.height};
      if (!previous) { horizon=pointer.y; pan=pointer.x; }
      if (event.type==="pointerdown") {
        origin = pointer;
        burst = .5;
        if (event.pointerType==="touch") touch=.32;
      }
    },
    frame(dt:number,time:number,hover:boolean) {
      touch=Math.max(0,touch-dt);
      burst=Math.max(0,burst-dt);
      for (const mark of marks) mark.age+=dt;
      while (marks.length && marks[0].age>=lifetime) marks.shift();
      if (pointer && (hover || touch>0)) {
        const start = previous ?? pointer;
        const dx = pointer.x-start.x, dy = pointer.y-start.y;
        const distance = Math.hypot(dx,dy);
        speed += (Math.min(1,distance/(dt*330))-speed)*(1-Math.exp(-dt*10));
        if(distance>.7) {
          ux=dx/distance;
          uy=dy/distance;
        }
        const last=marks.at(-1);
        // Resting the pointer holds the existing split without spawning debris.
        if(last && distance<.1 && !burst && previous) {
          last.age=0;
          last.radius+=(19-last.radius)*(1-Math.exp(-dt*6));
        } else {
          const steps = Math.max(1,Math.ceil(distance/6));
          for (let i=1;i<=steps;i++) {
            marks.push({x:start.x+dx*i/steps,y:start.y+dy*i/steps,radius:19+speed*7,age:0,ux,uy});
          }
        }
        horizon += (pointer.y-horizon)*(1-Math.exp(-dt*11));
        pan += (pointer.x-pan)*(1-Math.exp(-dt*5));
        previous=pointer;
      } else {
        previous=null;
      }
      if (burst>.05) marks.push({...origin,radius:17+15*Math.sin(Math.PI*burst/.5),age:0,ux,uy});
      if (marks.length>150) marks.splice(0,marks.length-150);
      if (!marks.length) { if (dirty) clear(); return; }
      dirty=true;
      const w=canvas.width,h=canvas.height;
      ctx.clearRect(0,0,w,h);
      const {hole,pulp,fold}=field(marks);
      ctx.save();
      if (!previous && !burst) ctx.globalAlpha=Math.min(1,(lifetime-marks[marks.length-1].age)*7);
      ctx.beginPath();
      ctx.rect(2,2,w-4,h-4);
      ctx.clip();
      ctx.save();
      ctx.shadowColor="#57301677";
      ctx.shadowBlur=2;
      ctx.shadowOffsetY=1.6;
      ctx.fillStyle="#e9c78e";
      ctx.fill(fold);
      ctx.restore();
      ctx.fillStyle="#fffdf3";
      ctx.fill(pulp);
      ctx.save();
      ctx.clip(hole);
      const y=Math.round(horizon);
      const sky=ctx.createLinearGradient(0,y-22,0,y+9);
      colors.forEach((color,i)=>sky.addColorStop(i/(colors.length-1),color));
      ctx.fillStyle=sky;
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle="#fff5de";
      if (night) for(let i=0;i<92;i++) {
        ctx.fillRect(Math.round((i*71+pan*.025)%w),y-48+(i*17)%49,1,1);
      }
      ctx.fillStyle=night?"#fff5de":"#ffda77";
      ctx.beginPath();
      ctx.arc(Math.round(pan)+7,y-8,4,0,Math.PI*2);
      ctx.fill();
      ctx.fillStyle="rgba(255,245,222,.6)";
      for(let i=-1;i<w/49+1;i++){
        const x=Math.round(49*i+pan*.08+5*Math.sin(time*.4));
        const cy=y-6-(i%3)*4;
        ctx.fillRect(x,cy,11,1);
        ctx.fillRect(x+3,cy-1,5,1);
      }
      if(hills.naturalWidth) {
        const width=Math.max(240,Math.ceil(w*1.25));
        ctx.drawImage(hills,-Math.round(pan*.22),y, width,Math.round(width*hills.naturalHeight/hills.naturalWidth));
      }
      // Shade the recessed landscape along the inside of the paper.
      const shade=new Path2D(hole);
      shade.rect(0,0,w,h);
      ctx.shadowColor="#130f27bb";
      ctx.shadowBlur=3;
      ctx.shadowOffsetY=2;
      ctx.fillStyle="#38251d";
      ctx.fill(shade,"evenodd");
      ctx.restore();
      liftEdge(ctx,marks[marks.length-1]);
      for (const m of marks) {
        if(m.age<=0 || m.age>.52 || Math.sin(m.x*37+m.y*29)<.58) continue;
        const age=m.age/.52, side=Math.sin(m.x*4)>0 ? 1 : -1;
        const offset=side*(m.radius*.6+age*13);
        ctx.save();
        ctx.translate(m.x-m.uy*offset,m.y+m.ux*offset-14*age+21*age*age);
        ctx.rotate(age*7*side);
        ctx.globalAlpha*=1-age;
        ctx.fillStyle="#ad7542";
        ctx.fillRect(0,1,3,1);
        ctx.fillStyle="#fff6dc";
        ctx.fillRect(0,0,3,1);
        ctx.restore();
      }
      ctx.restore();
      ctx.globalCompositeOperation="destination-out";
      ctx.drawImage(paper,0,0);
      ctx.globalCompositeOperation="source-over";
    },
    reset: clear,
  };
}
