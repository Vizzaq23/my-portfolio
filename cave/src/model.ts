import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export type Paint = T.Material | string;
export type Parent = T.Object3D;
export const PI = Math.PI;
export const metal = '#a3acbc',
  black = '#080a13',
  rubber = '#192031',
  ink = '#19243d',
  gold = '#ffab48',
  red = '#ed4435';
export function sub(parent: Parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
export function physical(color: string, roughness = 0.44, metalness = 0.24) {
  if (color === metal) return new T.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.81 });
  if (color === rubber || color === black)
    return new T.MeshStandardMaterial({ color, roughness: 0.66, metalness: 0.036 });
  if (color === ink) return new T.MeshStandardMaterial({ color, roughness: 0.37, metalness: 0.16 });
  return new T.MeshStandardMaterial({ color, roughness, metalness });
}
export const bulb = (c: string) => new T.MeshBasicMaterial({ color: c });
export function add(p: Parent, geometry: T.BufferGeometry, m: Paint, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, typeof m === 'string' ? physical(m) : m);
  mesh.position.set(x, y, z);
  p.add(mesh);
  return mesh;
}
export function block(
  p: Parent,
  m: Paint,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  r = 0,
) {
  return add(p, r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d), m, x, y, z);
}
export function cylinder(
  p: Parent,
  m: Paint,
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  r2 = r,
  n = 20,
) {
  return add(p, new T.CylinderGeometry(r, r2, h, n), m, x, y, z);
}
export function ball(p: Parent, m: Paint, x: number, y: number, z: number, r: number) {
  return add(p, new T.SphereGeometry(r, 18, 12), m, x, y, z);
}
export function rod(p: Parent, m: Paint, line: number[][], r: number) {
  const curve = new T.CatmullRomCurve3(line.map(([x, y, z]) => new T.Vector3(x, y, z)));
  return add(p, new T.TubeGeometry(curve, line.length * 4, r, 6, false), m);
}
export function label(p: Parent, map: T.Texture, x: number, y: number, z: number, w: number, h: number) {
  const m = new T.MeshBasicMaterial({ map, transparent: false });
  return add(p, new T.PlaneGeometry(w, h), m, x, y, z);
}
export function paint(w: number, h: number, fn: (c: CanvasRenderingContext2D) => void, pixel = false) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  fn(ctx);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  if (pixel) tex.magFilter = T.NearestFilter;
  return tex;
}
// Batch static parts in local space. Hinges, displays and controls are separate groups.
export function bake(group: T.Group) {
  const byPaint = new Map<string, { mat: T.Material; items: T.BufferGeometry[] }>();
  for (const child of [...group.children]) {
    if (!(child instanceof T.Mesh) || Array.isArray(child.material) || child.material.map) continue;
    const mat = child.material;
    const key = [
      mat.type,
      mat.color.getHexString(),
      mat.roughness,
      mat.metalness,
      mat.side,
      mat.vertexColors,
      mat.emissive?.getHexString(),
    ].join('-');
    if (!byPaint.has(key)) byPaint.set(key, { mat, items: [] });
    const v = byPaint.get(key)!;
    child.updateMatrix();
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry;
    g.applyMatrix4(child.matrix);
    v.items.push(g);
    if (mat !== v.mat) mat.dispose();
    group.remove(child);
  }
  for (const { mat, items } of byPaint.values()) {
    const geom = mergeGeometries(items);
    add(group, geom, mat);
    for (const item of items) item.dispose();
  }
}
