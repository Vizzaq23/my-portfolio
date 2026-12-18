import * as T from 'three';
import { center, ease, mix, spacing, exhibit, mooring, workstation, nextTask, type World, type Pose } from './path';
import { framing } from './framing';
import { geology, grainMap } from './geology';
import { atmosphere, water, radial } from './atmosphere';
import { exhibits } from './exhibits';
import mineralMap from './mineral.webp';
import { dressSurfaces } from './finish';
import { waterLetters } from './waterLetters';

async function openGrotto(canvas: HTMLCanvasElement): Promise<World> {
  const r = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(48, 1, 0.05, 210);
  scene.fog = new T.Fog(0x305373, 9, 27);
  const mirrorCam = new T.PerspectiveCamera();
  const reflect = new T.WebGLRenderTarget(2, 2, { depthBuffer: true });
  reflect.texture.colorSpace = T.SRGBColorSpace;
  await nextTask();
  const clock = { value: 0 },
    grain = grainMap(),
    flare = radial();
  await nextTask();
  // This is a data texture. Keep the slopes in their native numeric space.
  const mineral = await new T.TextureLoader().loadAsync(mineralMap);
  mineral.colorSpace = T.NoColorSpace;
  mineral.wrapS = mineral.wrapT = T.RepeatWrapping;
  mineral.anisotropy = Math.min(4, r.capabilities.getMaxAnisotropy());
  const { sites, lanterns, cabinetPose, visibilityAt, revealBonus, release } = await geology(r, scene, grain, mineral, clock);
  const { particles, fade } = atmosphere(scene, grain, flare, clock);
  const pool = water(scene, grain, clock, reflect.texture);
  const objects = await exhibits(scene, sites, lanterns, flare);
  dressSurfaces(scene, grain);
  const type = waterLetters(scene, camera, grain);
  await nextTask();
  // Clip the mirror camera against the real water plane. Otherwise the
  // bottoms of nearby boulders hide the arch that should be reflected.
  const waterline = new T.Plane(new T.Vector3(0, 1, 0), 0);
  const eyePlane = new T.Plane();
  const near = new T.Vector4();
  const corner = new T.Vector4();
  const target = new T.Vector3(),
    mirrorTarget = new T.Vector3(),
    probe = new T.Vector3();
  let w = -1,
    h = -1,
    dpr = 1;
  let lockedReflection=false;
  function resize() {
    lockedReflection=false;
    w = Math.max(1, canvas.clientWidth);
    h = Math.max(1, canvas.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 1.85, Math.sqrt(2240000 / (w * h)));
    r.setPixelRatio(dpr);
    r.setSize(w, h, false);
    reflect.setSize(Math.max(1, Math.round(w * dpr * 0.57)), Math.max(1, Math.round(h * dpr * 0.57)));
    pool.material.uniforms.size.value.set(canvas.width, canvas.height);
    particles.material.uniforms.ratio.value = dpr;
    camera.aspect = w / h;
  }
  const pointer = new T.Vector2(), pick = new T.Raycaster();
  function onMachine(x:number,y:number) {
    pointer.set(2*x/w-1,1-2*y/h);
    pick.setFromCamera(pointer,camera);
    return pick.intersectObject(objects.machine,true).some(({object})=>object instanceof T.Mesh);
  }
  const activityScreen=scene.getObjectByName('Desk_GitHub')!;
  const caseWindow=scene.getObjectByName('Desk_Glazing')!;
  const caseFrame=scene.getObjectByName('Desk_Case')!;
  const displayTargets=[activityScreen,caseWindow,caseFrame];
  const onDesk: World['onDesk'] = (x,y) => {
    pointer.set(2*x/w-1,1-2*y/h);
    pick.setFromCamera(pointer,camera);
    const hit=pick.intersectObjects(displayTargets,false)[0];
    if (!hit) return null;
    return hit.object===activityScreen ? 'activity' : 'case';
  };
  const {caseX,caseY,caseZ,yaw,scale}=workstation;
  const caseTarget=new T.Vector3(caseX,caseY+.018,caseZ).multiplyScalar(scale)
    .applyAxisAngle(new T.Vector3(0,1,0),yaw).add(sites[2]);
  const caseEye=caseTarget.clone().add(new T.Vector3(2.44*Math.sin(yaw),.89,2.44*Math.cos(yaw)));
  function setup(p: Pose) {
    const i = Math.round(p.progress),
      local = p.progress - i,
      motion = ease(1 - Math.abs(local) * 2);
    const station = exhibit(i),
      aspect = w / h,
      narrow = (w <= 736 && h >= w) || aspect <= 0.9;
    const mobile = +narrow,
      inspect = p.inspect * (i === 0 ? motion : 0);
    const active = (p.activity || 0) * (i === 2 ? motion : 0);
    const viewing = (p.collection || 0) * (i === 2 ? motion : 0);
    const reach = [5.45, 5.4, 5.48 - 1.9*active, 5.86][i] + mobile * 0.96;
    const approach = inspect * (narrow ? 0 : 0.12);
    const d = spacing * p.progress - mix(5.35, reach, motion) + approach;
    const height = [2.72, 3.284, 3.52 - 1.3*active, 1.98][i];
    const tangent = center(d) * 0.8 + center(d + 2) * 0.2;
    const truck = mix(tangent - 0.45, station.x - (i===2 ? 1.58 - 1.18*active : 2.26), motion) + 0.073 * p.viewX;
    const swing = Math.sin(local * Math.PI * 2);
    camera.position.set(
      truck - 0.61 * swing,
      mix(1.4, height, motion) + 0.43 * mobile * motion + 0.2 * swing + p.viewY * 0.054,
      -d,
    );
    const aimX = mix(center(d + 6.4) + 0.34, station.x, motion);
    const aimY = mix(1.52, [1.761, 1.814, 2.367 - .375*active, 1.59][i], motion);
    target.set(aimX, aimY, -d - 5.35 - motion * (reach - 5.35) + approach);
    target.x += 0.052 * p.viewX;
    target.y += 0.043 * p.viewY;
    if (i === 2) {
      target.x += .345*active;
      target.z -= .11*motion;
      // Peek past the top edge of the landscape display, leaving both
      // screens in place. The same camera move reverses when dismissed.
      if (viewing>0) {
        camera.position.lerp(caseEye,viewing);
        target.lerp(caseTarget,viewing);
        camera.position.x+=viewing*.10*p.viewX;
        camera.position.y+=viewing*.07*p.viewY;
      }
    }
    if (i === 3) {
      target.x = mix(target.x, mooring.x, motion);
      target.z = mix(target.z, mooring.z, motion);
      target.y = mix(target.y, 1.44, motion);
    }
    const {x,y,fov} = framing(w,h,i,p,narrow,inspect,active,viewing);
    let focusX=mix(.5,x,motion), focusY=mix(.5,y,motion);
    camera.fov = mix(narrow ? 63 : 57, fov, motion);
    if(p.play>0) {
      // Aim down the local axis of the same tilted cabinet. The endpoints
      // fit the scoreboard, far rail, bat tips and drain in the safe rectangle.
      const a=ease(p.play);
      const seat=objects.machine.position;
      const pitch=1.103, distance=4.63;
      const sin=Math.sin(pitch), cos=Math.cos(pitch);
      const z=distance*cos;
      const slope=(height:number,depth:number) =>
        (cos*(height-1.5)-sin*depth)/(distance-sin*(height-1.5)-cos*depth);
      const high=slope(2.855,-1.11), low=slope(1.46,1.245);
      const top=w/h<=1.1 ? Math.min(h*.12,64) : 0;
      const bottom=w/h<=1.1 ? Math.min(h*.205,118) : Math.min(h*.059,43);
      const width=.805/(distance-.13*sin*cos-1.39*cos);
      const zoom=Math.min((w*.96)/(2*width),(h-top-bottom)/(high-low));
      const offset=(top+.5*(h-top-bottom+zoom*(high+low)))/h;
      camera.position.x=mix(camera.position.x,seat.x+z*Math.sin(.065),a);
      camera.position.y=mix(camera.position.y,seat.y+1.5+distance*sin,a);
      camera.position.z=mix(camera.position.z,seat.z+z*Math.cos(.065),a);
      target.x=mix(target.x,seat.x,a);
      target.y=mix(target.y,seat.y+1.5,a);
      target.z=mix(target.z,seat.z,a);
      camera.fov=mix(camera.fov,360/Math.PI*Math.atan(.5*h/zoom),a);
      focusX=mix(focusX,.5,a);
      focusY=mix(focusY,offset,a);
    }
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = 1 - focusX * 2;
    camera.projectionMatrix.elements[9] = focusY * 2 - 1;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    mirrorCam.copy(camera);
    mirrorCam.position.y *= -1;
    mirrorTarget.copy(target);
    mirrorTarget.y *= -1;
    mirrorCam.lookAt(mirrorTarget);
    mirrorCam.updateMatrixWorld();
    const lens = mirrorCam.projectionMatrix.elements;
    lens[9] *= -1;
    // Oblique near plane, following the perspective reflection in Three's Water.
    eyePlane.copy(waterline).applyMatrix4(mirrorCam.matrixWorldInverse);
    near.set(eyePlane.normal.x, eyePlane.normal.y, eyePlane.normal.z, eyePlane.constant);
    corner.set(
      (Math.sign(near.x) + lens[8]) / lens[0],
      (Math.sign(near.y) + lens[9]) / lens[5],
      -1,
      (1 + lens[10]) / lens[14],
    );
    near.multiplyScalar(2 / near.dot(corner));
    lens[2] = near.x;
    lens[6] = near.y;
    lens[10] = near.z + 1;
    lens[14] = near.w;
    mirrorCam.projectionMatrixInverse.copy(mirrorCam.projectionMatrix).invert();
  }
  function project() {
    objects.anchor(probe).project(camera);
    return { x: (0.5 + probe.x * 0.5) * w, y: (0.5 - probe.y * 0.5) * h };
  }
  function draw(time: number, p: Pose) {
    if (!canvas.clientWidth || !canvas.clientHeight) return;
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) resize();
    clock.value = time * 0.001;
    setup(p);
    type.draw(time, w, h, p, dpr);
    objects.update(p, clock.value);
    if (p.game && p.game.score > 0) revealBonus();
    cabinetPose.set(objects.angle(0), objects.angle(2));
    fade(camera.position.z);
    // Once seated, the camera and environment are locked. Reuse the last
    // reflection instead of drawing the whole cave twice for each flipper tap.
    if (p.play<1 || !lockedReflection) {
      visibilityAt(camera.position.z, true);
      pool.visible = false;
      particles.visible = false;
      r.setRenderTarget(reflect);
      r.render(scene, mirrorCam);
      lockedReflection=p.play===1;
    }
    visibilityAt(camera.position.z);
    pool.visible = true;
    particles.visible = p.play<.98;
    r.setRenderTarget(null);
    type.reflect(reflect.texture);
    r.render(scene, camera);
  }
  function dispose() {
    type.end();
    const textures = new Set<T.Texture>([grain, mineral, flare]),
      materials = new Set<T.Material>();
    scene.traverse((obj) => {
      if (
        obj instanceof T.Mesh ||
        obj instanceof T.Sprite ||
        obj instanceof T.Points ||
        obj instanceof T.Line
      ) {
        obj.geometry.dispose();
        for (const m of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(m);
      }
    });
    for (const m of materials) {
      for (const item of Object.values(m)) if (item instanceof T.Texture) textures.add(item);
      m.dispose();
    }
    for (const tex of textures) tex.dispose();
    release();
    reflect.dispose();
    r.dispose();
  }
  try {
    resize();
    if (r.extensions.has('KHR_parallel_shader_compile')) await r.compileAsync(scene, camera);
    else r.compile(scene, camera);
    await nextTask();
    return { draw, dispose, project, onMachine, onDesk, lettering:type.set,
      get letteringActive() { return type.active; },
      get elapsed() { return clock.value * 1000; } };
  } catch (error) {
    dispose();
    throw error;
  }
}
window.openGrotto = openGrotto;
