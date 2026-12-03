// Periodic height tile with a seeded wave spectrum. The three scales drift at
// different velocities. The renderer uses their derivatives for actual lighting.
export function windTexture(size: number) {
  const pixels = new Uint8Array(size * size * 4);
  let seed = 1937;
  function random() { seed = (Math.imul(seed,1664525)+1013904223) >>> 0; return seed/4294967296; }
  const waves = Array.from({length:22}, (_, i) => {
    const ky = 2 + Math.floor(random()*9), kx = Math.round((random()-.5)*12);
    return {kx,ky,phase:random()*Math.PI*2,amp:1/(3+i*.3)};
  });
  for (let y=0;y<size;y++) for (let x=0;x<size;x++) {
    let height=0, dx=0, dy=0;
    for (const w of waves) {
      const phase = (x*w.kx+y*w.ky)*2*Math.PI/size+w.phase;
      const slope = Math.cos(phase)*w.amp;
      height+=Math.sin(phase)*w.amp; dx+=w.kx*slope; dy+=w.ky*slope;
    }
    const i=4*(y*size+x);
    pixels[i]=Math.round(128+110*Math.tanh(dx*.42));
    pixels[i+1]=Math.round(128+110*Math.tanh(dy*.21));
    pixels[i+2]=Math.round(128+110*Math.tanh(height));
    pixels[i+3]=255;
  }
  return pixels;
}

export const oceanFragment = `precision highp float;
varying vec2 screenUV;
uniform vec4 chartFrame;
uniform vec4 domain;
uniform vec2 texel;
uniform sampler2D coast;
uniform sampler2D wind;
uniform sampler2D field;
uniform sampler2D silhouette;
uniform sampler2D shoreReflection;
uniform float time;
uniform vec4 king; // chart x, y, heading in radians, visibility underwater

// Yahyavision Deep Ocean (09/20), in the sheet's light-to-dark stop order.
const vec3 ice=vec3(224.,247.,255.)/255.;
const vec3 sky=vec3(127.,212.,245.)/255.;
const vec3 shelf=vec3(42.,143.,216.)/255.;
const vec3 blue=vec3(20.,70.,160.)/255.;
const vec3 deep=vec3(10.,26.,74.)/255.;
vec3 waterColor(float t) {
  return mix(mix(mix(mix(ice,sky,clamp(t*4.,0.,1.)),shelf,clamp(t*4.-1.,0.,1.)),blue,clamp(t*4.-2.,0.,1.)),deep,clamp(t*4.-3.,0.,1.));
}

void main(){
  vec2 p=chartFrame.xy+screenUV*chartFrame.zw;
  vec2 uv=p/vec2(840.,560.);
  vec2 st=(p-domain.xy)*domain.zw;
  vec4 f=texture2D(field,st), terrain=texture2D(coast,st);
  vec2 ex=vec2(texel.x,0.),ey=vec2(0.,texel.y);
  vec2 impact=.71*vec2(texture2D(field,st+ex).r-texture2D(field,st-ex).r,
                       texture2D(field,st+ey).r-texture2D(field,st-ey).r);
  float wet=smoothstep(.1,.9,terrain.a);
  float shore=terrain.b*17.; // distance to shore in grid cells
  vec3 swell=texture2D(wind,p/vec2(380.,245.)+time*vec2(.008,-.012)).rgb*2.-1.;
  vec2 ref=p+swell.rg*3.4;
  vec3 chop=texture2D(wind,ref/vec2(138.,77.)+time*vec2(-.009,-.026)).rgb*2.-1.;
  vec3 cap=texture2D(wind,(ref+chop.rg*1.7)/vec2(64.,43.)+time*vec2(.018,-.032)).rgb*2.-1.;
  vec2 grad=swell.rg*.19+chop.rg*.12+cap.rg*.062+impact*.85;
  vec3 n=normalize(vec3(-grad,1.));
  float shallow=(1.-smoothstep(.2,10.,shore))*wet;
  vec2 bottom=p+grad*(2.4+6.*shallow);
  vec3 sand=texture2D(wind,bottom/vec2(194.,159.)).rgb;
  float basin=.82+.065*sin(p.y*.009+p.x*.006)+.025*swell.b;
  vec3 col=waterColor(basin-.37*shallow-.019*chop.b);
  // A moving caustic net becomes visible where the bottom catches light.
  vec2 cell=bottom*.077+sand.rg*3.+swell.rg*.19;
  float fold=sin(cell.x+sin(cell.y*.83+time*.31))+.82*cos(cell.y-.57*sin(cell.x+time*.24));
  float caustic=1.-smoothstep(.02,.25,abs(fold));
  col+=shallow*shallow*(sand.b*.048+caustic*.20)*sky;

  if(king.w>.001){
    vec2 delta=bottom-king.xy;
    float c=cos(king.z),s=sin(king.z);
    vec2 body=vec2(c*delta.x+s*delta.y,-s*delta.x+c*delta.y)/vec2(109.,40.);
    // The tail sweeps sideways while the heavier head holds its bearing.
    body.y+=.10*clamp(.5-body.x,0.,1.)*sin(body.x*9.-time*2.9);
    if(max(abs(body.x),abs(body.y))<.5){
      float shadow=texture2D(silhouette,body+.5).a;
      col=mix(col,deep*.52,shadow*king.w*.84*wet);
    }
  }

  vec3 view=normalize(vec3(0.,.58,1.));
  vec3 light=normalize(vec3(.27,-.87,1.));
  float diffuse=dot(n,light);
  col*=.79+.28*diffuse;
  vec3 reflected=reflect(-view,n);
  float fresnel=.025+.975*pow(1.-clamp(dot(n,view),0.,1.),5.);
  float skyReflection=fresnel+.12*smoothstep(.12,.9,-reflected.y);
  vec4 cliffs=texture2D(shoreReflection,(p+grad*12.)/vec2(840.,560.));
  vec3 environment=mix(waterColor(.48-.13*reflected.z),cliffs.rgb,cliffs.a);
  col=mix(col,environment,min(.82,skyReflection+cliffs.a*.49));
  float facet=max(dot(n,normalize(light+view)),0.);
  float sunPath=.25+.75*exp(-pow((uv.x+.26*uv.y-.74)*2.0,2.));
  float glint=pow(facet,310.)*smoothstep(-.58,.67,cap.b+.64*chop.b);
  col+=ice*(.027*pow(facet,25.)+sunPath*(.065*pow(facet,85.)+.56*glint));
  float spray=f.b;
  // A broken advancing lip hugs the shelves. Wind and displacement break
  // its edge into patches before it recedes into the surrounding water.
  float wash=shore-1.35-.72*sin(time*1.16+swell.b*1.4)-.52*chop.b;
  float lip=(1.-smoothstep(.12,.94,abs(wash)))*smoothstep(-.32,.46,cap.b+chop.b*.75);
  float foam=max(lip*.58,smoothstep(.04,.66,spray)*(.45+.36*smoothstep(-.4,.60,cap.b+chop.b)));
  col=mix(col,ice,foam*wet);
  gl_FragColor=vec4(col,1.);
}`;
