"use client";
import { useEffect, useRef } from "react";
import styles from "./title-card.module.css";
import { stepPixelWake, type PixelWake } from "@/lib/dither-physics";

// Original low-resolution shader, informed by Dawn's field/reveal technique.
const vertex = `#version 300 es
in vec2 position;
void main(){gl_Position=vec4(position,0.,1.);}`;
const fragment = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float time;
uniform vec3 skyColors[4];
uniform vec3 trail[8];
uniform vec3 rings[3];
uniform float header;
uniform vec2 stars;
out vec4 color;

// Stepped four-point star in the same pixel grid as the foil.
float sparkle(vec2 delta,float radius,float phase){
 float pulse=pow(max(0.,cos(time*1.7-phase)),8.);
 vec2 d=abs(floor(delta+.5));
 float size=radius*(.68+.32*pulse);
 return step(max(d.x,d.y),size)*step(min(d.x,d.y),floor(size*.38))*
        step(d.x+d.y,size)*(.56+.44*pulse);
}
void main(){
 vec2 cell=gl_FragCoord.xy;
 vec2 p=(cell-.5*resolution)/min(resolution.x,resolution.y);
 vec2 extent=vec2(resolution.x,resolution.y-header);
 vec2 edge=min(cell,extent-cell);
 float inset=min(edge.x,edge.y);
 if(inset<0.){color=vec4(0.);return;}

 // Trace a continuous reflection around all four edges of the exposed paper.
 float perimeter=2.*(extent.x+extent.y);
 float along=edge.x<edge.y
   ? (cell.x<extent.x*.5 ? perimeter-cell.y : extent.x+cell.y)
   : (cell.y<extent.y*.5 ? cell.x : perimeter-extent.y-cell.x);
 float arc=abs(fract(along/perimeter+time/9.)-.5);
 float glint=1.-smoothstep(.002,.058,arc);
 float rim=1.-smoothstep(1.,2.6,inset);
 float margin=1.-smoothstep(0.,23.,inset);

 float reveal=0.;
 for(int i=0;i<8;i++){
  float distanceToPointer=length(p-trail[i].xy);
  reveal=max(reveal,trail[i].z*(1.-smoothstep(.02,.32,distanceToPointer)));
 }
 for(int i=0;i<3;i++){
  float age=rings[i].z;
  if(age>=0.){
   float wave=abs(length(p-rings[i].xy)-age*.43);
   reveal=max(reveal,(1.-smoothstep(.0,.055,wave))*(1.-smoothstep(.0,.8,age)));
  }
 }
 reveal=min(reveal,1.);
 vec3 gold=vec3(1.,.72,.24);
 vec3 ink=vec3(.78,.43,.06);
 vec3 sky=mix(skyColors[1],skyColors[3],.45);
 float angle=dot(p-trail[0].xy,vec2(.89,.46));
 float band=1.-smoothstep(.012,.115,abs(angle));
 vec3 foil=mix(gold,mix(sky,vec3(.68,.64,1.),.35),smoothstep(-.13,.08,angle));
 foil=mix(foil,vec3(1.,1.,.94),.78*band);

 // Sparse, screen-locked halftone. Leave the paper clear between interactions.
 ivec2 grid=ivec2(cell);
 float dotMask=float((grid.x+grid.y)%2==0);
 float wash=.12*margin+.07*glint*margin;
 float alpha=wash+dotMask*(.14*margin+.22*reveal)+reveal*(.09+.22*band);
 vec3 tint=mix(mix(ink,gold,.6),foil,reveal);
 tint=mix(tint,mix(gold,vec3(1.,1.,.9),glint),rim);
 alpha=mix(alpha,.42+.55*glint,rim);
 if(stars.x>0.){
  vec2 d=cell-stars;
  float star=max(sparkle(d,4.,0.),max(sparkle(d-vec2(8.,8.),2.,.85),sparkle(d+vec2(9.,7.),2.,1.6)));
  if(star>0.){tint=mix(ink,gold,star);alpha=.64+.36*star;}
 }
 color=vec4(tint,alpha);
}`;

export default function TitleCardEffects() {
 const layer=useRef<HTMLDivElement>(null),canvasRef=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const surface=layer.current?.parentElement,canvas=canvasRef.current;
  if(!surface||!canvas)return;
  const gl=canvas.getContext("webgl2",{alpha:true,premultipliedAlpha:false,antialias:false,depth:false,stencil:false});
  if(!gl)return; // Plain cream card remains on unsupported devices.
  const shaders:WebGLShader[]=[];
  const compile=(type:number,source:string)=>{
   const shader=gl.createShader(type);if(!shader)return null;
   shaders.push(shader);gl.shaderSource(shader,source);gl.compileShader(shader);
   return gl.getShaderParameter(shader,gl.COMPILE_STATUS)?shader:null;
  };
  const vs=compile(gl.VERTEX_SHADER,vertex),fs=compile(gl.FRAGMENT_SHADER,fragment),program=gl.createProgram();
  if(!vs||!fs||!program){shaders.forEach(s=>gl.deleteShader(s));if(program)gl.deleteProgram(program);return;}
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.bindAttribLocation(program,0,"position");gl.linkProgram(program);
  shaders.forEach(s=>gl.deleteShader(s));
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);return;}
  const buffer=gl.createBuffer();if(!buffer){gl.deleteProgram(program);return;}
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.useProgram(program);
  const locations=Object.fromEntries(["resolution","time","trail[0]","rings[0]","skyColors[0]","header","stars"].map(name=>[name,gl.getUniformLocation(program,name)]));
  const hero=surface.closest("#top");
  const syncPalette=()=>{
   const css=getComputedStyle(surface);
   const fallback=[[45,127,211],[95,164,232],[169,207,243],[233,244,253]];
   const colors=fallback.flatMap((rgb,i)=>{
    const channels=css.getPropertyValue(`--sky-color-${i}`).match(/[\d.]+/g)?.map(Number);
    return (channels?.length===3?channels:rgb).map(value=>value/255);
   });
   gl.uniform3fv(locations["skyColors[0]"],new Float32Array(colors));
  };
  syncPalette();
  const paletteObserver=new MutationObserver(syncPalette);
  if(hero)paletteObserver.observe(hero,{attributes:true,attributeFilter:["style"]});
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const trails:PixelWake[]=[],rings:{x:number;y:number;age:number}[]=[];
  const trailData=new Float32Array(24),ringData=new Float32Array(9);
  let frame=0,previous=0,elapsed=0,visible=false,running=false,lost=false;
  let pointer:{x:number;y:number}|null=null,headX=0,headY=0,initialized=false;
  const allowed=()=>visible&&!document.hidden&&!motion.matches&&!lost&&
   document.documentElement.dataset.portfolioWalking!=="true"&&document.documentElement.dataset.sceneryPaused!=="true"&&
   !surface.closest("#top")?.querySelector('[data-playing="true"]');
  const draw=(now:number)=>{
   frame=0;if(!allowed())return;
   // Decorative field runs at 30fps; gameplay has its own independent clock.
   if(previous&&now-previous<32){frame=requestAnimationFrame(draw);return;}
   const dt=previous?Math.min((now-previous)/1000,.06):1/30;previous=now;elapsed+=dt;
   trails.forEach(p=>stepPixelWake(p,dt));
   if(pointer){
    const oldX=headX,oldY=headY;
    const blend=1-Math.exp(-dt/.08);headX+=(pointer.x-headX)*blend;headY+=(pointer.y-headY)*blend;
    const vx=(headX-oldX)/dt,vy=(headY-oldY)/dt,speed=Math.hypot(vx,vy);
    const weight=1+Math.min(.5,speed*.18),drag=Math.min(.14,.5/Math.max(speed,.001));
    const last=trails[0];
    if(!last||Math.hypot(headX-last.homeX,headY-last.homeY)>.025)trails.unshift({x:headX,y:headY,homeX:headX,homeY:headY,vx:vx*drag,vy:vy*drag,weight,weightVelocity:0});
    else{last.x=headX;last.y=headY;last.homeX=headX;last.homeY=headY;last.vx=vx*drag;last.vy=vy*drag;last.weight=weight;last.weightVelocity=0;}
   }
   while(trails.length>8||(trails.length&&Math.abs(trails[trails.length-1].weight)<.002&&Math.abs(trails[trails.length-1].weightVelocity)<.02))trails.pop();
   rings.forEach(r=>{r.age+=dt;});while(rings.length&&rings[0].age>1.4)rings.shift();
   trailData.fill(0);ringData.fill(0);for(let i=0;i<3;i++)ringData[i*3+2]=-1;
   trails.forEach((p,i)=>trailData.set([p.x,p.y,p.weight],i*3));rings.forEach((r,i)=>ringData.set([r.x,r.y,r.age],i*3));
   gl.uniform2f(locations.resolution,canvas.width,canvas.height);gl.uniform1f(locations.time,elapsed);
   gl.uniform3fv(locations["trail[0]"],trailData);gl.uniform3fv(locations["rings[0]"],ringData);gl.drawArrays(gl.TRIANGLES,0,3);
   frame=requestAnimationFrame(draw);
  };
  const sync=()=>{
   const next=allowed();canvas.dataset.running=String(next);if(next===running)return;
   running=next;previous=0;
   if(next){layer.current?.setAttribute("data-lit","true");frame=requestAnimationFrame(draw);}
   else{cancelAnimationFrame(frame);frame=0;pointer=null;initialized=false;trails.length=0;rings.length=0;layer.current?.removeAttribute("data-lit");}
  };
  const resize=()=>{
   // Roughly 3 CSS pixels per cell, with a hard raster-size ceiling on phones.
   const scale=Math.max(3,surface.clientWidth/384,surface.clientHeight/448);
   canvas.width=Math.max(1,Math.ceil(surface.clientWidth/scale));canvas.height=Math.max(1,Math.ceil(surface.clientHeight/scale));
   gl.viewport(0,0,canvas.width,canvas.height);
   const rect=canvas.getBoundingClientRect();
   const sx=canvas.width/Math.max(1,rect.width),sy=canvas.height/Math.max(1,rect.height);
   const header=surface.querySelector("header")?.getBoundingClientRect();
   gl.uniform1f(locations.header,header ? (header.bottom-rect.top)*sy : 0);
   const name=surface.querySelector("h1 bdi")?.getBoundingClientRect();
   const column=surface.querySelector(".hero-profile-main")?.getBoundingClientRect();
   // Measure the actual font and leave room for both satellite stars.
   if(name&&column&&(column.right-name.right)*sx>24){
    gl.uniform2f(locations.stars,((name.right+column.right)/2-rect.left)*sx,(rect.bottom-name.bottom)*sy);
   }else gl.uniform2f(locations.stars,-1,0);
  };
  const local=(event:PointerEvent)=>{
   const rect=canvas.getBoundingClientRect();
   const unit=Math.max(1,Math.min(rect.width,rect.height));
   return {x:(event.clientX-rect.left-rect.width/2)/unit,y:(rect.top+rect.height/2-event.clientY)/unit};
  };
  const move=(event:PointerEvent)=>{
   if(!allowed()||event.pointerType==="touch")return;pointer=local(event);
   if(!initialized){headX=pointer.x;headY=pointer.y;initialized=true;}
  };
  const leave=()=>{pointer=null;initialized=false;};
  const click=(event:PointerEvent)=>{if(!allowed())return;rings.push({...local(event),age:0});if(rings.length>3)rings.shift();};
  const contextLost=(event:Event)=>{event.preventDefault();lost=true;sync();};
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(surface);
  surface.querySelectorAll('header,h1 bdi').forEach(node=>resizeObserver.observe(node));
  document.fonts.addEventListener('loadingdone',resize);
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});intersection.observe(surface);
  const preferences=new MutationObserver(sync);preferences.observe(document.documentElement,{attributes:true,attributeFilter:["data-portfolio-walking","data-scenery-paused"]});
  const gameplay=new MutationObserver(sync);if(hero)gameplay.observe(hero,{attributes:true,subtree:true,attributeFilter:["data-playing"]});
  surface.addEventListener("pointermove",move,{passive:true});surface.addEventListener("pointerleave",leave);surface.addEventListener("pointercancel",leave);surface.addEventListener("pointerdown",click,{passive:true});
  canvas.addEventListener("webglcontextlost",contextLost);motion.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);resize();
  return()=>{
   cancelAnimationFrame(frame);resizeObserver.disconnect();document.fonts.removeEventListener('loadingdone',resize);intersection.disconnect();preferences.disconnect();gameplay.disconnect();paletteObserver.disconnect();
   surface.removeEventListener("pointermove",move);surface.removeEventListener("pointerleave",leave);surface.removeEventListener("pointercancel",leave);surface.removeEventListener("pointerdown",click);
   canvas.removeEventListener("webglcontextlost",contextLost);motion.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);
   gl.deleteBuffer(buffer);gl.deleteProgram(program);
  };
 },[]);
 return <div ref={layer} className={styles.lightLayer} aria-hidden="true"><canvas ref={canvasRef} className={styles.fieldCanvas}/></div>;
}
