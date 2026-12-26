import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Kettlebell with body radius 1: flat-based sphere plus handle, merged into one geometry. */
export function bellGeometry(detail = 64) {
  const pts = [new THREE.Vector2(0.0001, -0.86)];
  for (let i = 0; i <= 40; i++) {
    const t = -1.03 + (i / 40) * (Math.PI / 2 + 1.03);
    pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(t)), Math.sin(t)));
  }
  const body = new THREE.LatheGeometry(pts, detail);
  const v = (x, y) => new THREE.Vector3(x, y, 0);
  const curve = new THREE.CatmullRomCurve3([v(-0.58, 0.55), v(-0.72, 1.0), v(-0.66, 1.4), v(-0.4, 1.58), v(0, 1.61), v(0.4, 1.58), v(0.66, 1.4), v(0.72, 1.0), v(0.58, 0.55)]);
  const handle = new THREE.TubeGeometry(curve, detail, 0.18, 20);
  // The handle samples one plain spot of the texture, away from the number
  const uv = handle.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5, 0.02);
  return mergeGeometries([body, handle]);
}
