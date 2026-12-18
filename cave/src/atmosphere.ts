import * as T from 'three';
import { center, clamp, ease, mooring, sunsetX } from './path';
import { dice, spring } from './geology';
import { basin, waterfall } from './spring';

const sheetVertex = `
 varying vec2 st;
 varying vec3 vWorld;
 void main(){
  st=uv;
  vec4 point=modelMatrix*vec4(position,1.);
  vWorld=point.xyz;
  gl_Position=projectionMatrix*viewMatrix*point;
 }`;
export function water(scene: T.Scene, grain: T.Texture, clock: { value: number }, reflection: T.Texture) {
  const mat = new T.ShaderMaterial({
    vertexShader: sheetVertex,
    fragmentShader: `
 uniform sampler2D grain,reflection;
 uniform float clock;
 uniform vec2 size;
 uniform vec2 mooring, hullAxis;
 uniform vec3 falls[2];
 uniform vec3 lights[4];
 varying vec3 vWorld;
 void main(){
  vec3 v=cameraPosition-vWorld;
  float d=length(v); v/=d;
  vec2 p=vWorld.xz;
  float dusk=smoothstep(34.,44.,-cameraPosition.z);
  // Two long cross swells carry much shorter capillary waves. The offsets
  // depend on world position so they stay locked to the pool when scrubbing.
  float t=clock*.074;
  vec2 uv=mat2(.978,-.208,.208,.978)*p;
  vec4 a=texture2D(grain,uv*vec2(.087,.29)+vec2(t*.17,t*.26));
  vec4 b=texture2D(grain,mat2(.186,.066,-.051,.61)*p-vec2(t*.24,t*.41)+a.gb*.006);
  vec4 c=texture2D(grain,p*vec2(.45,1.59)+vec2(-t*.49,t*.57));
  vec2 tilt=vec2(sin(p.x*4.1-p.y*2.2+t*11.),
    cos(p.y*8.2+p.x*1.32+t*18.+a.r*3.)+sin(14.4*p.y-2.5*p.x-t*15.)*.49);
  vec2 ripple=(a.gb+b.gb*.82+c.gb*.51-1.165)+tilt*vec2(.033,.075);
  // Project onto the hull's longitudinal and transverse axes. A short,
  // broken crest picks up the sunset as the boat rocks at its mooring.
  vec2 relative=p-mooring;
  vec2 keel=vec2(dot(relative,hullAxis),dot(relative,vec2(-hullAxis.y,hullAxis.x)));
  float edge=length(keel*vec2(.477,1.))-.603;
  float impact=0.;
  for(int k=0;k<2;k++){
    vec2 rel=(p-falls[k].xz)*vec2(.84,1.);
    float r=length(rel);
    if (r<2.3) {
      // The separate streams send overlapping crests through wind shear.
      float prop=r*25.-clock*5.62+(a.r-.5)*6.2+tilt.y*.64;
      float secondary=length(rel+vec2(.21,-.067))*31.-clock*6.3+b.r*4.;
      float wake=exp(-r*2.2)*(1.-smoothstep(1.36,2.3,r));
      float churn=smoothstep(.31,.73,c.r*.56+b.r*.44+.17*sin(secondary));
      ripple+=(sin(prop)+.48*sin(secondary))*wake*rel/(r+.02)*vec2(.31,.48);
      float fringe=pow(max(0.,cos(prop)),4.)*churn;
      impact+=wake*(.075+fringe*.49+(.21+.76*churn)*exp(-r*3.1));
    }
  }
  float wakeFade=exp(-3.7*abs(edge));
  float rings=sin(edge*28.-clock*1.96+a.r*8.3+tilt.y*.78)*wakeFade;
  ripple+=rings*vec2(.045,.145);
  vec3 n=normalize(vec3(ripple.x*.16,1.,ripple.y*.27));
  vec2 coord=gl_FragCoord.xy/size;
  coord.y=1.-coord.y;
  coord+=ripple*vec2(.043,.155)*min(1.,7.4/d)*mix(.46,1.,smoothstep(.0,.19,edge));
  // The sRGB attachment is decoded by the sampler. Mix radiance in linear
  // space and only convert at the end, like the lit stone and the hull.
  vec3 reflectionRGB=texture2D(reflection,clamp(coord,.002,.998)).rgb;
  float incidence=clamp(dot(n,v),0.,1.);
  float fresnel=pow(1.-incidence,4.);
  vec3 deep=mix(vec3(.001,.009,.023),vec3(.0016,.03,.054),smoothstep(.19,.94,a.r));
  deep=mix(deep,vec3(.006,.013,.034)*(.64+.65*a.r),dusk);
  vec3 col=deep*(.78-fresnel*.41)+reflectionRGB*vec3(.81,.917,.98)*(.19+.61*fresnel);
  vec3 back=vec3(.0);
  for(int i=0;i<4;i++){
    vec3 delta=lights[i]-vWorld;
    float radius=length(delta.xz);
    float window=1.-smoothstep(4.7,11.5,radius);
    float sheen=pow(max(0.,dot(n,normalize(v+normalize(delta)))),220.);
    float dimple=pow(max(0.,1.-abs(a.r-b.r)*10.),4.);
    vec3 light=i==3?vec3(.94,.33,.095):i==2?vec3(.028,.71,.68):i==1?vec3(.144,.26,.89):vec3(.013,.36,.85);
    back+=window*light*(sheen*.94+(.047+.033*dimple)*exp(-radius*.53));
    if(i < 3){
      // Shafts from the high openings meet the water to the left of the
      // plinths. Elongate the bright pool along the ripples towards the eye.
      vec2 pool=(delta.xz-vec2(.72,.12)-vec2(.53,.69)*ripple)*vec2(.86,.49);
      float spill=dot(pool,pool);
      float flash=smoothstep(.46,.78,.49*b.r+.38*c.r+.13*a.r+.54*ripple.y+.039*tilt.y);
      vec3 glass=mix(light,vec3(.066,.81,1.),.55);
      back+=glass*(.12+.31*flash+.11*dimple)*exp(-spill*.81);
    }
  }
  // The highlight on the water points to the same sun as the sky.
  vec3 sun=normalize(vec3(${sunsetX},.086,-1.));
  vec3 reflected=reflect(-v,n);
  float spread=length((reflected-sun).xy*vec2(1.2,.53));
  float glints=exp(-spread*spread*310.);
  float beam=exp(-abs(v.x+${sunsetX})*22.)*smoothstep(.01,.094,v.y)*(1.-smoothstep(.14,.38,v.y));
  col+=back*(.42+.89*b.r);
  col+=vec3(.109,.614,.89)*impact*(.36+1.14*c.r);
  col+=dusk*vec3(1.,.414,.103)*(.83*glints+.16*beam)*(.03+smoothstep(.49,.83,.46*b.r+.54*c.r+ripple.y*1.17));
  col*=mix(.24,1.,smoothstep(-.06,.29,edge));
  float crest=edge-.041+.102*(a.r-.5)+.054*(b.r-.5)+.019*tilt.y+.031*sin(clock*.96+keel.x*2.4);
  float foam=1.-smoothstep(.003,.026+fwidth(crest),abs(crest));
  float fleck=smoothstep(.46,.72,c.r+.91*ripple.y+(b.r-.5)*.42);
  col+=vec3(.76,.42,.18)*fleck*(.34*foam+.36*pow(max(0.,rings),3.));
  // The amber windows fall across the smaller waves on the port quarter.
  float glimmer=abs(keel.x+.91+.38*ripple.x+.16*edge);
  col+=vec3(.68,.245,.048)*exp(-glimmer*6.)*wakeFade*fleck*.73;
  col=mix(col,mix(vec3(.012,.031,.072),vec3(.39,.13,.107),dusk),smoothstep(19.,44.,d)*.57);
  gl_FragColor=vec4(col/(1.+col*.69),1.);
  #include <colorspace_fragment>
 }`,
    uniforms: {
      clock,
      grain: { value: grain },
      reflection: { value: reflection },
      size: { value: new T.Vector2() },
      falls: {value:[basin(0),basin(2)]},
      mooring: { value: new T.Vector2(mooring.x, mooring.z) },
      hullAxis: {
        value: new T.Vector2(Math.cos(mooring.yaw) / mooring.scale, -Math.sin(mooring.yaw) / mooring.scale),
      },
      lights: { value: [0, 1, 2, 3].map(spring) },
    },
  });
  const surface = new T.Mesh(new T.PlaneGeometry(106, 159), mat);
  surface.rotation.x = -Math.PI / 2;
  surface.position.z = -44;
  scene.add(surface);
  return surface;
}
export function radial() {
  const side = 128,
    buf = new Uint8Array(side * side * 4);
  for (let j = 0; j < side; j++)
    for (let i = 0; i < side; i++) {
      const d = Math.hypot((i - 63.5) / 63.5, (j - 63.5) / 63.5);
      const a = (j * side + i) * 4;
      buf[a] = buf[a + 1] = buf[a + 2] = 255;
      buf[a + 3] = Math.round(255 * Math.pow(Math.max(0, 1 - d), 2.7));
    }
  const map = new T.DataTexture(buf, side, side);
  map.needsUpdate = true;
  map.magFilter = T.LinearFilter;
  return map;
}
export function glow(
  scene: T.Object3D,
  map: T.Texture,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  opacity: number,
  add = true,
) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: add ? T.AdditiveBlending : T.NormalBlending,
    }),
  );
  s.position.set(x, y, z);
  s.scale.set(w, h, 1);
  scene.add(s);
  return s;
}

export function atmosphere(scene: T.Scene, grain: T.Texture, flare: T.Texture, clock: { value: number }) {
  const rng = dice(74045);
  const halos: { light: T.Sprite; power: number }[] = [];
  const sky = new T.Mesh(
    new T.SphereGeometry(115, 40, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: sheetVertex,
      fragmentShader: `varying vec3 vWorld;
   uniform sampler2D grain;
   void main(){
    vec3 ray=normalize(vWorld-cameraPosition);
    vec3 sun=normalize(vec3(${sunsetX},.086,-1.));
    float d=length(ray-sun);
    float y=max(0.,ray.y);
    vec3 c=mix(vec3(1.,.452,.173),vec3(.71,.217,.165),smoothstep(.034,.201,y));
    c=mix(c,vec3(.125,.095,.209),smoothstep(.124,.333,y));
    c=mix(c,vec3(.007,.019,.061),smoothstep(.315,.7,y));
    // Thin, uneven banks of cirrus pick up a peach rim near the horizon.
    vec2 at=vec2(ray.x,y);
    float w=texture2D(grain,at*vec2(.97,5.2)).r;
    vec2 wind=vec2(at.x*1.6,(at.y+.044*at.x+.055*w)*24.);
    float mist=texture2D(grain,wind).r;
    float wisps=texture2D(grain,wind*vec2(3.2,1.91)+w*.18).r;
    float streak=smoothstep(.45,.70,w*.26+mist*.55+wisps*.19);
    float fringe=pow(1.-abs(2.*streak-1.),3.);
    c=mix(c,c*vec3(.49,.49,.70),streak*.61);
    c+=vec3(.42,.118,.034)*fringe*(.60+.49*w);
    c+=vec3(.074,.041,.09)*streak;
    c=mix(c,vec3(1.,.524,.22),exp(-d*8.));
    c+=vec3(.082,.077,.028)*exp(-d*14.)+vec3(.12,.093,.047)*exp(-abs(d-.032)*48.);
    c=mix(c,vec3(1.,.94,.68),1.-smoothstep(.0305,.032,d));
    c=mix(c,vec3(.448,.166,.156),smoothstep(18.,54.,cameraPosition.z+50.));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
      uniforms: { grain: { value: grain } },
    }),
  );
  sky.position.z = -49;
  scene.add(sky);
  const plane = new T.PlaneGeometry(1, 1);
  const haze = `uniform float clock;uniform sampler2D grain;uniform vec3 hue;
 varying vec2 st;varying vec3 vWorld;
 void main(){
   float d=length(vWorld-cameraPosition);
   vec2 uv=vec2(st.x+.17*st.y,st.y);
   float edge=smoothstep(0.,.34,st.x)*smoothstep(0.,.34,1.-st.x);
   float cloud=texture2D(grain,vec2(uv.x*1.7,uv.y*.13)+clock*.002).r;
   float beam=texture2D(grain,vec2(uv.x*.43,uv.y*.026)+clock*.0027).r;
   float intensity=(.22+beam*beam)*(.14+cloud*cloud*1.16);
   intensity*=.69+.48*texture2D(grain,vec2(uv.x*4.,.07*uv.y)).r;
   float strength=edge*smoothstep(0.,.79,st.y)*smoothstep(0.,.14,1.-st.y);
   strength*=smoothstep(.2,3.8,d)*(1.-smoothstep(13.,21.,d));
   gl_FragColor=vec4(hue,intensity*strength*.76);
 }`;
  for (let i = 0; i < 4; i++) {
    const l = spring(i);
    const hue =
      i === 0
        ? new T.Vector3(0.42, 0.84, 1)
        : i === 1
          ? new T.Vector3(0.49, 0.63, 1)
          : i === 2
            ? new T.Vector3(0.33, 0.76, 0.82)
            : new T.Vector3(0.42, 0.21, 0.1);
    const mat = (f: string) =>
      new T.ShaderMaterial({
        vertexShader: sheetVertex,
        fragmentShader: f,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        uniforms: { clock, grain: { value: grain }, hue: { value: hue } },
      });
    const sheet = new T.Mesh(plane, mat(haze));
    sheet.position.copy(l);
    sheet.position.y = 3.1;
    sheet.rotation.z = -0.25;
    sheet.scale.set(i === 3 ? 2.5 : 5.5, 8.8, 1);
    scene.add(sheet);
    const halo = ['#3ebdfb', '#8b8bf9', '#35d6d6', '#ffc683'][i];
    halos.push({
      light: glow(scene, flare, halo, l.x, l.y - 0.95, l.z - 0.57, 11, 10, 0),
      power: i === 3 ? 0.041 : 0.31,
    });
    halos.push({
      light: glow(scene, flare, halo, l.x, 1.41, l.z - 1.0, 11, 6, 0),
      power: i === 3 ? 0.027 : 0.148,
    });
    if (i===0 || i===2) {
      const { x,z } = basin(i);
      waterfall(scene,i,grain,clock);
      halos.push({light:glow(scene,flare,'#91f3ff',x,.041,z+.088,1.96,.32,0),power:.32});
      halos.push({light:glow(scene,flare,'#78e1ff',x,.24,z,1.74,1.27,0),power:.23});
    }
  }
  // Fine suspended dust in 3D. Billboards shrink and fade with depth.
  const pts = [],
    size = [];
  for (let i = 0; i < 1500; i++) {
    const d = rng() * 60 - 6;
    pts.push(center(d) + (rng() - 0.5) * 10, 0.1 + rng() ** 1.34 * 6, -d);
    size.push(0.63 + Math.pow(rng(), 3) * 2.4);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  g.setAttribute('weight', new T.Float32BufferAttribute(size, 1));
  const motes = new T.Points(
    g,
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: { clock, ratio: { value: 1 } },
      vertexShader: `uniform float clock,ratio;attribute float weight;varying float alpha;varying vec3 hue;
  void main(){vec3 p=position;float phase=position.x*7.1+position.z*1.2;
   p.x+=.083*sin(clock*.38+phase);p.y+=.11*sin(clock*.5+position.z*23.);
   vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
   float dist=-mv.z;
   gl_PointSize=ratio*clamp(34.*weight/max(.1,dist),1.3,17.);
   alpha=(1.-smoothstep(5.,14.,dist))*smoothstep(.25,1.65,dist)*(.52+.42*sin(phase+clock*.9));
   hue=weight>1.55?vec3(1.,.74,.32):vec3(.51,.84,1.);
  }`,
      fragmentShader: `varying float alpha;varying vec3 hue;
  void main(){float r=length(gl_PointCoord-.5)*2.;
   gl_FragColor=vec4(hue,alpha*(.78*exp(-r*r*58.)+.23*pow(max(0.,1.-r),2.)));
  }`,
    }),
  );
  scene.add(motes);
  const fade = (z: number) => {
    for (const { light, power } of halos) {
      const dist = z - light.position.z;
      light.material.opacity = power * ease((dist - 0.44) / 4) * (1 - ease(clamp((dist - 11) / 12)));
    }
  };
  return { particles: motes, fade };
}
