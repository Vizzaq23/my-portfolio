"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  Camera, DataTexture, LinearFilter, Mesh, PlaneGeometry, RepeatWrapping, RGBAFormat,
  Scene, ShaderMaterial, Texture, Vector2, Vector4, WebGLRenderer,
} from "three";
import { createCastleWater, type SeaKingPass } from "@/lib/castle-water";
import { ambientMotion, mapBlocked, watchMapMotion } from "@/lib/map-motion";
import { gate, islands, islandImage } from "@/lib/project-map-route";
import { oceanFragment, windTexture } from "./castle-ocean-shader";
import styles from "./map-wave.module.css";

function loadImage(src:string) {
  const image=new Image();
  image.src=src;
  return image.decode().then(()=>image);
}

const vertex=`varying vec2 screenUV;
void main(){screenUV=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}`;

// Mirror each sprite about its own lower silhouette. The water shader samples
// this plate through its moving normals, so a passing crest breaks the reflection.
async function paintReflections() {
  const plate=document.createElement("canvas");plate.width=840;plate.height=560;
  const ctx=plate.getContext("2d")!;
  const output=ctx.createImageData(840,560);
  const coast=ctx.createImageData(210,140);coast.data.fill(255);
  const sprites=[...islands,gate];
  const images=await Promise.all(sprites.map(s=>loadImage(islandImage(s.id))));
  sprites.forEach(({box:[left,top,w,h]},index)=>{
    ctx.clearRect(0,0,w,h);ctx.drawImage(images[index],0,0,w,h);
    const pixels=ctx.getImageData(0,0,w,h).data;
    // Match the asset builder's seafloor projection: roofs and treetops must
    // never generate surf. Derive this from current positions on every load.
    for(let x=0;x<w;x++){
      let first=h,last=-1;
      for(let y=0;y<h;y++)if(pixels[(y*w+x)*4+3]>96){first=Math.min(first,y);last=y;}
      if(last<0)continue;
      const beach=Math.max(first,Math.min(last,Math.round(h*.60+(first-h*.32)*.26)));
      for(let y=beach;y<=last;y++){
        const cell=(Math.floor((top+y)/4)*210+Math.floor((left+x)/4))*4;
        coast.data[cell]=coast.data[cell+1]=coast.data[cell+2]=0;
      }
    }
    for(let x=0;x<w;x++){
      let edge=h-1;
      while(edge>=0&&pixels[(edge*w+x)*4+3]<140)edge--;
      if(edge<h*.4)continue;
      for(let dy=1;dy<=20&&top+edge+dy<560;dy++){
        const y=edge-Math.floor(dy*2.4),dst=((top+edge+dy)*840+left+x)*4;
        if(y<0)break;
        const src=(y*w+x)*4;
        output.data[dst]=pixels[src];output.data[dst+1]=pixels[src+1];output.data[dst+2]=pixels[src+2];
        output.data[dst+3]=pixels[src+3]*(1-dy/21)**1.4;
      }
    }
  });
  ctx.putImageData(output,0,0);return {reflection:plate,coast};
}

type Wake={prevX:number;prevY:number;x:number;y:number;sternOffset:number;prevBend:number;bend:number};

export default function MapWaveSurface({children}:{children:ReactNode}) {
  const worldRef=useRef<HTMLDivElement>(null);
  const canvasRef=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const world=worldRef.current!, canvas=canvasRef.current!;
    const board=world.querySelector<HTMLElement>(".project-map-artboard")!;
    const viewport=board.parentElement!;
    const skiff=board.querySelector<SVGGElement>("[data-water-skiff]");
    const player=board.querySelector<SVGGElement>("[data-player-boat]");
    const playerSurface={bow:NaN,stern:NaN};
    let publishedBow=NaN, publishedStern=NaN;
    let renderer:WebGLRenderer;
    try { renderer=new WebGLRenderer({canvas,antialias:false,alpha:false,depth:false,stencil:false,powerPreference:"low-power"}); }
    catch (error) { console.warn("Castle ocean renderer unavailable",error); return; }
    if(!renderer.extensions.has("EXT_color_buffer_float")){renderer.dispose();return;}
    const scene=new Scene(),camera=new Camera(),geometry=new PlaneGeometry(2,2);
    const wind=new DataTexture(windTexture(128),128,128,RGBAFormat);
    wind.wrapS=wind.wrapT=RepeatWrapping;
    wind.magFilter=wind.minFilter=LinearFilter;
    wind.needsUpdate=true;
    const shadow=new Texture();
    shadow.flipY=false;
    const shoreReflection=new Texture();shoreReflection.flipY=false;
    const uniforms={
      time:{value:0},field:{value:null as Texture|null},coast:{value:null as Texture|null},
      wind:{value:wind},silhouette:{value:shadow},shoreReflection:{value:shoreReflection},king:{value:new Vector4(0,0,0,0)},
      domain:{value:new Vector4()},texel:{value:new Vector2()},chartFrame:{value:new Vector4()}
    };
    const material=new ShaderMaterial({vertexShader:vertex,fragmentShader:oceanFragment,uniforms,depthTest:false,depthWrite:false});
    const ocean=new Mesh(geometry,material);ocean.frustumCulled=false;scene.add(ocean);
    const reduced=matchMedia("(prefers-reduced-motion: reduce)");
    let sim:ReturnType<typeof createCastleWater>|undefined, mask:ImageData|undefined;
    let disposed=false,visible=false,lost=false,frame=0,last=0,bank=0,time=0,ticks=0;
    let boatX=365,boatY=428,heave=0,pitch=0;
    let paddingX=-1,paddingY=-1;
    let contact: {id:number; x:number; y:number; targetX:number; targetY:number; pressed:boolean} | undefined;
    function endStroke(){contact=undefined;}
    function moving(){return visible && ambientMotion(reduced);}
    function draw(){
      if(!sim||lost||disposed||mapBlocked())return;
      const a=world.getBoundingClientRect(),b=board.getBoundingClientRect();
      if(!b.width||!b.height)return;
      // UVs share the island coordinate system through native pan, zoom and resize.
      uniforms.chartFrame.value.set((a.left-b.left)*840/b.width,(a.top-b.top)*560/b.height,a.width*840/b.width,a.height*560/b.height);
      uniforms.field.value=sim.texture;
      uniforms.time.value=time;
      renderer.setRenderTarget(null);
      renderer.render(scene,camera);
      canvas.hidden=false;
    }
    function advance(){
      if(!sim)return;
      time+=1/60;
      // Follow the latest input on the physics clock, including the last few
      // pixels after a flick. A stationary pointer injects no further energy.
      if(contact){
        const dx=contact.targetX-contact.x,dy=contact.targetY-contact.y;
        const distance=Math.hypot(dx,dy);
        if(distance>.05){
          const fraction=distance<.5?1:.68;
          const x=contact.x+dx*fraction,y=contact.y+dy*fraction;
          sim.stroke("pointer",contact.x,contact.y,x,y,contact.pressed?1.25:.72);
          contact.x=x;contact.y=y;
        }
      }
      const phase=time*.27,x=365+32*Math.sin(phase),y=424+4*Math.cos(phase)+2*Math.sin(phase);
      sim.stroke("skiff",boatX,boatY,x,y,1);
      boatX=x;boatY=y;
      if(player){
        const px=Number(player.dataset.x),py=Number(player.dataset.y);
        if(Number.isFinite(px)&&Number.isFinite(py))sim.setHull(px,py,Number(player.dataset.vx)||0,Number(player.dataset.vy)||0);
      }
      sim.step(time);
      if(++ticks%12===0)sim.sampleHull(x,y);
      if(player){
        const px=Number(player.dataset.x),py=Number(player.dataset.y);
        if(ticks%6===3&&Number.isFinite(px)&&Number.isFinite(py))sim.sampleHull(px,py,playerSurface,5);
        // Publish only completed, changed pairs from the existing async GPU read.
        const {bow,stern}=playerSurface;
        if(Number.isFinite(bow) && Number.isFinite(stern) && (bow!==publishedBow || stern!==publishedStern)){
          player.dataset.waterBow=String(publishedBow=bow);
          player.dataset.waterStern=String(publishedStern=stern);
          player.dispatchEvent(new Event("hull-sample"));
        }
      }
      if(skiff){
        pitch+=(Math.max(-10,Math.min(10,(sim.pitch.stern-sim.pitch.bow)*12))-pitch)*.12;
        heave+=(Math.max(-3,Math.min(3,(sim.pitch.stern+sim.pitch.bow)*1.5))-heave)*.12;
        skiff.setAttribute("transform",`translate(${x} ${y-heave}) rotate(${pitch}) scale(${Math.cos(phase)>=0?1:-1} 1)`);
      }
    }
    function paint(now:number){
      frame=0;
      if(!sim||!moving()||lost)return;
      bank+=Math.min(.066,last?(now-last)/1000:1/30);last=now;
      if(bank>=1/30){while(bank>=1/60){advance();bank-=1/60;}draw();}
      frame=requestAnimationFrame(paint);
    }
    function sync(){
      endStroke();
      cancelAnimationFrame(frame); frame=last=0;bank=0;
      if(!sim||!visible||lost||mapBlocked())return;
      draw();
      if(moving())frame=requestAnimationFrame(paint);
    }
    function resize(){
      if(!mask||lost||!world.clientWidth||!board.offsetWidth)return;
      const w=world.clientWidth,h=world.clientHeight;
      const ratio=Math.min(devicePixelRatio,1.25,(matchMedia("(pointer:coarse)").matches?960:1680)/w);
      renderer.setSize(Math.max(1,Math.round(w*ratio)),Math.max(1,Math.round(h*ratio)),false);
      const x=Math.max(4,Math.ceil((w/board.offsetWidth-1)*mask.width/2)+4);
      const y=Math.max(4,Math.ceil((h/board.offsetHeight-1)*mask.height)+4);
      if(!sim||x!==paddingX||y!==paddingY){
        sim?.dispose();sim=createCastleWater(renderer,mask,x,y);paddingX=x;paddingY=y;
        uniforms.coast.value=sim.coast;uniforms.domain.value.copy(sim.domain);uniforms.texel.value.copy(sim.texel);
      }
      sync();
    }
    function ripple(e:PointerEvent){
      if(!sim||!moving()||!e.isPrimary||(e.target instanceof Element&&e.target.closest("a,button"))){endStroke();return;}
      const r=board.getBoundingClientRect(),x=(e.clientX-r.left)*840/r.width,y=(e.clientY-r.top)*560/r.height;
      if(!contact||contact.id!==e.pointerId||e.type==="pointerdown"){
        contact={id:e.pointerId,x,y,targetX:x,targetY:y,pressed:e.buttons!==0};
      }else{
        contact.targetX=x;contact.targetY=y;
        contact.pressed=e.buttons!==0;
      }
      if(e.type==="pointerdown")sim.stroke("tap",x,y,x,y,.85);
    }
    function splash(e:Event){const {x,y}=(e as CustomEvent<{x:number;y:number}>).detail;if(moving())sim?.stroke("splash",x,y,x,y,1.6);}
    function shipWake(e:Event){
      if(!sim||!moving())return;
      const {prevX,prevY,x,y,sternOffset,prevBend,bend}=(e as CustomEvent<Wake>).detail;
      sim.stroke("ship",prevX,prevY,x,y,1.45);
      if(Math.abs(bend)>.1)sim.stroke("stern",prevX+sternOffset,prevY+prevBend,x+sternOffset,y+bend,.95);
    }
    function seaKing(e:Event){
      const pass=(e as CustomEvent<SeaKingPass|null>).detail;
      if(!pass){uniforms.king.value.w=0;if(!moving()&&visible)draw();return;}
      uniforms.king.value.set(pass.x,pass.y,pass.angle,pass.opacity);
      if(moving()&&pass.opacity>.12)sim?.stroke("king",pass.prevX,pass.prevY,pass.x,pass.y,pass.opacity);
    }
    function contextLost(){
      lost=true;canvas.hidden=true;cancelAnimationFrame(frame);
      if(player) { delete player.dataset.waterBow; delete player.dataset.waterStern; }
      publishedBow=publishedStern=playerSurface.bow=playerSurface.stern=NaN;
    }
    function restored(){lost=false;sim?.dispose();sim=undefined;resize();}
    function pan(){endStroke();if(!frame&&visible)draw();}
    const visibility=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
    visibility.observe(world);
    const size=new ResizeObserver(resize);size.observe(world);size.observe(board);
    const unwatch=watchMapMotion(reduced, sync);
    const abort=new AbortController(),opts={passive:true,signal:abort.signal};
    world.addEventListener("pointerdown",ripple,opts);world.addEventListener("pointermove",ripple,opts);
    for(const name of ["pointerleave","pointercancel","pointerup"])world.addEventListener(name,endStroke,opts);
    world.addEventListener("castle-water-splash",splash,opts);world.addEventListener("castle-ship-wake",shipWake,opts);world.addEventListener("castle-sea-king",seaKing,opts);
    viewport.addEventListener("scroll",pan,opts);
    canvas.addEventListener("webglcontextlost",contextLost,opts);canvas.addEventListener("webglcontextrestored",restored,opts);
    Promise.all([loadImage("/worlds/archipelago/sea-king.svg"),paintReflections()]).then(([sprite,{reflection,coast}])=>{
      if(disposed)return;
      shadow.image=sprite;shadow.needsUpdate=true;
      shoreReflection.image=reflection;shoreReflection.needsUpdate=true;
      mask=coast;
      resize();
    }).catch(error=>{console.warn("Castle ocean initialization failed",error);canvas.hidden=true;});
    return ()=>{
      disposed=true;abort.abort();cancelAnimationFrame(frame);visibility.disconnect();size.disconnect();unwatch();
      sim?.dispose();geometry.dispose();material.dispose();wind.dispose();shadow.dispose();shoreReflection.dispose();renderer.dispose();
    };
  },[]);
  return <div ref={worldRef} className={styles.world}>
    <canvas ref={canvasRef} data-castle-ocean="" className={styles.canvas} aria-hidden="true" hidden/>
    {children}
  </div>;
}
