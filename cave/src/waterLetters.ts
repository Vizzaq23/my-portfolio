import * as T from 'three';
import { dice } from './geology';
import { clamp, type Pose } from './path';
import { lifetime, limit, type Wake } from './wake';
import { relief, surface } from './waterSurface';

// The only source of the letter shapes is the real, selectable heading. Sample
// it once, at 3x CSS resolution. A column stores stroke coverage, the top
// impact point, whether it catches water, and which letter gets it when.
function impression(title: HTMLElement, bounds: DOMRect) {
  const type = getComputedStyle(title);
  const { width, height } = bounds;
  const text = title.textContent;
  // A reflowed heading is already legible as HTML. Never squeeze multiple
  // lines of enlarged or widely spaced text onto a single stream of water.
  if (!text || width < 2 || height < 2 || width > 1024 || height > 160 ||
      height > parseFloat(type.lineHeight) + 1 ||
      title.scrollWidth > title.clientWidth + 1) return;
  const canvas = document.createElement('canvas');
  const w = canvas.width = Math.ceil(width * 3);
  const h = canvas.height = Math.ceil(height * 3);
  const ink = canvas.getContext('2d', { willReadFrequently: true });
  if (!ink) return;
  ink.font = type.fontWeight + ' ' + type.fontSize + ' ' + type.fontFamily;
  if (!document.fonts.check(ink.font, text)) return;
  ink.letterSpacing = type.letterSpacing;
  ink.fontKerning = 'normal';
  const m = ink.measureText(text);
  // The browser distributes fractional line-height above and below the font.
  // Use its actual text run and pixel snapping for a stationary handoff.
  const range = document.createRange();
  range.selectNodeContents(title);
  const top = range.getBoundingClientRect().top;
  const dpr = window.devicePixelRatio || 1;
  const baseline = Math.round((top + m.fontBoundingBoxAscent) * dpr) / dpr - bounds.top;
  if (!Number.isFinite(baseline) || !m.width) return;
  // Prefixes preserve kerning, proportional widths and the pause between names.
  const ends = Array.from(text, (_, i) => ink.measureText(text.slice(0, i + 1)).width * w / m.width);
  ink.scale(w / m.width, h / height);
  ink.fillText(text, 0, baseline);
  const rgba = ink.getImageData(0, 0, w, h).data;
  const bevel = relief(rgba, w, h, Math.max(4,h*.068));
  const drops: number[] = [], contacts: number[] = [];
  const random = dice(714 + text.length);
  let letter = 0;
  for (let x = 0; x < w; x++) {
    while (letter < ends.length - 1 && x + .5 >= ends[letter]) letter++;
    const order = letter / Math.max(1, ends.length - 1);
    let first = h, last = -1;
    for (let y = 0, a = x * 4 + 3; y < h; y++, a += w * 4) {
      if (rgba[a] < 70) continue;
      first = Math.min(first, y);
      last = y;
    }
    for (let y = 0, a = x * 4; y < h; y++, a += w * 4) {
      rgba[a] = rgba[a + 3];
      rgba[a + 1] = first * 255 / h;
      rgba[a + 2] = last < 0 ? 0 : 255;
      rgba[a + 3] = order * 255;
    }
    if (last >= 0 && random() < .27) {
      const seed = random();
      drops.push((x + .5) / w, (seed > .84 ? last : first) / h, seed);
      contacts.push(order, first / h);
      // Negative seeds travel with the falling jet. Positive seeds are the
      // splash and runoff. Both sets share a single point buffer and clock.
      drops.push((x + .5) / w, first / h, -random());
      contacts.push(order, first / h);
    }
  }
  if (!drops.length) { bevel.dispose(); return; }
  const mask = new T.DataTexture(new Uint8Array(rgba.buffer), w, h);
  mask.minFilter = mask.magFilter = T.LinearFilter;
  mask.needsUpdate = true;
  return { mask, bevel, drops, contacts };
}

// All times in seconds. The leading edge accelerates as it falls. Neighbouring
// strands arrive in groups, then run down the strokes and shed a little spray.
const flow = `
  uniform float age, rise;
  uniform vec2 box;
  uniform vec3 tint;
  float releaseTime(float order, float x) {
    return .025 + .70*order + .010*sin(12.*x) + .005*sin(27.*x+.7);
  }
  float flight(float hit) {
    return .264 + .115*hit;
  }
`;

const curtain = flow + surface + `
  uniform sampler2D letters, grain;
  varying vec2 cut;
  void main() {
    vec4 hit = count == 0 ? vec4(0.) : disturbance(cut);
    vec2 p = (cut-hit.xy) / box;
    float x = cut.x / box.y;
    float y = p.y;
    float edgeFade = 1.-smoothstep(1.38,1.55,age);
    vec2 flowUV = vec2(x*.165,y*.33-age*.092);
    float shallow = texture2D(grain,flowUV).r-.5;
    float film = texture2D(grain,flowUV*vec2(2.3,1.9)+.12*shallow).r;
    // Displace only a fraction of a texel at rest. Keep the letter counters open.
    p += vec2(shallow,film-.5)*(.40+hit.w*2.4)/box;
    if (age>=1.55 && (p.x<-.02 || p.x>1.02 || p.y<-.14 || p.y>1.19)) discard;
    // Trace each stream back up from its letter. The arc converges on the
    // actual pixel column at the surface. Nothing is drawn ahead of the tip.
    float run = 2.*rise*(sqrt(max(.001,1.+y/rise))-age/.31);
    float drift = texture2D(grain, vec2(.14*x, .114*run)).r - .5;
    float arc = smoothstep(0.,rise,-y);
    float bend = (.24*drift + .025*sin(x*7.+.77*run)) * smoothstep(0.,1.6,-y)
      + arc*(.15*sin(x*2.4+age*.92)+.09*cos(x*3.7));
    float u = x + bend;
    float ribs = texture2D(grain, vec2(.32*u, .031*run)).r;
    float eddy = texture2D(grain, vec2(.15*u, .079*run)+.17*ribs).r;
    float strand = .57*ribs + .43*eddy;
    float rivulet = texture2D(grain,vec2(.94*u+.13*eddy,.058*run)).r;
    vec4 glyph = texture2D(letters, clamp(p, 0., 1.));
    float lane = u*box.y/box.x;
    vec4 column = texture2D(letters, vec2(clamp(lane,0.,1.),.5));
    float depth = column.g - y;
    float reach = clamp((rise+y)/(rise+column.g),0.,1.);
    float front = age - releaseTime(column.a,u) - flight(column.g)*sqrt(reach)
      + .108*(eddy-.5)*smoothstep(.05,1.,depth);
    float source = smoothstep(.01,.45,reach);
    float jet = step(0.,lane)*step(lane,1.) *
      smoothstep(0.,.032,front)*(1.-smoothstep(.060,.233,front));
    float current = smoothstep(.31,.73,strand);
    float threads = smoothstep(.46,.75,rivulet)*(.59+.53*current);
    float lace = smoothstep(.36,.69,.64*rivulet+.36*strand);
    float fall = source*jet*column.b*(.026+.32*current+.57*threads)
      * (.33+.8*lace)*smoothstep(-.015,.04,depth);
    float crown = exp(-abs(depth)*14.) * column.b * jet * (.42+.68*current);
    float tip = exp(-abs(front-.027)*72.) * jet * source * column.b * step(0.,depth)*lace;

    // The arriving water becomes the glyph itself. Only wet portions can
    // scatter light. The advancing surface leaves a still, legible stroke.
    float t = age - releaseTime(glyph.a,x) - flight(glyph.g);
    float wetAge = t - (.267 + .029*sin(33.*x))*max(0.,y-glyph.g);
    float inBox = step(0.,p.x)*step(p.x,1.)*step(0.,y)*step(y,1.);
    // Retain the one-pixel steps of the arcade typeface at desktop DPR.
    vec4 shape = texture2D(bevel,p,-.48);
    float body = inBox*shape.a*smoothstep(0.,.036,wetAge)*(1.-hit.z);
    // A short, refracting side wall catches the blue bounce from the pool.
    vec2 under = p-vec2(.017*box.y/box.x,.041);
    vec4 base = texture2D(bevel,under,-.48);
    float heel = base.a * step(0.,under.x)*step(under.x,1.)*step(0.,under.y)*step(under.y,1.)
      * smoothstep(.0,.046,wetAge-.018)*(1.-hit.z);
    if (age>=1.55 && max(body,heel)<.003) discard;
    float glint = pow(1.-abs(sin(17.*x+5.*y-age*12.+drift*8.)),3.);
    float foam = exp(-abs(wetAge-.032)*26.);
    vec3 white = vec3(.98,1.,1.);
    vec3 water = mix(tint,white,clamp(.58*threads+.18*glint+.5*crown+.54*tip,0.,1.));
    vec3 ink = liquid(p,shape,hit,shallow*2.,film);
    ink = mix(ink,white,.52*foam+.12*glint*edgeFade);
    vec3 wall = tint*(.06+.17*film+.23*(1.-base.b))+white*(.016+.15*glint);
    float fill = body + heel*(1.-body);
    float flux = clamp(fall+.88*crown+.31*tip,0.,1.)*edgeFade;
    float a = fill + flux*(1.-fill);
    vec3 color = mix(water,mix(wall,ink,body/max(.001,fill)),fill/max(.001,a));
    gl_FragColor = vec4(color,a);
    #include <colorspace_fragment>
  }
`;

export function waterLetters(scene: T.Scene, camera: T.PerspectiveCamera, grain: T.Texture) {
  const group = new T.Group();
  group.name = 'Water lettering';
  group.visible = false;
  scene.add(group);
  const uniforms = {
    grain: { value: grain }, letters: { value: null as T.DataTexture | null },
    bevel: { value: null as T.DataTexture | null }, environment: { value: grain },
    screen: { value: new T.Vector2() }, radius: { value: 1 }, sunset: { value: 0 },
    track: { value: Array.from({ length: limit }, () => new T.Vector4()) },
    pressure: { value: Array.from({ length: limit }, () => new T.Vector2()) },
    count: { value: 0 },
    box: { value: new T.Vector2() }, rise: { value: 1 }, ratio: { value: 1 },
    age: { value: 0 }, tint: { value: new T.Color() },
  };
  const common = { uniforms, transparent: true, depthWrite: false, depthTest: false };
  const sheet = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({
    ...common,
    vertexShader: flow + `
      varying vec2 cut;
      void main() {
        float margin = age >= 1.55 ? .53 : 1.2;
        float top = age >= 1.55 ? margin : rise;
        float base = age >= 1.55 ? 1.+margin : 2.42;
        cut = vec2(uv.x*box.x + (uv.x-.5)*2.*margin*box.y,box.y*(base-uv.y*(base+top)));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(cut.x,-cut.y,0.,1.);
      }`,
    fragmentShader: curtain,
  }));
  const spray = new T.Points(new T.BufferGeometry(), new T.ShaderMaterial({
    ...common,
    vertexShader: flow + `
      attribute vec2 contact;
      uniform float ratio;
      varying float light;
      void main() {
        float seed = abs(position.z);
        float bead = step(.84,seed);
        float release = releaseTime(contact.x,position.x*box.x/box.y);
        float impact = release + flight(contact.y);
        float t = (age-impact-.274*(position.y-contact.y)-.073*fract(seed*71.)) / (.18+.17*seed);
        float a = clamp(t,0.,1.);
        float dx = a * 1.04 * (fract(seed*41.)-.5);
        float dy = a*(a-.78)*(.68+1.65*seed);
        vec3 pos = vec3(position.x*box.x,-position.y*box.y,0.);
        if (position.z < 0.) {
          // A few beads pull free of the stream, then converge at impact.
          a = clamp((age-release-.13*seed)/flight(contact.y),0.,1.);
          pos.x += box.y*(1.-a*a)*(.58*(fract(seed*19.)-.5)+.09*sin(4.*a+seed*12.));
          pos.y += box.y*(rise+contact.y)*(1.-a*a);
        } else {
          pos += box.y*vec3(dx*(1.-.92*bead),-mix(dy,a*a*.49,bead),.22*a*sin(47.*seed));
        }
        gl_Position = projectionMatrix*modelViewMatrix*vec4(pos,1.);
        gl_PointSize = ratio * clamp(box.y * (.025+.042*seed*seed),1.35,3.9);
        light = sin(3.14159*a) * (1.-smoothstep(1.34,1.54,age));
        if (position.z < 0.) light *= .8*smoothstep(.04,.38,a);
      }`,
    fragmentShader: flow + `
      varying float light;
      void main() {
        float edge = length(gl_PointCoord-.5);
        gl_FragColor = vec4(mix(tint,vec3(1.),.76),light*(1.-smoothstep(.14,.5,edge)));
        #include <colorspace_fragment>
      }`,
  }));
  // The CSS vignette normally sits between scenery and text. Draw its same
  // measured ellipse here while the title is in the scene so the cave is
  // shaded behind the water instead of being cut out around each word.
  const frame = { value: new T.Vector4() }, boosted = { value: 0 };
  const shadow = new T.Mesh(sheet.geometry, new T.ShaderMaterial({
    ...common, uniforms: { frame, boosted },
    vertexShader: `
      varying vec2 coord;
      void main() {
        coord = vec2(uv.x,1.-uv.y);
        gl_Position = vec4(uv*2.-1.,0.,1.);
      }`,
    fragmentShader: `
      uniform vec4 frame;
      uniform float boosted;
      varying vec2 coord;
      void main() {
        float r = length((coord-frame.xy)/frame.zw);
        float s = mix(.79,.64,clamp(r/.48,0.,1.));
        s = mix(s,.35,clamp((r-.48)/.21,0.,1.));
        s *= 1.-clamp((r-.69)/.31,0.,1.);
        float deep = mix(.95,.87,clamp(r/.62,0.,1.));
        deep = mix(deep,.32,clamp((r-.62)/.18,0.,1.))*(1.-clamp((r-.8)/.2,0.,1.));
        gl_FragColor = vec4(.008,.027,.044,mix(s,deep,boosted));
      }`,
  }));
  shadow.frustumCulled = false;
  shadow.renderOrder = 39;
  sheet.frustumCulled = spray.frustumCulled = false;
  sheet.renderOrder = 40;
  spray.renderOrder = 41;
  group.add(shadow, sheet, spray);

  let heading: HTMLElement | null = null, bounds: DOMRect, started = -1;
  let trail: Wake | undefined;
  const vignette = new T.Vector4();
  let falling = false;
  const shown = new WeakSet<HTMLElement>();
  const end = () => {
    group.visible = falling = false;
    trail = undefined;
    if (heading) {
      heading.removeAttribute('data-flow');
      heading.removeAttribute('data-surface');
      heading = null;
    }
    uniforms.count.value = 0;
    uniforms.letters.value?.dispose();
    uniforms.bevel.value?.dispose();
    uniforms.letters.value = uniforms.bevel.value = null;
    spray.geometry.dispose();
  };
  function set(next: HTMLElement | null, wake: Wake, reveal: boolean) {
    const shade = next?.closest('main')?.querySelector<HTMLElement>('.shade');
    if (shade) {
      const value = (name:string) => parseFloat(shade.style.getPropertyValue('--'+name));
      vignette.set(value('x'),value('y'),value('rx'),value('ry'));
    }
    boosted.value = +(next?.parentElement?.dataset.testing === 'true');
    if (heading && heading === next) {
      const rect = heading.getBoundingClientRect();
      if (Math.abs(bounds.width-rect.width) < .25 && Math.abs(bounds.height-rect.height) < .25) {
        bounds = rect;
        return;
      }
    }
    if (heading) end();
    if (!next) return;
    bounds = next.getBoundingClientRect();
    let picture;
    try { picture = impression(next, bounds); }
    catch { return; } // A browser that blocks canvas readback can still show the cave.
    if (!picture) return;
    heading = next;
    trail = wake;
    falling = reveal && !shown.has(next);
    shown.add(next);
    started = -1;
    uniforms.box.value.set(bounds.width, bounds.height);
    uniforms.radius.value = clamp(bounds.height*.38, 11, 23);
    uniforms.rise.value = clamp((bounds.top - 60) / bounds.height, .45, 5.5);
    uniforms.letters.value = picture.mask;
    uniforms.bevel.value = picture.bevel;
    spray.geometry.setAttribute('position', new T.Float32BufferAttribute(picture.drops, 3));
    spray.geometry.setAttribute('contact', new T.Float32BufferAttribute(picture.contacts, 2));
    group.visible = true; // Visible only alongside the matching semantic title.
    heading.dataset.surface = 'water';
    if (falling) heading.dataset.flow = 'falling';
  }

  function draw(now: number, w: number, h: number, pose: Pose, ratio: number) {
    if (!heading) return;
    if (pose.still || pose.game || !heading.isConnected) { end(); return; }
    if (started < 0) started = now-(falling ? 0 : 1550);
    const t = Math.max(0,(now-started)*.001);
    if (falling && t >= 1.55) {
      falling = false;
      heading.removeAttribute('data-flow');
    }
    const wall = performance.now();
    uniforms.count.value = 0;
    if (trail?.near(bounds, uniforms.radius.value*2.25)) {
      for (const s of trail.strokes) {
        const i = uniforms.count.value++;
        uniforms.track.value[i].set(s.x-bounds.left, s.y-bounds.top, s.dx, s.dy);
        uniforms.pressure.value[i].set(clamp((wall-s.time)/lifetime), s.force);
      }
    }
    uniforms.age.value = t;
    uniforms.ratio.value = ratio;
    uniforms.screen.value.set(w*ratio,h*ratio);
    uniforms.environment.value = grain;
    shadow.visible = false; // no vignette in the mirror
    frame.value.set(vignette.x/w,vignette.y/h,vignette.z/w,vignette.w/h);
    const stage = Math.round(pose.progress);
    uniforms.tint.value.setHex([0x59d4fe,0x8acaff,0x60e7da,0xffbc69][stage]);
    uniforms.sunset.value = +(stage === 3);
    // Anchor the relief through the off-centre lens, including the mirror pass.
    const lens = camera.projectionMatrix.elements;
    const z = Math.min(8.5, camera.position.y * 1.9);
    group.position.set(
      z * (2*bounds.left/w - 1 + lens[8]) / lens[0],
      z * (1 - 2*bounds.top/h + lens[9]) / lens[5], -z,
    ).applyQuaternion(camera.quaternion).add(camera.position);
    group.quaternion.copy(camera.quaternion);
    group.scale.setScalar(2 * z / (h * lens[5]));
    spray.visible = falling;
  }
  // Never sample the reflection framebuffer while rendering into it.
  function reflect(texture: T.Texture) {
    uniforms.environment.value = texture;
    shadow.visible = true;
  }
  return { set, draw, end, reflect, get active() { return falling || uniforms.count.value > 0; } };
}
