import * as T from 'three';
import { nextTask, workstation, type Pose } from './path';
import { arcade } from './cabinet';
import { glow } from './atmosphere';
import { cylinder, rod, bake, metal, black, sub, physical, paint } from './model';
import { table } from './table';
import { boat } from './boat';
import { terminal } from './terminal';

function lamp(scene: T.Scene, light: T.Vector3, flare: T.Texture, size=1) {
  const stand = sub(scene, light.x, light.y - 0.193*size, light.z);
  stand.scale.setScalar(size);
  const stem = physical('#564136', 0.31, 0.67);
  const brass = physical('#cb834c', 0.34, 0.61);
  for (let j = 0; j < 2; j++) cylinder(stand, stem, 0, 0.055 + j * 0.271, 0, 0.102, 0.045, 0.112, 10);
  const lens = paint(112, 192, (c) => {
    const glass = c.createLinearGradient(0, 0, 0, 192);
    for (const [i, color] of ['#a84113', '#ff932b', '#fff2ac', '#ffdc6d', '#a93d12'].entries())
      glass.addColorStop(i / 4, color);
    c.fillStyle = glass;
    c.fillRect(0, 0, 112, 192);
    c.fillStyle = '#fffbd452';
    for (let x = 0; x < 112; x += 14) c.fillRect(x, 15, 3.7, 161);
  });
  cylinder(stand, new T.MeshBasicMaterial({ map: lens }), 0, 0.193, 0, 0.074, 0.264, 0.077, 16);
  cylinder(stand, stem, 0, 0.023, 0, 0.108, 0.046, 0.129, 16);
  for (const y of [0.049, 0.086, 0.311, 0.352]) cylinder(stand, brass, 0, y, 0, 0.111, 0.011, 0.112, 16);
  cylinder(stand, brass, 0, 0.418, 0, 0.041, 0.018, 0.065, 12);
  cylinder(stand, black, 0, 0.382, 0, 0.052, 0.074, 0.119, 12);
  for (let i = 0; i < 5; i++)
    cylinder(
      stand,
      stem,
      0.081 * Math.cos(i * 1.257),
      0.196,
      0.081 * Math.sin(i * 1.257),
      0.007,
      0.268,
      0.007,
      5,
    );
  rod(
    stand,
    metal,
    [
      [-0.075, 0.364, 0],
      [-0.049, 0.5, 0],
      [0.047, 0.5, 0],
      [0.075, 0.364, 0],
    ],
    0.008,
  );
  glow(stand, flare, '#ff832a', -0.02, 0.19, 0.11, 1.42, 1.42, 0.56);
  glow(stand, flare, '#ffc15b', -0.02, 0.19, 0.11, 0.47, 0.59, 0.53);
  bake(stand);
}
export async function exhibits(scene: T.Scene, sites: T.Vector3[], lanterns: T.Vector3[], flare: T.Texture) {
  const key = new T.DirectionalLight(0xfff3de, 2.16);
  key.position.set(-3.8, 5.6, 4.7);
  scene.add(key);
  const cool = new T.DirectionalLight(0x75cfff, 2.38);
  cool.position.set(-2.7, 1.98, -4.6);
  scene.add(cool);
  const rim = new T.DirectionalLight(0x91baff, 1.41);
  rim.position.set(4, 2, 0.76);
  scene.add(rim);
  scene.add(new T.HemisphereLight(0xbbddff, 0x5187b8, 0.97));
  const l = new T.PointLight(0xff8b43, 2.02, 3.84);
  scene.add(l);
  const fronts = sites.slice(0, 3).map((s, i) => {
    const obj = sub(scene, s.x, s.y, s.z);
    lamp(scene, lanterns[i], flare, i===2 ? .64 : 1);
    if (i === 2) obj.scale.setScalar(workstation.scale);
    return obj;
  });
  const [cabinet,scoreboard,sailing] = await Promise.all([
    arcade(fronts[0], flare), table(fronts[1], flare), boat(scene, flare),
  ]);
  await nextTask();
  const monitor = await terminal(fronts[2], flare);
  const marker = new T.Vector3();
  const dawn = new T.Color(0xffc278);
  const vaulted = new T.Color(0x79ceff);
  function update(p: Pose, t: number) {
    const i = Math.round(p.progress);
    for (const [j, obj] of fronts.entries()) {
      // Retain the next silhouette for the full approach through the tunnel.
      obj.visible = p.progress - j < 0.75 && p.progress - j > -1.87;
      obj.rotation.y = [.157, .065, workstation.yaw][j] + (j === 0 ? p.inspect * p.rotate : 0);
    }
    const sunset = T.MathUtils.smoothstep(p.progress, 2.17, 2.93);
    cool.color.lerpColors(vaulted, dawn, sunset);
    cool.intensity = 2.45 + sunset * 1.75;
    key.intensity = 2.22 - sunset * 0.68;
    sailing(t, p.progress);
    cabinet(p);
    scoreboard(p);
    monitor(p.day,p.week);
    const separation = p.inspect * p.part;
    if (p.focus === 0) marker.set(-1.074 - .48 * separation, 1.66, -.171);
    else if (p.focus === 1) marker.set(-.372, .916+.124*separation, .583+.505*separation);
    else marker.set(.42, 1.827, -.138+.326*separation);
    // Move the practical light only while its intensity is zero.
    l.intensity =
      i === 3 ? 0 : [3.3, 2.24, .29][i] * (1 - T.MathUtils.smoothstep(Math.abs(p.progress - i), 0.25, 0.46));
    if (i < lanterns.length) l.position.copy(lanterns[i]);
  }
  return {
    update,
    machine:fronts[1],
    angle: (i: number) => fronts[i].rotation.y,
    anchor: (v: T.Vector3) => v.copy(marker).applyMatrix4(fronts[0].matrixWorld),
  };
}
