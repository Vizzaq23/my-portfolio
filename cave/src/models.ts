import * as T from 'three';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { nextTask } from './path';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import retroPie from './models/RetroPie.gz';
import pioneers from './models/Pioneers.gz';
import sunny from './models/Sunny.gz';
import keepsakes from './models/Keepsakes.gz';
import desk from './models/Desk.gz';

// Embedded for the downloadable review: file:// has no cross-origin GLB requests.
// Keep the independently validated source files unchanged after decompression.
const payload = { retroPie, pioneers, sunny, keepsakes, desk };
export async function model(name: keyof typeof payload) {
  // Schedule each small embedded asset separately so input can run between
  // decodes. Three's bundled inflater also works without native gzip streams.
  await nextTask();
  const bytes = gunzipSync(payload[name]).buffer;
  const gltf = await new GLTFLoader().parseAsync(bytes, '');
  gltf.scene.traverse((node) => {
    if (!(node instanceof T.Mesh)) return;
    const m = node.material as T.MeshStandardMaterial;
    if (m.map) m.map.anisotropy = 4;
    if (m.name === 'Menu LCD' || m.name === 'RetroPie etch') {
      node.material = new T.MeshBasicMaterial({map:m.map});
      m.dispose();
    } else if (m.name === 'Clear acrylic') {
      m.depthWrite = false;
      m.forceSinglePass = true;
    } else {
      m.userData.brushed = m.name === 'Brushed rail' || m.name === 'Chrome legs';
      m.userData.canvas = m.name.endsWith('sailcloth');
    }
  });
  return gltf;
}

export function part(group: T.Object3D, name: string) {
  const node = group.getObjectByName(name);
  if (!node) throw new Error('Missing Blender pivot ' + name);
  return node;
}
