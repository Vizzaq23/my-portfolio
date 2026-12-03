"use client";
import { useEffect, useRef } from "react";
import styles from "./title-card.module.css";

// Original low-resolution shader, informed by Dawn's field/reveal technique.
const vertex = `#version 300 es
in vec2 position;
void main(){gl_Position=vec4(position,0.,1.);}`;
const fragment = `#version 300 es
precision highp float;
uniform vec2 resolution;
uniform float time;
uniform vec3 trail[8];
uniform vec3 rings[3];
out vec4 color;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
}
float field(vec2 p){
 float v=0.,weight=.55;
 for(int i=0;i<4;i++){v+=noise(p)*weight;p=mat2(.8,.6,-.6,.8)*p*2.1+3.7;weight*=.48;}
 return v;
}
void main(){
 vec2 uv=gl_FragCoord.xy/resolution;
 vec2 p=(uv-.5)*resolution/min(resolution.x,resolution.y);
 float reveal=0.,ripple=0.;
 for(int i=0;i<8;i++)reveal=max(reveal,trail[i].z*(1.-smoothstep(0.,.42,length(p-trail[i].xy))));
 for(int i=0;i<3;i++){
  float age=rings[i].z;
  if(age>=0.&&age<1.4){float d=length(p-rings[i].xy)-age*.65;ripple+=exp(-d*d/.0025)*pow(1.-age/1.4,2.);}
 }
 vec2 drift=vec2(time*.058,-time*.035);
 vec2 warp=vec2(field(p*2.+drift),field(p*2.-drift+5.));
 float terrain=field(p*2.3+warp*1.5+drift);
 float coast=sin(6.28318*(uv.x+uv.y*.85+warp.x*.7)+time*.10);
 float flow=terrain+coast*.065+reveal*.13+ripple*.08;
 // Glacier Sky, supplied palette sheet 07/10: base #5EC6FF and its
 // 50/300/500/700 cyan-blue swatches. Keep existing alpha for text contrast.
 vec3 sky=vec3(94.,198.,255.)/255.;
 vec3 cyan=vec3(143.,227.,255.)/255.; // #8FE3FF
 vec3 blue=vec3(82.,120.,239.)/255.; // #5278EF
 vec3 ice=vec3(170.,238.,255.)/255.; // #AAEEFF
 vec3 frost=vec3(230.,249.,255.)/255.; // #E6F9FF
 vec3 deep=vec3(63.,90.,180.)/255.; // #3F5AB4
 float height=smoothstep(.30,.69,flow);
 vec3 tint=mix(blue,sky,smoothstep(.24,.27,height));
 tint=mix(tint,cyan,smoothstep(.46,.49,height));
 tint=mix(tint,ice,smoothstep(.57,.60,height));
 tint=mix(tint,frost,smoothstep(.78,.81,height));
 float glint=(1.-smoothstep(.014,.035,abs(height-.53)))*(.45+reveal*.55);
 tint=mix(tint,frost,glint);
 // Measure from the nearest frame edge in raster cells so every side has
 // the same pixel scale, even on the tall mobile card.
 vec2 edges=min(uv,1.-uv)*resolution;
 float inset=min(edges.x,edges.y);
 float shore=3.2+2.8*height+sin(coast*3.+time*.7)+1.25*ripple;
 float bank=inset-shore;
 vec3 ocean=mix(blue,sky,smoothstep(-5.,-.8,bank));
 vec3 beach=mix(frost,cyan,smoothstep(.8,2.2,bank));
 vec3 shoreline=mix(ocean,beach,smoothstep(-.65,.25,bank));
 float foam=(1.-smoothstep(.15,.9,abs(bank+.8)))*(.60+.40*coast*coast);
 shoreline=mix(shoreline,frost,foam);
 float rim=1.-smoothstep(1.7,5.,bank);
 float wash=1.-smoothstep(8.,23.,inset);
 // Interior elevation lines follow the same drifting terrain as the coast.
 float elevation=fract(flow*8.);
 float contour=1.-smoothstep(.015,.09,min(elevation,1.-elevation));
 vec3 chart=mix(tint,deep,.50*contour);
 float chartOpacity=.20+.10*contour+.07*wash+.09*reveal+.06*ripple;
 color=vec4(mix(chart,shoreline,rim),mix(chartOpacity,.85,rim));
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
  const locations=Object.fromEntries(["resolution","time","trail[0]","rings[0]"].map(name=>[name,gl.getUniformLocation(program,name)]));
  const motion=matchMedia("(prefers-reduced-motion: reduce)");
  const trails:{x:number;y:number;weight:number}[]=[],rings:{x:number;y:number;age:number}[]=[];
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
   trails.forEach(p=>{p.weight*=Math.exp(-dt/.45);});
   if(pointer){
    const blend=1-Math.exp(-dt/.06);headX+=(pointer.x-headX)*blend;headY+=(pointer.y-headY)*blend;
    const last=trails[0];
    if(!last||Math.hypot(headX-last.x,headY-last.y)>.025)trails.unshift({x:headX,y:headY,weight:1});
    else{last.x=headX;last.y=headY;last.weight=1;}
   }
   while(trails.length>8||(trails.length&&trails[trails.length-1].weight<.01))trails.pop();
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
   else{cancelAnimationFrame(frame);frame=0;pointer=null;trails.length=0;rings.length=0;layer.current?.removeAttribute("data-lit");}
  };
  const resize=()=>{
   // Roughly 3 CSS pixels per cell, with a hard raster-size ceiling on phones.
   const scale=Math.max(3,surface.clientWidth/384,surface.clientHeight/448);
   canvas.width=Math.max(1,Math.ceil(surface.clientWidth/scale));canvas.height=Math.max(1,Math.ceil(surface.clientHeight/scale));
   gl.viewport(0,0,canvas.width,canvas.height);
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
  const leave=()=>{pointer=null;};
  const click=(event:PointerEvent)=>{if(!allowed())return;rings.push({...local(event),age:0});if(rings.length>3)rings.shift();};
  const contextLost=(event:Event)=>{event.preventDefault();lost=true;sync();};
  const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(surface);
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});intersection.observe(surface);
  const preferences=new MutationObserver(sync);preferences.observe(document.documentElement,{attributes:true,attributeFilter:["data-portfolio-walking","data-scenery-paused"]});
  const gameplay=new MutationObserver(sync),hero=surface.closest("#top");if(hero)gameplay.observe(hero,{attributes:true,subtree:true,attributeFilter:["data-playing"]});
  surface.addEventListener("pointermove",move,{passive:true});surface.addEventListener("pointerleave",leave);surface.addEventListener("pointercancel",leave);surface.addEventListener("pointerdown",click,{passive:true});
  canvas.addEventListener("webglcontextlost",contextLost);motion.addEventListener("change",sync);document.addEventListener("visibilitychange",sync);resize();
  return()=>{
   cancelAnimationFrame(frame);resizeObserver.disconnect();intersection.disconnect();preferences.disconnect();gameplay.disconnect();
   surface.removeEventListener("pointermove",move);surface.removeEventListener("pointerleave",leave);surface.removeEventListener("pointercancel",leave);surface.removeEventListener("pointerdown",click);
   canvas.removeEventListener("webglcontextlost",contextLost);motion.removeEventListener("change",sync);document.removeEventListener("visibilitychange",sync);
   gl.deleteBuffer(buffer);gl.deleteProgram(program);
  };
 },[]);
 return <div ref={layer} className={styles.lightLayer} aria-hidden="true"><canvas ref={canvasRef} className={styles.fieldCanvas}/></div>;
}
