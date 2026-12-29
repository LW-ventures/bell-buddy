import * as THREE from 'three';
import { heatMaterial, ironMaterial } from './heat-material.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { bellGeometry } from './bell-geometry.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TYPES = { Float32Array, Int16Array, Int8Array, Uint8Array, Uint16Array, Uint32Array };
export const GROUPS = ['shoulders', 'chest', 'back', 'arms', 'core', 'legs', 'neutral'];

const cache = new Map();
export function loadFigureData(url) {
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then((r) => r.arrayBuffer()).then((buf) => {
    const size = new DataView(buf).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, size)));
    const get = (k) => { const { type, offset, length } = head.layout[k]; return new TYPES[type](buf, 4 + size + offset, length); };
    const g = new THREE.BufferGeometry();
    // Stored as 16-bit integers over 2 m, unpacked once so that bounds and raycasts work in metres
    const raw = get('position'), pos = new Float32Array((raw.length / 4) * 3);
    for (let i = 0, j = 0; i < raw.length; i += 4) { pos[j++] = (raw[i] / 32767) * 2; pos[j++] = (raw[i + 1] / 32767) * 2; pos[j++] = (raw[i + 2] / 32767) * 2; }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(get('normal'), 4, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(get('skinIndex'), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(get('skinWeight'), 4, true));
    g.setAttribute('heatA', new THREE.BufferAttribute(get('heatA'), 4, true));
    g.setAttribute('heatB', new THREE.BufferAttribute(get('heatB'), 4, true));
    g.setIndex(new THREE.BufferAttribute(get('index'), 1));
    return { geometry: g, head };
    }).catch((e) => { cache.delete(url); throw e; }));
  }
  return cache.get(url);
}

/** Orientation that maps the rest frame (axis a, front f) onto the posed frame (axis a2, front f2). */
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4();
function frame(a, f, a2, f2) {
  const h = V().crossVectors(a, f).normalize(), h2 = V().crossVectors(a2, f2).normalize();
  const ff = V().crossVectors(h, a).normalize(), ff2 = V().crossVectors(h2, a2).normalize();
  m1.makeBasis(a, ff, h); m2.makeBasis(a2, ff2, h2);
  return new THREE.Quaternion().setFromRotationMatrix(m2.multiply(m1.transpose()));
}

export class Figure {
  constructor({ geometry, head }) {
    this.bones = {}; this.rest = {};
    const list = head.bones.map((b) => {
      const bone = new THREE.Bone(); bone.name = b.name;
      this.bones[b.name] = bone; this.rest[b.name] = V(...b.p);
      bone.position.copy(this.rest[b.name]);
      if (b.parent) { bone.position.sub(this.rest[b.parent]); this.bones[b.parent].add(bone); }
      return bone;
    });
    this.group = new THREE.Group();
    this.material = heatMaterial();
    this.mesh = new THREE.SkinnedMesh(geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.add(list[0]);
    this.mesh.bind(new THREE.Skeleton(list));
    this.group.add(this.mesh);
    this.bell = new THREE.Mesh(bellGeometry(48), ironMaterial());
    this.bell.visible = false;
    this.group.add(this.bell);
    this.props = new THREE.Group();
    this.group.add(this.props);
    const d = head.arm.dir;
    this.armDir = { L: V(d[0], d[1], 0), R: V(-d[0], d[1], 0) };
    this.len = { upperArm: 0.29, foreArm: 0.26 + 0.075, thigh: this.rest.thighL.distanceTo(this.rest.shinL), shin: this.rest.shinL.distanceTo(this.rest.footL) };
  }

  /** Frees what the graphics card holds. The cached file data stays, it is uploaded again if this figure comes back. */
  dispose() {
    this.mesh.geometry.dispose(); this.mesh.skeleton.dispose(); this.material.dispose();
    this.bell.geometry.dispose(); this.bell.material.dispose();
    for (const m of this.props.children) m.geometry.dispose();
  }

  setHeat(h) { GROUPS.forEach((g, i) => { this.material.uniforms.uHeat.value[i] = h[g] ?? 0.62; }); this.material.uniforms.uHips.value = h.hips ?? h.legs ?? 0.62; }

  world(name) { return this.bones[name].getWorldPosition(V()).applyMatrix4(this.inv); }

  /** Sets a bone's orientation in figure space. */
  orient(name, q) {
    const p = this.bones[name].parent.getWorldQuaternion(new THREE.Quaternion());
    const root = this.group.getWorldQuaternion(new THREE.Quaternion());
    this.bones[name].quaternion.copy(p.invert().multiply(root).multiply(q));
    this.bones[name].updateMatrixWorld(true);
  }

  /** Two-bone IK. pole = direction the elbow or knee points to. bendFront: the lower segment folds towards the front of the upper one. */
  limb(upper, lower, l1, l2, dirU, dirL, target, pole, bendFront) {
    const o = this.world(upper), to = target.clone().sub(o);
    const dist = Math.min(to.length(), (l1 + l2) * 0.999), dir = to.normalize();
    const c = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), ang = Math.acos(THREE.MathUtils.clamp(c, -1, 1));
    const side = pole.clone().addScaledVector(dir, -pole.dot(dir)).normalize();
    const a1 = dir.clone().multiplyScalar(Math.cos(ang)).addScaledVector(side, Math.sin(ang)).normalize();
    const joint = o.clone().addScaledVector(a1, l1), end = o.clone().addScaledVector(dir, dist), a2 = end.clone().sub(joint).normalize();
    const f = bendFront ? side.clone().negate() : side;
    const h = V().crossVectors(a1, f).normalize();
    this.orient(upper, frame(dirU, V(0, 0, 1), a1, f));
    this.orient(lower, frame(dirL, V(0, 0, 1), a2, V().crossVectors(h, a2)));
    return { joint, end, axis: a2 };
  }

  /**
   * Pose in figure space (metres). Every field is optional.
   * hips: {p:[x,y,z], pitch, yaw, roll}  spine/chest/head: {pitch, yaw, roll} relative, degrees
   * feet: {L|R: {p:[x,y,z] ankle, pitch, yaw, roll, knee:[x,y,z] direction}}
   * hands: {L|R: {p:[x,y,z] centre of the fist, elbow:[x,y,z] direction, palm:[x,y,z] direction the grip axis points to}}
   * props: [{type: 'bar'|'box', p:[x,y,z], size:[w,h,d]}] equipment that stays cold
   * bell: {p, dir (from grip to body), axis (along the handle), size}
   */
  pose(k) {
    this.group.updateMatrixWorld(true);
    this.inv = this.group.matrixWorld.clone().invert();
    const eul = (e = {}) => new THREE.Quaternion().setFromEuler(new THREE.Euler(...[e.pitch ?? 0, e.yaw ?? 0, e.roll ?? 0].map(THREE.MathUtils.degToRad), 'YXZ'));
    const b = this.bones;
    b.hips.position.copy(k.hips?.p ? V(...k.hips.p) : this.rest.hips);
    b.hips.quaternion.copy(eul(k.hips));
    for (const n of ['spine', 'chest', 'neck', 'head']) b[n].quaternion.copy(eul(k[n]));
    for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; b['clav' + s].quaternion.copy(eul({ roll: (k.clav?.[s]?.up ?? 0) * m, yaw: -(k.clav?.[s]?.forward ?? 0) * m })); }
    this.mesh.updateMatrixWorld(true);
    for (const s of ['L', 'R']) {
      const m = s === 'L' ? 1 : -1, foot = k.feet?.[s] ?? { p: [0.125 * m, 0.085, -0.018] };
      const thighDir = this.rest['shin' + s].clone().sub(this.rest['thigh' + s]).normalize(), shinDir = this.rest['foot' + s].clone().sub(this.rest['shin' + s]).normalize();
      this.limb('thigh' + s, 'shin' + s, this.len.thigh, this.len.shin, thighDir, shinDir, V(...foot.p), V(...(foot.knee ?? [0.12 * m, 0, 1])), false);
      this.orient('foot' + s, eul({ pitch: foot.pitch ?? 0, yaw: (foot.yaw ?? 8) * m, roll: foot.roll ?? 0 }));
      const hand = k.hands?.[s] ?? { p: [0.3 * m, 0.83, 0.03], elbow: [0.4 * m, 0, -1] };
      const r = this.limb('upperArm' + s, 'foreArm' + s, this.len.upperArm, this.len.foreArm, this.armDir[s], this.armDir[s], V(...hand.p), V(...hand.elbow), true);
      if (hand.palm) { const ax = hand.along ? V(...hand.along).normalize() : r.axis; this.orient('hand' + s, frame(this.armDir[s], V(0, 0, 1), ax, V(...hand.palm))); }
      else b['hand' + s].quaternion.identity();
    }
    const key = JSON.stringify(k.props ?? []);
    if (key !== this.propKey) {
      this.propKey = key; for (const m of this.props.children) m.geometry.dispose(); this.props.clear();
      for (const o of k.props ?? []) {
        const g = o.type === 'bar' ? new THREE.CapsuleGeometry(o.size[1] / 2, o.size[0], 6, 20).rotateZ(Math.PI / 2) : new RoundedBoxGeometry(...o.size, 4, 0.02);
        const mesh = new THREE.Mesh(g, this.bell.material); mesh.position.set(...o.p); this.props.add(mesh);
      }
    }
    this.bell.visible = !!k.bell;
    if (k.bell) {
      const y = V(...k.bell.dir).normalize().negate(), x = V(...k.bell.axis), z = V().crossVectors(x, y).normalize();
      x.crossVectors(y, z);
      const size = k.bell.size ?? 0.105;
      this.bell.quaternion.setFromRotationMatrix(m1.makeBasis(x, y, z));
      this.bell.scale.setScalar(size);
      this.bell.position.set(...k.bell.p).addScaledVector(y, -1.6 * size);
    }
  }
}

/** Places the camera so that the movement fills the free area above the glass panel. w, h, top, bottom in CSS pixels. */
export function fitCamera(cam, meta, w, h, top, bottom, zoom = 1) {
  const [x, y, z] = meta.at, unit = Math.max(meta.size[0] / (w - 24), meta.size[1] / (bottom - top)) / zoom;
  const dist = (unit * h) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))), a = THREE.MathUtils.degToRad(meta.yaw);
  const cy = y - (h / 2 - (top + bottom) / 2) * unit;
  cam.aspect = w / h; cam.updateProjectionMatrix();
  cam.position.set(x + Math.sin(a) * dist, cy + 0.024 * dist, z + Math.cos(a) * dist); cam.lookAt(x, cy, z);
}
