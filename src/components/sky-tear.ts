// The tear uses a fixed pixel grid. Each pair is the paper's left and right edge
// on one horizontal strip, from the upper tip down to the lower fold.
const strips = [
  [114,134],[102,143],[94,151],[88,154],[83,154],[77,148],[71,144],
  [66,141],[61,137],[53,133],[43,126],[34,120],[24,110],[14,99],
  [4,86],[4,70],[21,49],
];

export function skyTear(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const hills = new Image();
  hills.src = "/worlds/home-magicpixel/hills-distance.png";
  ctx.imageSmoothingEnabled = false;
  let night = 0, open = 0, pan = 0, target = 0, touch = 0;
  let sky = ctx.createLinearGradient(0, 0, 0, 120);
  let center = 0, top = 0, width = 0;

  function paint(c: CanvasRenderingContext2D, time: number) {
    c.clearRect(0, 0, 160, 144);
    if (!width) return;
    c.save();
    c.beginPath();
    strips.forEach(([left,right], i) => {
      const inset = Math.round((right-left)*.19*(1-open)/3)*3;
      c.rect(left+inset, 11+i*7, right-left-2*inset, 7);
    });
    c.clip();
    c.fillStyle = sky;
    c.fillRect(0,0,160,144);
    c.fillStyle = "#fff5de";
    c.globalAlpha = night;
    for (let i=0;i<18;i++) {
      c.fillRect(65+(i*37)%86+Math.round(pan*2),21+(i*19)%57,2,2);
    }
    c.globalAlpha = 1;
    c.shadowBlur = 12;
    c.shadowColor = "#ffcd72";
    c.fillStyle = night > .5 ? "#fff5de" : "#ffda77";
    c.beginPath();
    c.arc(118+pan*3,43,10,0,Math.PI*2);
    c.fill();
    c.shadowBlur = 0;
    c.fillStyle = "rgba(255,245,222,.65)";
    const drift = Math.round(8*Math.sin(time*.33)+pan*6);
    for(const [x,y] of [[72,54],[127,66]]) {
      c.fillRect(x+drift,y,22,3);
      c.fillRect(x+drift+6,y-3,9,3);
    }
    if (hills.naturalWidth) {
      c.drawImage(hills,-48+Math.round(pan*13),74,305,Math.round(305*hills.naturalHeight/hills.naturalWidth));
    }
    c.restore();
    c.fillStyle = "#e7a232";
    for(const [x,y,phase] of [[66,45,0],[141,98,2],[38,81,4],[93,16,1]]) {
      const radius = Math.round(3+open*2+2*Math.cos(time*3+phase));
      c.fillRect(x-radius,y-1,radius*2+1,3);
      c.fillRect(x-1,y-radius,3,radius*2+1);
    }
    for(let i=0;i<6;i++){
      const age = (time*.68+i*.37)%1;
      c.globalAlpha = open*(1-age);
      c.fillRect(Math.round(101+i*6+age*12),Math.round(111-i*4-age*18),3,3);
    }
    c.globalAlpha = 1;
  }

  hills.onload = () => paint(ctx,0);
  return {
    palette(css: CSSStyleDeclaration) {
      night = Number(css.getPropertyValue("--night")) || 0;
      sky = ctx.createLinearGradient(0,0,0,120);
      const dusk = ["#10152c","#2a1650","#7b2cbf","#e05297","#ffc2e0"];
      dusk.forEach((color,i) => {
        const day = css.getPropertyValue("--sky-color-"+Math.min(i,3)).trim();
        sky.addColorStop([0,.42,.6,.74,1][i],night>.7 ? color : day || "#74baff");
      });
      paint(ctx,0);
    },
    layout(surface: HTMLElement, rect: DOMRect) {
      const first = surface.querySelector("h1 bdi")?.getBoundingClientRect();
      const dot = surface.querySelector(".hero-title-dot")?.getBoundingClientRect();
      const column = surface.querySelector(".hero-profile-main")?.getBoundingClientRect();
      if (!first || !dot || !column) return;
      const right = column.right+4;
      width = Math.floor(Math.min(160, right-dot.right-5, (right-first.right-6)*1.58, (dot.bottom-first.top)*1.33));
      if(width<54) width=0;
      center = right-width/2;
      top = (first.top+dot.bottom)/2-width*.45;
      canvas.style.width = width+"px";
      canvas.style.left = (right-width-rect.left)+"px";
      canvas.style.top = (top-rect.top)+"px";
      paint(ctx,0);
    },
    point(e: PointerEvent) {
      const x = (e.clientX-center)/Math.max(1,width);
      const y = (e.clientY-canvas.getBoundingClientRect().top)/Math.max(1,width)-.45;
      target = Math.max(-1, Math.min(1,x*1.7));
      if(e.pointerType==="touch" && Math.hypot(x,y)<1.5) touch=1.25;
    },
    frame(dt:number,time:number,hover:boolean) {
      touch = Math.max(0,touch-dt);
      const active = hover || touch>0;
      open += ((active ? 1 : 0)-open)*(1-Math.exp(-dt*(active?10:4)));
      pan += ((active ? target : 0)-pan)*(1-Math.exp(-dt*8));
      paint(ctx,time);
    },
    reset() { open=pan=touch=0; paint(ctx,0); },
    dispose() { hills.onload=null; },
  };
}
