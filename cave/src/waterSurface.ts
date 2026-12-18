import * as T from 'three';
import { limit } from './wake';

// Radius of the liquid meniscus at each point, from the browser's own font
// outline. Two chamfer passes run once per typesetting change, never per frame.
export function relief(alpha: Uint8ClampedArray, w: number, h: number, radius: number) {
  const distance = new Float32Array(w * h);
  const diagonal = Math.SQRT2;
  for (let i = 0; i < distance.length; i++) {
    const a = alpha[4 * i + 3];
    distance[i] = a === 255 ? radius + 2 : a / 255;
  }
  for (let y = 1; y < h; y++) {
    for (let i = y*w + 1; i < (y+1)*w - 1; i++) {
      if (!distance[i]) continue;
      distance[i] = Math.min(distance[i], distance[i-1]+1, distance[i-w]+1,
        distance[i-w-1]+diagonal, distance[i-w+1]+diagonal);
    }
  }
  for (let y = h-2; y >= 0; y--) {
    for (let i = (y+1)*w-2; i > y*w; i--) {
      if (!distance[i]) continue;
      distance[i] = Math.min(distance[i], distance[i+1]+1, distance[i+w]+1,
        distance[i+w-1]+diagonal, distance[i+w+1]+diagonal);
    }
  }
  // A circular cross-section gives the submerged rim a softer roll-off
  // than a flat bevel. Encode the gradient once for the reflection lookup.
  const map = new Uint8Array(w * h * 4);
  for (let i=0; i<distance.length; i++) {
    const d = Math.max(0,1 - distance[i]/radius);
    distance[i] = Math.sqrt(1 - d*d);
  }
  const stride = Math.max(1,Math.round(radius*.23));
  const at = (x:number,y:number) => x < 0 || y < 0 || x >= w || y >= h ? 0 : distance[x+y*w];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = x + y*w, a = i*4;
    const nx = at(x-stride,y)-at(x+stride,y), ny = at(x,y-stride)-at(x,y+stride);
    const k = 126 / Math.hypot(nx,ny,.34);
    map[a] = Math.round(128+nx*k);
    map[a+1] = Math.round(128+ny*k);
    map[a+2] = Math.round(distance[i]*255);
    map[a+3] = alpha[a+3];
  }
  const texture = new T.DataTexture(map,w,h);
  // Integrate the supersampled silhouette, including the fractional coverage
  // at the edge. The separate impact texture stays sharp for the falling jets.
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export const surface = /* glsl */ `
  uniform sampler2D bevel, environment;
  uniform float radius, sunset;
  uniform vec4 track[${limit}];
  uniform vec2 pressure[${limit}];
  uniform int count;
  uniform vec2 screen;
  // Closest point on each segment, including the ends. Drag some of the
  // stroke downstream, push two ridges to the sides, then let them rebound.
  vec4 disturbance(vec2 at) {
    vec4 result = vec4(0.);
    float best = 0.;
    for (int i=0; i<${limit}; i++) {
      if (i >= count) break;
      vec2 line = track[i].zw, d = at-track[i].xy;
      float l2 = max(1.,dot(line,line));
      d -= line*clamp(dot(d,line)/l2,-1.,0.);
      float t = pressure[i].x;
      float r = length(d)/radius;
      float force = pressure[i].y*exp(-3.55*t)*(1.-smoothstep(.66,1.,t));
      float weight = force*(1.-smoothstep(.35,2.25,r));
      if (weight <= best) continue;
      best = weight;
      vec2 dir = line*inversesqrt(l2);
      vec2 outward = d/max(1.,length(d));
      float roll = cos(9.5*t - min(r,1.5)*.87);
      float bow = .51*exp(-1.55*r*r)*cos(t*10.);
      float rim = sin(6.4*r-17.*t)*.16;
      vec2 delta = dir*bow + outward*(.74*roll + rim);
      float dent = (1.-smoothstep(.08,.55,r))*(1.-smoothstep(.045,.23,t));
      result = vec4(delta*weight*radius, dent*weight, weight);
    }
    return result;
  }
  // The cave's reflection render supplies the sky and rock highlights. Bend
  // their sample directions at the rounded rim and where the wake catches it.
  vec3 liquid(vec2 q, vec4 shape, vec4 hit, float shimmer, float film) {
    vec2 slope = (shape.rg*255.-128.)/126.;
    float n1 = sin(q.x*box.x*.054+q.y*3.9+age*1.05);
    float n2 = sin(q.y*9.8-2.3*age+sin(q.x*box.x*.086+age*.35));
    vec2 swell = vec2(n1+.65*shimmer,n2+shimmer)*(.083+.28*hit.w);
    slope += swell - hit.xy/radius*.56;
    vec3 N = normalize(vec3(slope,sqrt(max(.025,1.-dot(slope,slope)))));
    vec2 uv = gl_FragCoord.xy/screen;
    vec3 ray = refract(vec3(0.,0.,-1.), N, .7519);
    vec3 scene = texture2D(environment, clamp(vec2(uv.x,1.-uv.y)+ray.xy*.38,.002,.998)).rgb;
    // Two sources in the cave. A wide skylight curls over the front and
    // a narrow, broken reflection from the pool catches the lower lip.
    float spec = pow(max(dot(N,normalize(vec3(-.26,-.73,.75))),0.),18.);
    float rim = pow(1.-N.z,2.);
    float curve = q.y + n1*.056 + shimmer*.023 + .105*N.y;
    float waterline = .53 + .052*sin(1.55*n1+age*.73);
    float pool = smoothstep(waterline-.05,waterline+.07,curve);
    float line = 1.-smoothstep(.005,.049,abs(curve-waterline-.055*n2));
    float caustic = pow(.5+.5*cos(17.*curve-3.*n2+age*.55),7.);
    vec3 deep = mix(tint*vec3(.12,.33,.48),vec3(.46,.154,.026),sunset);
    vec3 fresh = mix(vec3(.91,1.,1.),vec3(1.,.95,.79),sunset);
    float edge = smoothstep(.14,.97,shape.b);
    vec3 sky = mix(tint, fresh, .50-.32*pool+.11*n2);
    vec3 body = mix(deep,sky,.28+.69*edge-.14*pool);
    body += min(scene*.84,vec3(.16)) + tint*(.072*shimmer+.07*film);
    body *= 1.-.47*smoothstep(.09,.90,N.y);
    body += fresh*(.29*line + .78*spec + .58*rim + .31*max(0.,-N.y));
    body += tint*caustic*(.08+.26*pool) + fresh*hit.w*(.15+.43*line);
    return body;
  }
`;
