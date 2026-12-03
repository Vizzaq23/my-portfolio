import { DataTexture, LinearFilter, RGBAFormat, Vector2, Vector4, type WebGLRenderer } from "three";
import { GPUComputationRenderer } from "three/addons/misc/GPUComputationRenderer.js";

export type SeaKingPass = {x:number; y:number; prevX:number; prevY:number; angle:number; opacity:number};

// Positions use the map's 840 x 560 chart. The field includes the sea outside
// the chart, so a stroke at the screen edge travels into the same simulation.
const cell = 4;
const sources = ["pointer","splash","skiff","ship","stern","king","tap"] as const;
type Source = typeof sources[number];

const stepShader = `
uniform sampler2D coast;
uniform vec2 origin;
uniform float clockTime;
uniform vec4 playerHull;
uniform float hullActive;
uniform vec4 strokes[7];
uniform float strengths[7];
void main(){
  vec2 st=gl_FragCoord.xy/resolution.xy;
  vec2 p=origin+gl_FragCoord.xy*4.;
  vec2 texel=1./resolution.xy;
  vec4 terrain=texture2D(coast,st), state=texture2D(water,st);
  if(terrain.a<.5){gl_FragColor=vec4(0.);return;}
  vec2 ex=vec2(texel.x,0.),ey=vec2(0.,texel.y);
  float l=mix(state.r,texture2D(water,st-ex).r,texture2D(coast,st-ex).a);
  float r=mix(state.r,texture2D(water,st+ex).r,texture2D(coast,st+ex).a);
  float u=mix(state.r,texture2D(water,st-ey).r,texture2D(coast,st-ey).a);
  float d=mix(state.r,texture2D(water,st+ey).r,texture2D(coast,st+ey).a);
  // R is surface elevation; G is vertical velocity. Reflect at a solid face.
  float v=.992*(state.g+.24*(l+r+u+d-4.*state.r));
  vec2 flow=vec2(l-r,u-d)*.28;
  float bubbles=0.;
  float displacement=0.;
  for(int i=0;i<7;i++){
    if(strengths[i]<=0.)continue;
    vec2 a=strokes[i].xy,b=strokes[i].zw,travel=b-a;
    float dist=length(travel);
    vec2 heading=travel/max(.01,dist);
    vec2 rel=(p-mix(a,b,clamp(dot(p-a,travel)/max(.01,dist*dist),0.,1.)))/4.;
    if(i==0){
      // A finger cuts a trough and lifts both shoulders. The cross-section
      // integrates to zero, and the wave solver carries the crests outward.
      float width=mix(1.35,2.05,smoothstep(0.,14.,dist));
      vec2 side=vec2(-heading.y,heading.x);
      float across=dot(rel,side)/width;
      float cap=dot(rel,heading)/width;
      float swept=exp(-across*across-cap*cap);
      float shoulders=(2.*across*across-1.)*swept;
      displacement+=strengths[i]*shoulders*.58;
      continue;
    }
    if(i==6){
      float q=dot(rel,rel)/3.2;
      displacement+=strengths[i]*(q-1.)*exp(-q);
      continue;
    }
    float radius=i==5?3.3:(i==2?1.1:1.7);
    float bell=exp(-dot(rel,rel)/(radius*radius));
    float push=strengths[i]*bell;
    if(i==1){v+=push*.44;bubbles+=push*.13;}
    else{
      float along=dot(rel,heading), across=dot(rel,vec2(-heading.y,heading.x));
      v+=push*(along/radius+.18*(across*across/(radius*radius)-.5));
      flow+=push*(heading*.36+vec2(-heading.y,heading.x)*across*.65);
      bubbles+=push*min(1.,abs(across)/radius)*(i==5?.035:.16);
    }
  }
  if(hullActive>.5){
    // A moving pressure footprint depresses the hull and pushes water aside.
    // Released cells rebound through the same wave equation as shore impacts.
    vec2 velocity=playerHull.zw;
    float speed=clamp(length(velocity)/112.,0.,1.);
    vec2 forward=length(velocity)>1.?normalize(velocity):vec2(1.,0.);
    vec2 side=vec2(-forward.y,forward.x),relative=p-playerHull.xy;
    float along=dot(relative,forward),across=dot(relative,side);
    float hull=exp(-along*along/230.-across*across/30.);
    v+=(-.7-state.r)*hull*.07;
    float bow=exp(-pow((along-17.)/6.,2.)-across*across/80.);
    float shoulders=exp(-along*along/250.-pow((abs(across)-8.)/3.5,2.));
    v+=speed*(bow*.12+shoulders*.055);
    float stern=exp(-pow((along+17.)/8.,2.)-across*across/35.);
    v+=stern*speed*.025*sin(clockTime*17.+across*.65);
    bubbles+=speed*speed*(bow*.024+shoulders*.012+stern*.017);
    flow+=side*sign(across)*hull*speed*.5;
  }
  vec2 previous=st-clamp(flow,vec2(-.7),vec2(.7))*texel;
  float carried=mix(state.b,texture2D(water,previous).b,texture2D(coast,previous).a);
  float breaking=(1.-smoothstep(.0,.15,terrain.b))*max(0.,abs(v)-.06)*.36;
  // Incoming swell along the open upper boundary of the domain.
  float h=clamp(state.r+v+displacement,-6.,6.);
  if(gl_FragCoord.y<1.)h=.4*sin(clockTime*1.8+p.x*.025);
  gl_FragColor=vec4(h,clamp(v,-2.,2.),clamp(carried*.986+breaking+bubbles,0.,1.),1.);
}`;

export function createCastleWater(renderer:WebGLRenderer, mask:ImageData, marginX:number, marginY:number) {
  const w=mask.width+2*marginX,h=mask.height+2*marginY;
  const origin=new Vector2(-marginX*cell,-marginY*cell);
  const domain=new Vector4(origin.x,origin.y,1/(w*cell),1/(h*cell));
  const terrain=new Uint8Array(w*h*4);
  const distance=new Float32Array(w*h);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const mx=x-marginX,my=y-marginY;
    const sea=mx<0||my<0||mx>=mask.width||my>=mask.height||mask.data[(my*mask.width+mx)*4]>127;
    distance[y*w+x]=sea?16:0;
    terrain[(y*w+x)*4+3]=sea?255:0;
  }
  // Two chamfer passes give the shoal gradient without stairs or shoals around pilings.
  for(const direction of [1,-1]){
    for(let j=0;j<h;j++) for(let k=0;k<w;k++){
      const y=direction===1?j:h-1-j,x=direction===1?k:w-1-k,i=y*w+x;
      const px=x-direction,py=y-direction;
      if(px>=0&&px<w)distance[i]=Math.min(distance[i],distance[y*w+px]+1);
      if(py<0||py>=h)continue;
      distance[i]=Math.min(distance[i],distance[py*w+x]+1);
      if(x>0)distance[i]=Math.min(distance[i],distance[py*w+x-1]+Math.SQRT2);
      if(x<w-1)distance[i]=Math.min(distance[i],distance[py*w+x+1]+Math.SQRT2);
    }
  }
  for(let i=0;i<w*h;i++)terrain[i*4+2]=Math.round(distance[i]*15);
  const coast=new DataTexture(terrain,w,h,RGBAFormat);
  coast.minFilter=coast.magFilter=LinearFilter;
  coast.needsUpdate=true;
  const gpu=new GPUComputationRenderer(w,h,renderer);
  const variable=gpu.addVariable("water",stepShader,gpu.createTexture());
  gpu.setVariableDependencies(variable,[variable]);
  if(renderer.extensions.has("OES_texture_float_linear")) variable.minFilter=variable.magFilter=LinearFilter;
  const strokes=sources.map(()=>new Vector4());
  const strengths=new Float32Array(sources.length);
  Object.assign(variable.material.uniforms,{
    coast:{value:coast},origin:{value:origin},clockTime:{value:0},playerHull:{value:new Vector4()},hullActive:{value:0},strokes:{value:strokes},strengths:{value:strengths}
  });
  const error=gpu.init();
  if(error){gpu.dispose();coast.dispose();throw new Error(error);}
  let disposed=false, sampling=false;
  const pitch={bow:0,stern:0};
  return {
    coast,domain,texel:new Vector2(1/w,1/h),pitch,
    get texture(){return gpu.getCurrentRenderTarget(variable).texture;},
    stroke(source:Source,x0:number,y0:number,x:number,y:number,force:number){
      const i=sources.indexOf(source),s=strokes[i];
      if(strengths[i]===0)s.set(x0,y0,x,y);else{s.z=x;s.w=y;}
      const stationary=source==="splash"||source==="tap";
      strengths[i]=Math.min(1.6, strengths[i]+force*(stationary?1:Math.min(1,Math.hypot(x-x0,y-y0)/3)));
    },
    step(time:number){variable.material.uniforms.clockTime.value=time;gpu.compute();strengths.fill(0);},
    setHull(x:number,y:number,vx:number,vy:number){
      variable.material.uniforms.playerHull.value.set(x,y,vx,vy);
      variable.material.uniforms.hullActive.value=1;
    },
    sampleHull(x:number,y:number,result=pitch,halfSpan=2){
      if(sampling||disposed)return;
      sampling=true;
      const count=halfSpan*2+1,sample=new Float32Array(count*4);
      const sx=Math.max(0,Math.min(w-count,Math.floor((x-origin.x)/cell)-halfSpan)),sy=Math.max(0,Math.min(h-1,Math.floor((y-origin.y)/cell)));
      void renderer.readRenderTargetPixelsAsync(gpu.getCurrentRenderTarget(variable),sx,sy,count,1,sample)
        .then(()=>{if(!disposed){result.stern=sample[0];result.bow=sample[(count-1)*4];}})
        .catch(()=>{}).finally(()=>{sampling=false;});
    },
    dispose(){disposed=true;gpu.dispose();coast.dispose();}
  };
}
