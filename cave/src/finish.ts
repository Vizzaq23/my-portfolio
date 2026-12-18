import * as T from 'three';
import { sunsetX } from './path';

// Keep the grain fixed in model space as the user rotates the cabinet. Light
// strips stay in the room so a polished surface rolls through each highlight.
const variation = /* glsl */ `
vec2 faceUV = vec2(localPoint.x - .82*localPoint.z, localPoint.y + .43*localPoint.z);
vec4 powder = texture2D(surfaceGrain,faceUV*.66);
vec4 tooth = texture2D(surfaceGrain,faceUV*vec2(1.28,3.16));
float pin = mix(tooth.r,powder.a,.23)-.5;
float panelGrain = .63*(powder.r-.5)+.7*pin;
roughnessFactor = clamp(roughnessFactor+panelGrain*.195,.12,1.);
diffuseColor.rgb *= 1.+.148*panelGrain;
if (brushed) {
  vec2 brushedUv=vec2(localPoint.x+.4*localPoint.z,localPoint.y);
  float grind=texture2D(surfaceGrain,brushedUv*vec2(.19,5.7)).r-.5;
  roughnessFactor=clamp(roughnessFactor+.48*grind,.19,.51);
  diffuseColor.rgb*=1.+.49*grind;
}
`;

const highlights = /* glsl */ `
  // A pair of tall reflections, one broad key and a dark gap on the
  // horizon give the bevels a shape even at small display sizes.
  vec3 Nw = normalize(normal * mat3(viewMatrix));
  vec3 Vw = normalize(cameraPosition-surfaceAt);
  float facing=clamp(dot(Nw,Vw),0.,1.);
  vec3 R=reflect(-Vw,Nw);
  float r2=roughnessFactor*roughnessFactor;
  float coat=pow(1.-facing,4.);
  float x=R.x+.082*(surfaceAt.y-1.5);
  float left=1.-smoothstep(.025,.103+.44*r2,abs(x+.637));
  float right=1.-smoothstep(.04,.092+.51*r2,abs(x-.53));
  float panel=smoothstep(-.81,.19,R.y)*(1.-smoothstep(.72,.98,R.y));
  vec3 cold=vec3(.148,.571,.998);
  vec3 warm=vec3(.988,.521,.237);
  vec3 sky=mix(cold,warm*.85,smoothstep(39.,47.,-surfaceAt.z));
  vec3 strips=(left*sky*(1.24-.91*R.z)+right*vec3(.81,.91,1.)*(.55+.34*R.z))*panel;
  strips+=vec3(.55,.74,1.)*smoothstep(.59,.89,R.y);
  strips+=vec3(1.,.54,.24)*pow(max(0.,dot(R,normalize(vec3(-.6,-.29,.44)))),29.);
  strips+=vec3(.19,.41,.82)*pow(max(0.,dot(R,normalize(vec3(.34,.047,-.96)))),17.);
  vec3 tint=mix(vec3(.044),diffuseColor.rgb,metalnessFactor);
  outgoingLight += strips*(tint+coat*.21)*pow(1.-r2,2.)*(1.14+.57*pin);
  outgoingLight += sky*(coat*.046+.096*max(.0,-Nw.z)*metalnessFactor);
  outgoingLight *= .91+.09*smoothstep(.34,1.3,surfaceAt.y);
  if (brushed) {
    // Let the legs fade under the skirt and pick up a soft reflection
    // from the pool. Deck hardware sits clear of the skirt.
    float slit=pow(max(0.,dot(R,normalize(vec3(-.49,-.05,-.87)))),43.);
    outgoingLight+=vec3(.14,.24,.33)*slit;
    if (surfaceAt.y<1.45) {
      float along=smoothstep(.49,1.23,surfaceAt.y);
      outgoingLight*=.47+.39*sin(3.14159*along);
    }
  }
  #ifdef WORKTOP
    vec3 desk=localPoint*5.;
    if(desk.y<1.122 && desk.y>1.098) {
      vec2 matUV=(desk.xz+vec2(2.1,.72))/vec2(3.73,1.69);
      float shadow=texture2D(worktop,matUV).r;
      outgoingLight*=1.-.93*shadow;
      // Coloured reflections on the pale desk and the fabric edge.
        outgoingLight+=vec3(.026,.093,.212)*max(0.,1.-length((desk.xz-vec2(-1.01,-.04))*vec2(1.61,2.07)));
      outgoingLight+=vec3(.15,.002,.049)*max(0.,1.-length(max(abs(desk.xz-vec2(.025,.396))-vec2(.39,.15),0.))*13.);
    }
    if(desk.y<1.006)outgoingLight*=.49+.21*smoothstep(.0,1.01,desk.y);
    if(desk.y>1.179 && desk.y<1.244 && abs(desk.x-.025)<.422 && abs(desk.z-.396)<.16){
      outgoingLight+=vec3(.55,.008,.179)*pow(max(0.,1.-abs(desk.y-1.209)*33.),2.);
    }
    if(desk.z<-.69 && desk.y>2.045 && desk.y<3.483 && desk.x>-.56) {
      float distanceToLight=abs(desk.y-3.41);
      outgoingLight+=vec3(1.,.65,.28)*(.097*exp(-distanceToLight*14.)+.006);
    }
  #endif
  if (tower && localPoint.y<1.225 && localPoint.y>.99)
    outgoingLight*=mix(1.,.31,smoothstep(.99,1.172,localPoint.y));
  if(sailcloth) {
    // Warm, transmitted light in the thin parts, cooler shade at the foot.
    vec3 sun=normalize(vec3(${sunsetX},.086,-1.));
    float backlit=pow(abs(dot(Nw,sun)),3.);
    float lightUp=smoothstep(.71,2.69,localPoint.y);
    float shadow=.8+.2*smoothstep(.01,.14,abs(localPoint.x+.064));
    vec2 cloth=localPoint.xy*vec2(2.56,1.46);
    float crossgrain=texture2D(surfaceGrain,cloth).a-.5;
    float fold=texture2D(surfaceGrain,cloth*vec2(1.3,.097)).r-.5;
    outgoingLight*=shadow*(.82+.26*fold+.27*crossgrain);
    outgoingLight+=diffuseColor.rgb*vec3(.92,.58,.24)*(.12+.56*backlit)*(.29+lightUp)*shadow;
    outgoingLight+=vec3(.032,.053,.092)*(1.-lightUp)*(.95-.61*backlit);
  }
  // Smooth shoulder. Keep the hue of the reflected light on warm resin.
  float peak=max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b));
  float hot=max(0.,peak-.56);
  outgoingLight *= (.56+hot/(1.+2.28*hot))/max(.56,peak);
`;

// Blender Cycles occlusion is in linear light, sampled in the part's local
// space. The two soft moving shadows follow their actual endpoints on the ice.
const playfield = /* glsl */ `
  vec2 p=localPoint.xz;
  vec2 uvIce=vec2(.5+p.x/1.375, .5-(p.y+.01875)/2.0625);
  float contact=texture2D(aoMap,uvIce).r;
  outgoingLight*=.19+.81*contact;
  for(int i=0; i<2; ++i) {
    vec2 pivot=i==0?vec2(-.35,.738):vec2(.226,.738);
    vec2 segment=(i==0?batTips.xy:batTips.zw)-pivot;
    vec2 delta=p-pivot-vec2(.009,.017);
    float u=clamp(dot(delta,segment)/dot(segment,segment),0.,1.);
    float d=length(delta-segment*u);
    float radius=mix(.054,.033,u);
    outgoingLight*=.38+.62*smoothstep(radius-.026,radius+.038,d);
  }
`;

export function dressSurfaces(scene: T.Scene, grain: T.Texture) {
  const materials = new Set<T.MeshStandardMaterial>();
  scene.traverse((object) => {
    if (object instanceof T.Mesh && object.material instanceof T.MeshStandardMaterial)
      materials.add(object.material);
  });
  for (const material of materials) {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.surfaceGrain = { value: grain };
      const ice=!!material.userData.tips;
      if(ice) shader.uniforms.batTips={value:material.userData.tips};
      shader.uniforms.sailcloth = { value: material.userData.canvas === true };
      if (material.userData.worktop) shader.uniforms.worktop = { value: material.userData.worktop };
      shader.uniforms.tower = { value: material.userData.tower === true };
      shader.uniforms.brushed = { value: material.userData.brushed === true };
      const points = 'varying vec3 localPoint, surfaceAt;\n';
      shader.vertexShader =
        points +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        localPoint = position;
        surfaceAt = (modelMatrix*vec4(position,1.)).xyz;`,
        );
      shader.fragmentShader =
        points +
        (ice ? 'uniform vec4 batTips;\n' : '') +
        (material.userData.worktop ? '#define WORKTOP\nuniform sampler2D worktop;\n' : '') +
        'uniform sampler2D surfaceGrain; uniform bool sailcloth, tower, brushed;\n' +
        shader.fragmentShader
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + variation)
          .replace('#include <aomap_fragment>',ice ? '' : '#include <aomap_fragment>')
          .replace('#include <opaque_fragment>', highlights + (ice ? playfield : '') + '\n#include <opaque_fragment>');
    };
    material.customProgramCacheKey = () => material.userData.tips ? 'ice-contact-v1' :
      material.userData.worktop ? 'workbench-v1' : 'workshop-finish-v1';
  }
}
