import * as T from 'three';
import { sub, add } from './model';
import { model, part } from './models';
import { glow } from './atmosphere';
import { dice, noise } from './geology';
import { mooring } from './path';

export async function boat(scene: T.Scene, flare: T.Texture) {
  const group = sub(scene, mooring.x, .018, mooring.z);
  const gltf = await model('sunny');
  group.add(gltf.scene);
  group.rotation.y = mooring.yaw;
  group.scale.setScalar(mooring.scale);
  const mixer = new T.AnimationMixer(gltf.scene);
  const tide = T.AnimationClip.findByName(gltf.animations,'Sunny_Tide');
  if (!tide) throw new Error('Missing Sunny_Tide');
  mixer.clipAction(tide).play();
  const ship = part(gltf.scene,'Sunny');
  glow(ship,flare,'#ff8b29',-1.14,1.22,.389,.86,.69,.36);
  const flag = part(gltf.scene,'Pennant');
  const flagMesh = flag.children[0] as T.Mesh;
  const positions = flagMesh.geometry.getAttribute('position');
  const original = positions.clone();
  flagMesh.frustumCulled=false;
  const rng = dice(51);
  const islands = sub(scene);
  for (let r = 0; r < 3; r++) {
    const pts: number[] = [],
      idx: number[] = [],
      colors: number[] = [];
    const peak = new T.Color(['#443354', '#975269', '#d67a65'][r]);
    const base = new T.Color(['#242545', '#6b485d', '#c36a58'][r]);
    for (let k = 0; k <= 980; k++) {
      const x = (k / 980 - 0.5) * 120,
        z = -68 - r * 9;
      const y =
        1.27 +
        r * 0.51 +
        Math.sin(x * 0.24 - r * 2) +
        Math.cos(x * 0.73 + r * 0.8) * 0.302 +
        noise(x * 2, 5, r) * 0.36 +
        rng() * 0.09;
      // Haze separates the distant ridges without introducing more geometry layers.
      const sunward = Math.exp(-Math.abs(x - 2.1) * 0.29);
      colors.push(
        base.r + 0.028 * sunward,
        base.g,
        base.b,
        peak.r + 0.105 * sunward,
        peak.g + 0.037 * sunward,
        peak.b + 0.01 * sunward,
      );
      pts.push(x, -0.25, z, x, Math.max(0.04, y), z);
      if (k > 0) {
        const i = k * 2;
        idx.push(i - 2, i, i - 1, i - 1, i, i + 1);
      }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);
    const coast = new T.MeshBasicMaterial({ vertexColors: true, fog: false });
    add(islands, g, coast);
  }
  return (t: number, progress: number) => {
    group.visible = progress > 1.55;
    if (!group.visible) return;
    mixer.setTime(t % tide.duration);
    for (let j=0;j<positions.count;j++) {
      const u = -(original.getX(j) + .066) / .458;
      const wave = t * Math.PI - 5.2 * u;
      positions.setY(j,original.getY(j)+.019*u*Math.sin(wave*2));
      positions.setZ(j,original.getZ(j)+.078*u*Math.sin(wave));
    }
    positions.needsUpdate=true;
    flagMesh.geometry.computeVertexNormals();
  };
}
