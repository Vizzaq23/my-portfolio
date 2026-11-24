"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { createCastleWater } from "@/lib/castle-water";
import styles from "./map-wave.module.css";

const vertex = `attribute vec2 position;
varying vec2 uv;
void main(){uv=position*vec2(.5,-.5)+.5;gl_Position=vec4(position,0.,1.);}`;
const fragment = `precision mediump float;
varying vec2 uv;
uniform sampler2D art;
uniform sampler2D field;
void main(){
  vec4 sampleField=texture2D(field,uv);
  float water=smoothstep(.60,.99,sampleField.a);
  if(water==0.) discard;
  vec2 slope=(sampleField.rg-vec2(128./255.))*2.;
  vec2 bent=uv+slope*vec2(.009,.013)*water;
  float safeShore=smoothstep(.60,.99,texture2D(field,bent).a);
  vec3 base=texture2D(art,mix(uv,bent,safeShore)).rgb;
  float sun=dot(slope,vec2(.6,-.8));
  vec3 lit=base*(1.+sun*.48)+vec3(.73,.87,1.)*max(0.,sun)*.23;
  gl_FragColor=vec4(lit,water);
}`;

function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  return image.decode().then(() => image);
}

export default function MapWaveSurface({ children, artwork }: { children: ReactNode; artwork: string }) {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const surface = surfaceRef.current!, canvas = canvasRef.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    const gl = canvas.getContext("webgl", { alpha:true, antialias:false, depth:false, premultipliedAlpha:false });
    if (!gl) return;
    const program = gl.createProgram(), buffer = gl.createBuffer();
    const art = gl.createTexture(), field = gl.createTexture();
    const shaders: WebGLShader[] = [];
    let disposed = false, visible = false, ready = false, frame = 0, last = 0, bank = 0;
    let simulation: ReturnType<typeof createCastleWater>;
    let width = 0, height = 0;
    function allowed() {
      return ready && visible && !document.hidden && !reduced.matches &&
        document.documentElement.dataset.sceneryPaused !== "true" &&
        document.documentElement.dataset.portfolioWalking !== "true";
    }
    function paint(now: number) {
      frame = 0;
      if (!allowed()) return;
      bank += last ? Math.min((now-last)/1000,.1) : 1/30;
      last = now;
      if (bank >= 1/30) {
        while (bank >= 1/60) { simulation.step(); bank -= 1/60; }
        gl!.activeTexture(gl!.TEXTURE1);
        gl!.texSubImage2D(gl!.TEXTURE_2D,0,0,0,width,height,gl!.RGBA,gl!.UNSIGNED_BYTE,simulation.normals());
        gl!.clear(gl!.COLOR_BUFFER_BIT);
        gl!.drawArrays(gl!.TRIANGLES,0,3);
      }
      frame = requestAnimationFrame(paint);
    }
    function sync() {
      cancelAnimationFrame(frame);
      frame = last = 0;
      canvas.hidden = !allowed();
      if (!canvas.hidden) frame = requestAnimationFrame(paint);
    }
    function resize() {
      const scale = Math.min(devicePixelRatio, 1.5, 1600 / surface.clientWidth);
      canvas.width = Math.max(1,Math.round(surface.clientWidth*scale));
      canvas.height = Math.max(1,Math.round(surface.clientHeight*scale));
      gl!.viewport(0,0,canvas.width,canvas.height);
    }
    let lastWake = 0;
    function ripple(event: PointerEvent) {
      if (!allowed() || (event.target instanceof Element && event.target.closest("button,a"))) return;
      if (event.type === "pointermove" && event.timeStamp-lastWake < 45) return;
      lastWake = event.timeStamp;
      const r = surface.getBoundingClientRect();
      simulation.disturb((event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height,
        event.type === "pointerdown" ? 1.6 : .45);
    }
    const visibility = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    visibility.observe(surface);
    const size = new ResizeObserver(resize);
    size.observe(surface);
    const prefs = new MutationObserver(sync);
    prefs.observe(document.documentElement,{attributes:true,attributeFilter:["data-scenery-paused","data-portfolio-walking"]});
    reduced.addEventListener("change",sync);
    document.addEventListener("visibilitychange",sync);
    surface.addEventListener("pointerdown",ripple,{passive:true});
    surface.addEventListener("pointermove",ripple,{passive:true});
    const lost = () => { ready=false; sync(); };
    canvas.addEventListener("webglcontextlost",lost);

    Promise.all([loadImage(artwork), loadImage("/worlds/castle-water-mask.png")]).then(([image,mask]) => {
      if (disposed || !program || !buffer || !art || !field) return;
      for (const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]] as const) {
        const shader=gl.createShader(kind);
        if (!shader) return;
        shaders.push(shader); gl.shaderSource(shader,source); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) return;
        gl.attachShader(program,shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      const position=gl.getAttribLocation(program,"position");
      gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position,2,gl.FLOAT,false,0,0);
      width=mask.width; height=mask.height;
      const grid=document.createElement("canvas"); grid.width=width; grid.height=height;
      const ctx=grid.getContext("2d")!;
      ctx.drawImage(mask,0,0);
      const rgba=ctx.getImageData(0,0,width,height).data;
      simulation=createCastleWater(Uint8Array.from({length:width*height},(_,i)=>rgba[i*4]),width,height);
      for (const [unit,texture,name] of [[0,art,"art"],[1,field,"field"]] as const) {
        gl.activeTexture(gl.TEXTURE0+unit); gl.bindTexture(gl.TEXTURE_2D,texture);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.uniform1i(gl.getUniformLocation(program,name),unit);
      }
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,simulation.normals());
      gl.activeTexture(gl.TEXTURE0);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      resize(); ready=true; sync();
    }).catch(() => { /* The static artwork remains available. */ });

    return () => {
      disposed=true; cancelAnimationFrame(frame); visibility.disconnect(); size.disconnect(); prefs.disconnect();
      surface.removeEventListener("pointermove",ripple); surface.removeEventListener("pointerdown",ripple);
      reduced.removeEventListener("change",sync); document.removeEventListener("visibilitychange",sync);
      canvas.removeEventListener("webglcontextlost",lost);
      gl.deleteTexture(art); gl.deleteTexture(field); gl.deleteBuffer(buffer);
      shaders.forEach(shader=>gl.deleteShader(shader)); gl.deleteProgram(program);
    };
  },[artwork]);

  return <div ref={surfaceRef} className={`project-map-artboard ${styles.surface}`}>
    <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" hidden />
    {children}
  </div>;
}
