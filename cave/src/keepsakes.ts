import * as T from 'three';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { model, part } from './models';
import shade from './models/WallShade.gz';

// Each exported pivot is fixed to a surveyed basalt face. The props stay
// in world space even while the cabinet turns or the boat rises on the tide.
const names = ['Brim', 'Continue', 'Foil', 'Bearing'];
export async function keepsakes(scene: T.Scene) {
  const { scene: group } = await model('keepsakes');
  group.updateMatrixWorld(true);
  const items = [...names, 'Lives'].map((name) => {
    const mesh = part(group, 'Wall_' + name) as T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>;
    mesh.material.color.setHex(0xd4cfc4);
    return mesh;
  });
  const inverse = items.slice(0, names.length).map(item => item.matrixWorld.clone().invert());
  // Blender supplies a second enamel finish for the controller and heart inlay.
  // Keep the spare colors on the CPU. Scoring changes only the current visit.
  const rewards = items.flatMap(({ geometry }) => {
    const earned = geometry.getAttribute('_scored');
    if (!earned) return [];
    geometry.deleteAttribute('_scored');
    return [{ live: geometry.getAttribute('color'), earned }];
  });
  function revealBonus() {
    while (rewards.length) {
      const { live, earned } = rewards.pop()!;
      live.array.set(earned.array);
      live.needsUpdate = true;
    }
  }
  // Four 128px linear attenuation maps from the actual rock and prop meshes.
  // Reuse one sampler and the existing stone pass in both camera views.
  const shadow = new T.DataTexture(gunzipSync(shade), 128, 128 * names.length, T.RedFormat);
  shadow.magFilter = T.LinearFilter;
  shadow.minFilter = T.LinearMipmapLinearFilter;
  shadow.generateMipmaps = true;
  shadow.needsUpdate = true;
  scene.add(group);
  function visibilityAt(cameraZ: number) {
    for (const item of items) {
      const distance = cameraZ - item.position.z;
      item.visible = distance > -1 && distance < 27;
    }
  }
  return { visibilityAt, inverse, shadow, revealBonus };
}
