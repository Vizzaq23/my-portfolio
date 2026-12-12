type Point = { x: number; y: number };
type Mark = Point & { radius: number; age: number };
const lifetime = .76;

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

// Raster rows make the edges break into small paper chips as the trail recedes.
function rip(path: Path2D, mark: Mark) {
  const radius = mark.radius * (1 - (mark.age/lifetime)**1.7);
  const half = radius*.74;
  for (let row=Math.ceil(mark.y-half); row<=mark.y+half; row++) {
    const dy = row-mark.y;
    const span = radius*Math.sqrt(Math.max(0,1-(dy/half)**2));
    const center = mark.x-dy*.72;
    const left = Math.round(center-span+1.8*Math.sin(row*22.6));
    const right = Math.round(center+span+1.6*Math.cos(row*17.1));
    if (right>left) path.rect(left,row,right-left,1);
  }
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
  let dirty = false;

  function clear() {
    ctx?.clearRect(0,0,canvas.width,canvas.height);
    pointer = previous = null;
    marks.length = 0;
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
        const steps = Math.max(1,Math.ceil(distance/6));
        for (let i=1;i<=steps;i++) {
          marks.push({x:start.x+dx*i/steps,y:start.y+dy*i/steps,radius:22+speed*10,age:0});
        }
        horizon += (pointer.y-horizon)*(1-Math.exp(-dt*11));
        pan += (pointer.x-pan)*(1-Math.exp(-dt*5));
        previous=pointer;
      } else {
        previous=null;
      }
      if (burst>0) marks.push({...origin,radius:40*Math.sin(Math.PI*burst/.5),age:0});
      if (marks.length>150) marks.splice(0,marks.length-150);
      if (!marks.length) { if (dirty) clear(); return; }
      dirty=true;
      const w=canvas.width,h=canvas.height;
      ctx.clearRect(0,0,w,h);
      const shape = new Path2D();
      marks.forEach(mark=>rip(shape,mark));
      ctx.save();
      ctx.beginPath();
      ctx.rect(2,2,w-4,h-4);
      ctx.clip();
      ctx.fillStyle="#d99436";
      ctx.translate(0,1);
      ctx.fill(shape);
      ctx.translate(0,-1);
      ctx.save();
      ctx.clip(shape);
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
      ctx.restore();
      ctx.fillStyle="#e6a232";
      for(let i=0;i<marks.length;i+=3) {
        const m=marks[i], age=m.age/lifetime;
        ctx.globalAlpha=1-age;
        ctx.fillRect(Math.round(m.x+Math.sin(m.x*3)*m.radius),Math.round(m.y-m.radius*.58-age*15),1,1);
      }
      ctx.restore();
      ctx.globalCompositeOperation="destination-out";
      ctx.drawImage(paper,0,0);
      ctx.globalCompositeOperation="source-over";
    },
    reset: clear,
  };
}
