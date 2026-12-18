import * as T from 'three';
import { captureStone, visibility } from './light';
import { keepsakes } from './keepsakes';
import { center, clamp, exhibit, spacing, nextTask, mooring, workstation } from './path';
export function dice(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const tau = Math.PI * 2;
const frac = (x: number) => x - Math.floor(x);
const hash = (x: number, y: number, z: number) =>
  frac(Math.sin(x * 71.97 + y * 48.02 + z * 117.41) * 11641.298);
const blend = (x: number, y: number, f: number) => x + (y - x) * f;
export function noise(x: number, y: number, z: number) {
  const i = Math.floor(x),
    j = Math.floor(y),
    k = Math.floor(z);
  const s = (x: number) => x * x * (3 - 2 * x),
    a = s(x - i),
    b = s(y - j),
    c = s(z - k);
  const row = (y: number, z: number) => blend(hash(i, y, z), hash(i + 1, y, z), a);
  return blend(blend(row(j, k), row(j + 1, k), b), blend(row(j, k + 1), row(j + 1, k + 1), b), c);
}
export function grainMap() {
  const n = 512,
    rng = dice(2718),
    sum = new Float32Array(n * n),
    out = new Uint8Array(n * n * 4);
  for (let grid = 4; grid <= 512; grid *= 2) {
    const samples = Float32Array.from({ length: grid * grid }, rng);
    const stride = grid / n,
      weight = 0.4 / Math.pow(grid / 4, 0.42);
    for (let y = 0, i = 0; y < n; y++) {
      const yy = y * stride,
        b = yy | 0,
        low = b * grid,
        high = ((b + 1) % grid) * grid;
      for (let x = 0; x < n; x++, i++) {
        const xx = x * stride,
          a = xx | 0,
          a1 = (a + 1) % grid,
          tx = xx - a;
        const g =
          blend(
            blend(samples[low + a], samples[low + a1], tx),
            blend(samples[high + a], samples[high + a1], tx),
            yy - b,
          ) - 0.5;
        sum[i] += g * weight;
        if (grid === 512) out[4 * i + 3] = 128 + g * 245;
      }
    }
  }
  const read = (x: number, y: number) => sum[((y + n) % n) * n + ((x + n) % n)];
  for (let y = 0, i = 0; y < n; y++)
    for (let x = 0; x < n; x++, i++) {
      out[4 * i] = clamp(0.5 + sum[i]) * 255;
      out[4 * i + 1] = clamp(0.5 + (read(x - 1, y) - read(x + 1, y)) * 3.5) * 255;
      out[4 * i + 2] = clamp(0.5 + (read(x, y - 1) - read(x, y + 1)) * 3.5) * 255;
    }
  const tex = new T.DataTexture(out, n, n, T.RGBAFormat);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

// One batched mesh per chamber. Each column has broken, offset strata and irregular facets.
class Basalt {
  pos: number[] = [];
  shade: number[] = [];
  index: number[] = [];
  distant: number[] = [];
  vertex(x: number, y: number, z: number, value: number) {
    this.pos.push(x, y, z);
    this.shade.push(value);
  }
  join(a: number, b: number, c: number, d: number, triangles = this.index) {
    triangles.push(a, b, d, b, c, d);
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('tint', new T.Float32BufferAttribute(this.shade, 1));
    g.setIndex(this.index);
    g.computeVertexNormals();
    // Share vertex data and near normals. The far range contains just the
    // principal contours of the walls and large rocks behind the blue haze.
    g.setIndex(this.index.concat(this.distant));
    g.setDrawRange(0,this.index.length);
    return g;
  }
  rock(
    rng: () => number,
    x: number,
    y: number,
    z: number,
    rx: number,
    h: number,
    rz: number,
    tilt: number,
    top = 0.68,
    rough = 0.15,
    bright = 1,
    edges = 7,
    ledgeRadius = 0,
  ) {
    const start = this.pos.length / 3,
      sign = Math.sign(h);
    const a0 = rng() * tau,
      phase = rng() * 2,
      tiltZ = (rng() - 0.5) * 0.29,
      taper = rng() * 0.2;
    const offsets = Array.from({ length: edges }, () => [rng() - 0.5, rng() - 0.5, rng() - 0.5]);
    const rows = [
      [0, 0.91],
      [0.1, 1.03],
      [0.68, top + 0.19 + taper],
      [0.92, top + 0.07],
      [1, top * 0.91],
      [1.012, 0.02],
    ];
    if (ledgeRadius || Math.max(rx, rz, Math.abs(h) * .3) > .42) {
      for (let i = 0; i < edges; i++) {
        const a = start + i, b = start + (i + 1) % edges;
        for(const [low, high] of [[0, 2], [2, 4], [4, 5]]) {
          this.join(a+low*edges, a+high*edges, b+high*edges, b+low*edges, this.distant);
        }
      }
    }
    const shade = bright * (0.63 + rng() * 0.68);
    for (let j = 0; j < rows.length; j++) {
      const [level, size] = rows[j];
      for (let k = 0; k < edges; k++) {
        const [u, v, w] = offsets[k],
          a = a0 + (tau * (k + 0.42 * u)) / edges;
        const d = size * (1 + v * 0.42 + (rng() - 0.5) * rough);
        const b =
          j === 5 ? level : level + (w * 0.16 + rough * (rng() - 0.5) * 0.32) * (level > 0.85 ? 0.56 : 1);
        const x1 = x + rx * (Math.cos(a) * d + tilt * b),
          z1 = z + rz * (Math.sin(a) * d + tiltZ * b);
        const color = shade * (0.81 + b * 0.18 + Math.cos(phase + j) * 0.06);
        if (ledgeRadius && j >= 4) {
          // Keep the mineral texture and broken rim, but meet the feet on a level face.
          const r = j === 4 ? ledgeRadius * (1 + v * 0.09) : 0;
          this.vertex(x + Math.cos(a) * r, y + h, z + Math.sin(a) * r, color);
        } else {
          this.vertex(x1, y + h * b, z1, color);
        }
        if (j) {
          const lower = start + (j - 1) * edges,
            a = lower + k,
            b = lower + ((k + 1) % edges);
          if (sign > 0) this.join(a, a + edges, b + edges, b);
          else this.join(a, b, b + edges, a + edges);
        }
      }
    }
  }
}
function caveWall(batch: Basalt, startD: number, endD: number) {
  const n = 110,
    segments = Math.round((endD - startD) * 5);
  const base = batch.pos.length / 3;
  for (let j = 0; j <= segments; j++) {
    for (let i = 0; i <= n; i++) {
      const a = ((i / n) * 1.15 - 0.075) * Math.PI;
      const d = startD + ((endD - startD) * j) / segments;
      const room = (1 + Math.cos(((d + 1) * tau) / 16)) * 0.5;
      const width = 3.64 + room * 3.4 + Math.sin(d * 0.46) * 0.54;
      const height = 4.52 + room * 3.3;
      const nx = Math.cos(a),
        ny = Math.sin(a);
      const te = noise(nx * 1.6, ny * 1.8, d * 0.17);
      const rough =
        (te - 0.5) * 1.65 +
        (noise(nx * 3, ny * 4, d * 0.43) - 0.5) * 0.86 +
        (noise(nx * 12, ny * 14, d * 1.4) - 0.5) * 0.44 +
        (hash(i, j, 1) - 0.5) * 0.18;
      const r = 1 + rough * 0.25;
      const x = center(d) + nx * width * r;
      const y = ny * height * r + 0.2 + Math.cos(d * 0.87) * 0.36;
      batch.vertex(x, y, -d, 0.4 + te * 0.56);
      if (i && j) {
        const k = base + j * (n + 1) + i;
        batch.join(k - n - 2, k - 1, k, k - n - 1);
        if ((i%3===0 || i===n) && (j%3===0 || j===segments)) {
          const di = i%3 || 3, dj = (n+1)*(j%3 || 3);
          batch.join(k-dj-di,k-di,k,k-dj,batch.distant);
        }
      }
    }
  }
}
const strataVertex = `
attribute float tint;
varying vec3 P,N;
varying float tone;
uniform mat4 wallSpace[4];
varying vec4 mounted;
void main(){
 P=position; N=normal; tone=tint;
 int chamber = int(clamp(floor((9.-P.z)/${spacing.toFixed(1)}),0.,3.));
 mounted = vec4((wallSpace[chamber]*vec4(P,1.)).xyz, float(chamber));
 gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
}`;
const strataFragment = /* glsl */ `
varying vec3 P,N;
varying float tone;
uniform sampler2D grain, mineral, wallShadow;
varying vec4 mounted;
uniform float clock;
uniform vec3 lights[4], sites[4];
uniform vec3 lanterns[3];
uniform vec2 cabinetPose;
${visibility}

// Each projection carries two signed slopes and one mineral/crevice channel.
// Use the macro normal to choose projections, so no face stretches into lines.
vec4 stone(vec3 p, vec3 n) {
  vec3 w = n*n; w *= w;
  w /= dot(w,vec3(1.));
  vec3 a=texture2D(mineral,p.zy+vec2(.32,.09)).rgb;
  vec3 b=texture2D(mineral,p.xz+vec2(.18,.72)).rgb;
  vec3 c=texture2D(mineral,p.xy).rgb;
  vec3 slope=w.x*vec3(0.,a.b-.5,a.r-.5)
            +w.y*vec3(b.r-.5,0.,b.b-.5)
            +w.z*vec3(c.r-.5,c.b-.5,0.);
  return vec4(slope,dot(w,vec3(a.g,b.g,c.g)));
}
void main() {
  vec3 e = cameraPosition-P;
  float dist = max(.0001,length(e));
  vec3 V = e/dist;
  vec3 F = normalize(cross(dFdx(P),dFdy(P)));
  vec3 smoothN = normalize(N)*sign(dot(N,F));
  vec3 baseN = normalize(mix(F,smoothN,.47));
  // Fold the strata across the chamber, with a second scale on loose stones.
  vec2 axis = vec2(P.x+.53*P.z,P.y+.15*P.x-.1*P.z);
  vec4 mass = texture2D(grain,axis*.127);
  vec4 chip = texture2D(grain,axis*vec2(.63,1.37));
  vec3 q = P*vec3(.267,.305,.267);
  q.y += q.x*.165 - q.z*.119 + .104*(mass.r-.5);
  q.xz += vec2(-.044,.083)*(mass.r-.5);
  vec4 slab = stone(q,baseN);
  vec4 broken = stone(q*2.64+vec3(.04,.57,.24),baseN);
  float mixGrain = .15+.41*smoothstep(.26,.71,mass.r);
  vec4 m = mix(slab,broken,mixGrain);
  vec3 dn = m.xyz*1.83+vec3(chip.gb-.5,chip.g-.5)*.082;
  vec3 n = normalize(baseN+dn-baseN*dot(baseN,dn));
  float waveline=.024*sin(5.1*axis.x+clock*1.26)+.052*(chip.r-.5);
  float wet=1.-smoothstep(.04,.94+mass.r*.73,P.y-waveline);
  float seep=texture2D(grain,axis*vec2(.48,.033)+.038*mass.r).r;
  wet=max(wet,.63*smoothstep(.57,.78,seep)*smoothstep(.12,.66,1.-abs(n.y)));
  float vein=smoothstep(.664,.81,slab.w+.081*(seep-.5))*(1.-smoothstep(.81,.887,slab.w));
  float glancing=pow(1.-clamp(dot(n,V),0.,1.),3.);
  float pale=smoothstep(.63,.87,slab.w)*smoothstep(.35,.57,mass.r);
  float crevice=smoothstep(.12,.625,m.w);
  float relief=clamp(.065+.50*crevice+.71*m.w,.1,1.24);
  relief*=mix(.71,1.26,mass.r)*(.76+.45*chip.r);
  vec3 stoneTint=mix(vec3(.70,.84,1.),vec3(.93,.90,.84),smoothstep(.3,.72,mass.r));
  stoneTint=mix(stoneTint,vec3(1.29,1.07,.81),pale*.68);
  stoneTint+=vein*mix(vec3(.11,.19,.184),vec3(.285,.23,.085),mass.r);
  float horizon=smoothstep(37.,53.,-P.z);
  vec3 ambient=vec3(.0022,.0047,.012)+vec3(.005,.014,.029)*max(0.,n.y);
  vec3 diffuse=ambient;
  vec3 spec=vec3(0.);
  float ao=1.;
  for(int i=0;i<4;i++){
    vec3 L=lights[i]-P;
    float r2=dot(L,L);
    float lit=0.;
    if(r2<214.){
      if(i==0)lit=opening(caveDepth[0],L,baseN);
      if(i==1)lit=opening(caveDepth[1],L,baseN);
      if(i==2)lit=opening(caveDepth[2],L,baseN);
      if(i==3)lit=opening(caveDepth[3],L,baseN);
    }
    L*=inversesqrt(max(.0001,r2));
    vec3 key=i==0?vec3(.077,.48,1.):i==1?vec3(.225,.37,1.):i==2?vec3(.045,.69,.74):vec3(1.,.385,.134);
    float k=(1.9/(1.+r2*.39))*(.112+.888*lit)*(1.-smoothstep(122.,214.,r2));
    float nl=max(0.,dot(n,L));
    float back=max(0.,dot(-V,L));
    float edge=glancing*back*back;
    diffuse+=key*k*(.032+.85*nl+.35*edge);
    float shine=max(0.,dot(normalize(V+L),n));
    spec+=mix(key,vec3(1.),.26)*k*(pow(shine,19.)*.165+pow(shine,84.)*(.53+wet*1.52));
    spec+=key*k*.28*edge;
    if(i==3 || abs(sites[i].z-P.z)>10.)continue;
    vec3 s=sites[i]-P;
    // Occlude under the cabinet, the table feet and the workstation.
    float angle=i==0?cabinetPose.x:(i==1?.065:cabinetPose.y);
    float cs=cos(angle);
    float sn=sin(angle);
    vec2 local=mat2(cs,sn,-sn,cs)*s.xz;
    vec2 base=abs(local);
    vec2 corner=base-(i==0?vec2(.911,.689):i==1?vec2(.807,1.304):vec2(.94,.81));
    float footprint=length(max(corner,vec2(0.)));
    if(i==1){
      footprint=length(corner)-.066;
      ao*=mix(.28,1.,smoothstep(.24,1.33,length(s.xz)));
    }
    if(i==2){
      // Narrow feet touch the ledge. The shadow between them is softer.
      footprint=length(base-vec2(1.166,.466))-.044;
      ao*=.49+.51*smoothstep(.27,.95,length(max(base-vec2(1.09,.4),vec2(0.))));
      // Contact from the inset frame on the cut face of the outcrop.
      vec2 caseXY=abs(vec2(-local.x,-s.y)-vec2(.37,2.395))-vec2(.87,.63);
      float mount=length(max(caseXY,vec2(0.)));
      if(local.y>.73)ao*=mix(.14,1.,smoothstep(.018,.24,mount));
    }
    ao*=mix(.12,1.,smoothstep(.011,.32,footprint));
    // The skylight is above and behind the exhibit. Feather a short shadow
    // towards the camera, under the table and the keyboard overhang.
    vec2 projected=abs(local+vec2(.07,.28))-(i==1?vec2(.56,.9):vec2(.73,.6));
    float shade=length(max(vec2(0.),projected));
    ao*=mix(.45,1.,smoothstep(.03,.52,shade));
    // A little cool spill on the walls by the glass and the ledge.
    vec3 bouncePoint=s+vec3(.15,1.63,.52);
    float travel=dot(bouncePoint,bouncePoint);
    vec3 lampColor=i==0?vec3(.16,.52,1.):i==1?vec3(.75,.21,.056):vec3(.068,.84,.72);
    float sideLight=max(0.,dot(n,normalize(bouncePoint)));
    diffuse+=lampColor*(.34/(1.+travel*.94))*(.13+.77*sideLight);
    spec+=lampColor*(.131/(1.+travel*.38))*pow(max(0.,dot(n,normalize(V+normalize(bouncePoint)))),29.);
    vec3 bulb=lanterns[i]-P;
    float d2=dot(bulb,bulb);
    ao*=mix(.1,1.,smoothstep(.074,.18,length(bulb.xz)+max(0.,abs(bulb.y)-.25)));
    vec3 candle=vec3(1.,.324,.068);
    vec3 nearLight=bulb*inversesqrt(.0002+d2);
    diffuse+=candle*(.038+max(dot(n,nearLight),0.))*(.094/(.037+d2));
    spec+=candle*pow(max(dot(n,normalize(V+nearLight)),0.),29.)*.16/(.2+d2);
  }
  // Shallow waves light the underside of the ledges. Wet stone is darker
  // between glints. A contact band makes the waterline read in motion.
  vec2 shoal=axis*vec2(.36,.64)+vec2(clock*.017,clock*.036);
  float a=texture2D(grain,shoal).r;
  float b=texture2D(grain,vec2(-shoal.y,shoal.x)*.83+vec2(.033,-.085)*clock).r;
  float caustic=pow(max(0.,1.-abs(a+b-1.)*5.4),3.);
  vec3 bounce=mix(vec3(.016,.31,.60),vec3(.27,.16,.15),horizon);
  diffuse+=bounce*(.1+.36*caustic)*exp(-abs(P.y)*1.98)*(.43+max(-n.y,.0));
  vec3 rgb=diffuse*stoneTint*relief*tone*ao*(1.-wet*.23);
  rgb+=spec*ao*relief*(.41+wet*.88)*(.44+.9*chip.r);
  rgb+=bounce*glancing*(.024+.097*wet)*crevice;
  // Broken skylight on edges that face the water. The flecks fade before
  // the cove so the sunset retains its warmer color temperature.
  float gleam=pow(max(0.,dot(n,normalize(vec3(-.68,.65,-.46)))),5.);
  rgb+=vec3(.036,.139,.228)*gleam*(.34+wet*.57)*relief*ao*(1.-horizon);
  // Oblique light from the next chamber picks out the tops of the fractured
  // stones where the ceiling beams are occluded.
  vec3 glint=normalize(vec3(-.72,.5,-.84));
  rgb+=mix(vec3(.012,.053,.11),vec3(.09,.037,.018),horizon)
       *pow(max(0.,dot(glint,n)),4.)*relief*tone*ao*(.31+.79*wet);
  // Cold return from the open water gives the dark end of the passage
  // a blue edge, even when the opposite side is lit by the setting sun.
  float openingSide=smoothstep(39.,47.,-P.z);
  float towardsSea=pow(max(0.,-n.z+.1),2.);
  rgb+=openingSide*towardsSea*vec3(.15,.049,.009)*relief;
  rgb+=vec3(.006,.021,.042)*relief*(openingSide*.62+.39*wet)*max(0.,n.z-.21*n.x);
  rgb*=1.-.45*openingSide*smoothstep(.1,1.,n.z);
  rgb*=.39+.61*smoothstep(-.047,.094,P.y-waveline);
  // Keep the shadow on the correct side of a broken rock face. The four
  // tiles share the same 1.6-unit projection and narrow feathered margin.
  vec2 uv = (mounted.xy+vec2(0.,.24))*.625+.5;
  if(abs(mounted.z)<.24 && all(lessThan(abs(uv-.5),vec2(.5)))) {
    float shade=texture2D(wallShadow,vec2(uv.x,(uv.y+mounted.w)*.25)).r;
    rgb*=1.-.85*shade;
  }
  rgb/=1.+rgb*.96;
  float path=max(0.,dist-2.24);
  float fog=1.-exp(-path*path*.0033);
  // Air near the viewer stays clear. The mass of the cave stays
  // blue even where the exit catches the last light of the day.
  vec3 air=mix(vec3(.005,.029,.078),vec3(.089,.049,.061),horizon);
  rgb=mix(rgb,air,fog*.9);
  gl_FragColor=vec4(max(vec3(.0003),rgb),1.);
  #include <colorspace_fragment>
}`;
export const spring = (i: number) =>
  new T.Vector3(
    center(i * 16 + 4) + [0.5, -0.42, 1.38, 0.3][i],
    [4.78, 4.05, 4.37, 3.18][i],
    -i * spacing - 3.8,
  );
export async function geology(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  grain: T.Texture,
  mineral: T.Texture,
  clock: { value: number },
) {
  const sites = [0, 1, 2, 3].map((i) => new T.Vector3(exhibit(i).x, 0.43, exhibit(i).z));
  // Share the exact source between the brass lamp, the pool of light and the PBR fill.
  // The first lamp sits outside the full turning circle of the separated side panels.
  const lanterns = sites
    .slice(0, 3)
    .map((s, i) => {
      if (i!==2) return new T.Vector3(s.x - [1.25,1.04][i],s.y+.193,s.z+[1.05,.82][i]);
      // Rest the small lantern on the exposed return beside the portrait display.
      return new T.Vector3(-1.24,1.10,.447).multiplyScalar(workstation.scale)
        .applyAxisAngle(new T.Vector3(0,1,0),workstation.yaw).add(s).add(new T.Vector3(0,.193*.64,0));
    });
  const lights = sites.map((_, i) => spring(i));
  const cabinetPose = new T.Vector2(0.157, workstation.yaw);
  const marks = await keepsakes(scene);
  const mat = new T.ShaderMaterial({
    uniforms: {
      grain: { value: grain },
      mineral: { value: mineral },
      wallShadow: { value: marks.shadow },
      wallSpace: { value: marks.inverse },
      clock,
      lights: { value: lights },
      caveDepth: { value: [] },
      cabinetPose: { value: cabinetPose },
      sites: { value: sites },
      lanterns: { value: lanterns },
    },
    vertexShader: strataVertex,
    fragmentShader: strataFragment,
    side: T.DoubleSide,
  });
  const rooms: { mesh: T.Mesh; depth: number; near: number; far: number }[] = [];
  const rng = dice(18457);
  for (let i = 0; i < 4; i++) {
    const b = new Basalt(),
      d0 = i * spacing;
    caveWall(b, d0 - 9, i === 3 ? d0 + 5 : d0 + 7);
    for (let j = 0; j < 116; j++) {
      const d = d0 - 9 + rng() * (i === 3 ? 13 : 16);
      const side = rng() > 0.5 ? 1 : -1;
      const room = 0.5 + 0.5 * Math.cos(((d + 1) * tau) / 16);
      const radius = 0.39 + rng() * 0.96;
      const x = center(d) + side * (2.94 + room * 1.92 + rng() * 1.16);
      const tilt = -side * (0.07 + rng() * 0.65);
      const isCeil = rng() < 0.38;
      const roof = 4.28 + room * 3.68;
      if (isCeil)
        b.rock(
          rng,
          x,
          roof + 1,
          -d,
          radius,
          -(1.9 + rng() * 4.45),
          radius * 1.2,
          tilt,
          0.24 + rng() * 0.4,
          0.39,
          0.83,
        );
      else
        b.rock(
          rng,
          x,
          -1.2,
          -d,
          radius,
          1.38 + rng() ** 1.55 * (roof + 1.1),
          radius * 0.84,
          tilt,
          0.5 + rng() * 0.42,
          0.3,
          0.92,
        );
      for (let k = 0; k < 3; k++) {
        const s = 0.12 + rng() * 0.52;
        b.rock(
          rng,
          x + radius * (rng() * 2 - 1),
          -0.33,
          -d + radius * (rng() - 0.5) * 2,
          s,
          0.36 + s * rng() * 1.6,
          s * 0.91,
          tilt,
          0.52 + rng() * 0.35,
          0.4,
          0.83,
        );
      }
    }
    // Broken lintels silhouette the successive chambers. Preserve the path through the centre.
    for (let j = 0; j < 100; j++) {
      const d = d0 + (i === 3 ? 4.48 : 6) + (rng() - 0.5) * 1.89;
      const offset = (rng() - 0.5) * 7.5;
      const h = 3.68 - Math.pow(Math.abs(offset / 3), 1.9) * 1.64 + rng() * 1.43;
      const w = 0.12 + rng() ** 2 * 0.89;
      b.rock(
        rng,
        center(d) + offset,
        6.4,
        -d,
        w,
        h - 6.45,
        w * 1.15,
        -offset * 0.12,
        0.09 + rng() * 0.35,
        0.21,
        0.75,
      );
    }
    if (i < 3) {
      const { x, z } = exhibit(i);
      const radius = [2.01, 1.94, 1.79][i];
      b.rock(rng, x, sites[i].y - 1.1, z, radius * 1.12, 1.1, radius, 0.04, 0.89, 0.045, 1.13, 13, radius);
      const loose = b.pos.length;
      for (let j = 0; j < 110; j++) {
        const a = rng() * tau,
          r = 1.35 + rng() * 1.1;
        const size = 0.054 + rng() ** 2 * 0.54;
        b.rock(
          rng,
          x + Math.cos(a) * r,
          -0.24,
          z + Math.sin(a) * r * 0.92,
          size,
          0.19 + (0.6 + rng() * 0.38) * Math.max(0, 2.25 - r),
          size * 0.93,
          0.1,
          0.72,
          0.24,
          0.96,
        );
      }
      // Protect the supports without changing the seeded shapes at the waterline.
      for (let v = loose; v < b.pos.length; v += 3) {
        const dist = Math.hypot(b.pos[v] - x, b.pos[v + 2] - z);
        const edge = Math.max(0, dist - (radius - 0.07));
        b.pos[v + 1] = Math.min(b.pos[v + 1], sites[i].y - 0.03 + edge * 0.95);
      }
      // Broken stone along the outer edge. The lamp and the whole swept
      // footprint of the turning cabinet stay clear, including at full extension.
      const rim = dice(172 + i);
      for (let j = 0; j < 34; j++) {
        const a = tau * rim();
        const size = 0.12 + rim() ** 1.35 * 0.47;
        const r = radius - 0.28 + size * 0.85 + rim() * 0.24;
        const px = x + Math.cos(a) * r,
          pz = z + Math.sin(a) * r;
        const away = Math.hypot(px - lanterns[i].x, pz - lanterns[i].z);
        if (away > size * 1.22 + 0.18) {
          // Keep the foreground below the lamp and the bottom of the keyboard.
          const front = i === 2 ? T.MathUtils.smoothstep(Math.sin(a), 0.46, 0.84) : 0;
          const prominence = size * (0.21 + 0.59 * rim()) * (1 - 0.82 * front);
          b.rock(rim, px, 0.17, pz, size, 0.27 + prominence, size * 0.96, 0.17, 0.74, 0.24, 1.13);
        }
      }
    }
    if (i===2) {
      // Grow a second face of the existing outcrop behind the four wall mounts.
      // Use a separate seed so no other landmark in the cave moves.
      const seed=dice(2971), first=b.pos.length;
      const { scale, yaw }=workstation, cs=Math.cos(yaw), sn=Math.sin(yaw);
      for (let j=0;j<9;j++) {
        const x=-.715+.389*j;
        const high=4.11+seed()*.48+.21*Math.sin(j*1.27);
        b.rock(seed, x,-.68,-1.6,.48+seed()*.13,high+.68,1.44,.15,.84,.10,.84,11);
        b.rock(seed,x-.11,-.77,-1.85,.38,high+1.1,.87,.31,.66,.11,1.08,8);
      }
      for(let k=first;k<b.pos.length;k+=3) {
        const u=b.pos[k], y=b.pos[k+1];
        // Let the end recede behind the existing three-card wall pin.
        const end=T.MathUtils.smoothstep(u,1.22,1.995);
        const z=Math.min(-.966-.076*seed()-.74*end,b.pos[k+2]);
        b.pos[k]=sites[2].x+scale*(u*cs+z*sn);
        b.pos[k+1]=sites[2].y+scale*y;
        b.pos[k+2]=sites[2].z+scale*(z*cs-u*sn);
      }
    }
    // Widen the eastern pocket at the mooring, leaving the opposite bank
    // and the tunnel joins fixed. Keep the bow clear through a full roll.
    if (i===3) {
      for (let k=0; k<b.pos.length; k+=3) {
        const along = b.pos[k+2] - mooring.z;
        const bank = T.MathUtils.smoothstep(b.pos[k]-mooring.x, .15, 1.46);
        const height = 1-T.MathUtils.smoothstep(b.pos[k+1], 2.2, 5.6);
        b.pos[k] += .52*bank*height*Math.exp(-along*along*.159);
      }
    }
    const mesh = new T.Mesh(b.geometry(), mat);
    rooms.push({mesh,depth:d0,near:b.index.length,far:b.distant.length});
    scene.add(mesh);
    await nextTask();
  }
  const depth = captureStone(renderer, scene, lights);
  mat.uniforms.caveDepth.value = depth.textures;
  function visibilityAt(cameraZ: number, mirrored = false) {
    marks.visibilityAt(cameraZ);
    for(const room of rooms) {
      const delta=room.depth+cameraZ;
      room.mesh.visible = delta > -11;
      // The smaller, distorted water reflection needs the skyline and banks.
      // Keep full geometry on the approach, where a missing ledge is visible.
      if (delta > 25 || mirrored) room.mesh.geometry.setDrawRange(room.near,room.far);
      else room.mesh.geometry.setDrawRange(0,room.near);
    }
  }
  function release() {
    marks.shadow.dispose();
    depth.release();
  }
  return { sites, lanterns, cabinetPose, visibilityAt, revealBonus: marks.revealBonus, release };
}
