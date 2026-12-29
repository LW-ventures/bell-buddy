// Bell Buddy, three designs on one skeleton. Units: radius of the bell body = 1, face looks along +z.
import * as THREE from 'three';
import { rampGLSL } from '../../src/figure/heat-material.js';
import { bellGeometry } from '../../src/figure/bell-geometry.js';

const V = (a) => new THREE.Vector3(...a);
const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const STYLES = {
  glut: { id: 0, height: 0.86, root: [0.93, 0.05, 0.1], rest: [[1.32, -0.2, 0.35], [1.3, 0.1, 0.2]], sign: 'cheer' },
  gummi: { id: 1, height: 1.62, root: [0.92, 0.1, 0.05], rest: [[1.28, -0.55, 0.25], [1.5, 0.05, 0]], arm: 0.085, leg: 0.095, sign: 'wave' },
  griff: { id: 2, height: 1.06, root: [0.58, 0.55, 0], rest: [[1.3, -0.3, 0.25], [1.62, 0.75, 0]], arm: 0.18, leg: 0.17, sign: 'flex' },
};
// Hand and elbow per posture for the +x side, mirrored for the other
const POSES = {
  cheer: [[1.25, 1.6, 0.05], [1.7, 0.5, 0]],
  wave: [[1.45, 1.15, 0.2], [1.6, 0, 0.1]],
  flex: [[1.02, 1.42, 0.1], [2.35, 0.35, 0]],
  hips: [[0.98, -0.3, 0.45], [1.85, 0.15, 0]],
};
// Half of the real handle, so that closed arms are the handle
const HANDLE = [[0.58, 0.55, 0], [0.72, 1, 0], [0.66, 1.4, 0], [0.4, 1.58, 0], [0, 1.61, 0]];

const vertex = `varying vec3 vN, vV, vP; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalMatrix*normal; vV = -mv.xyz; vP = position; gl_Position = projectionMatrix*mv; }`;
const skin = `
  uniform float uAlive, uStyle, uGlow; varying vec3 vN, vV, vP; ${rampGLSL}
  const vec3 CREAM = vec3(1., .95, .82), NIGHT = vec3(.055, .016, .13);
  vec3 iron(vec3 n, float f){
    // The same cold iron as the training bell, a little brighter while he is awake
    float rim = pow(1.-f, 2.2), spec = pow(max(dot(n, normalize(vec3(-.4,.8,.45))), 0.), 6.);
    float cold = .02 + .24*rim + .05*spec;
    float awake = .1 + .3*rim + .13*spec + .05*max(n.y, 0.);
    float t = mix(cold, awake, uAlive);
    if (uStyle == 1.) t = mix(cold, .4 + .13*pow(f, .8) + .1*max(n.y, 0.) + .09*spec, uAlive);
    return ramp(t);
  }`;
const bodyFragment = `${skin}
  uniform float uBlink, uJoy, uSmile, uOpen, uBrow; uniform vec2 uLook;
  float ell(vec2 p, vec2 r){ return (length(p/r) - 1.) * min(r.x, r.y); }
  float fill(float d){ float w = fwidth(d); return 1. - smoothstep(-w, w, d); }
  float arc(vec2 p, float half_, float bend, float th){ float x = clamp(p.x, -half_, half_); return length(p - vec2(x, bend*x*x/(half_*half_))) - th; }
  void main(){
    vec3 n = normalize(vN); float f = clamp(dot(n, normalize(vV)), 0., 1.);
    vec3 c = iron(n, f);
    if (vP.z > 0. && uAlive > 0. && vP.y < .95) {
      vec2 p = vec2(atan(vP.x, vP.z), asin(clamp(vP.y, -1., 1.)));
      vec2 q = vec2(abs(p.x), p.y);
      float a = smoothstep(.0, .5, uAlive), side = sign(p.x), open = max(.06, uBlink);
      vec2 es, ec, mc; float mw;
      if (uStyle == 0.) { es = vec2(.1, .19); ec = vec2(.29, .12); mc = vec2(0., -.2); mw = .15; }
      else if (uStyle == 1.) { es = vec2(.2, .27); ec = vec2(.215, .2); mc = vec2(0., -.3); mw = .27; }
      else { es = vec2(.165, .19); ec = vec2(.225, .1); mc = vec2(.03, -.27); mw = .2; }
      float eye = mix(ell(q - ec, vec2(es.x, es.y*open)), arc(q - ec - vec2(0., .05), es.x, -.11, .038), step(.5, uJoy));
      // Mouth: a line that opens into a half round
      vec2 m = p - mc;
      if (uStyle == 2.) m.y -= .16*m.x;
      float line = arc(m, mw, .1*uSmile, uStyle == 0. ? .036 : .03);
      float gap = max(ell(m - vec2(0., .05), vec2(mw*1.05, .08 + .3*uOpen)), m.y - .05) - .02;
      float mouth = uOpen > .04 ? gap : line;
      if (uStyle == 0.) {
        float d = min(eye, mouth);
        c += ramp(.62) * .5 * exp(-max(d, 0.)*9.) * a;
        c = mix(c, ramp(.82 + .2*smoothstep(0., -.07, d)), fill(d)*a);
      } else {
        float white = fill(eye)*a;
        vec2 look = uLook*vec2(.06, .07);
        vec2 pp = vec2(p.x - side*ec.x, p.y - ec.y) - look + vec2(side*.03, 0.);
        float pr = uStyle == 1. ? .105 : .085;
        vec3 e = mix(CREAM, NIGHT, fill(ell(pp, vec2(pr, pr*1.15))));
        e = mix(e, CREAM, fill(length(pp - vec2(-.035, .045)) - .028));
        c = mix(c, uJoy > .5 ? (uStyle == 1. ? NIGHT : CREAM) : e, white);
        if (uStyle == 2.) {
          // Heavy lids and glowing brows, both follow uBrow
          float slope = q.y - ec.y - mix(.07, .16, uBrow) - (q.x - ec.x)*mix(.35, -.15, uBrow);
          c = mix(c, iron(n, f), smoothstep(-.012, .012, slope)*white*step(uJoy, .5));
          vec2 b = q - ec - vec2(.01, mix(.21, .33, uBrow)); b.y -= b.x*mix(.35, -.15, uBrow);
          c = mix(c, ramp(.76), fill(arc(b, .15, -.02, .045))*a);
        }
        vec3 lip = uStyle == 1. ? NIGHT : CREAM;
        vec3 inside = mix(NIGHT, ramp(.58), fill(ell(m - vec2(0., -.05 - .3*uOpen), vec2(mw*.7, .13))));
        if (uOpen > .04) { c = mix(c, uStyle == 1. ? NIGHT : CREAM, fill(gap - .025)*a); c = mix(c, inside, fill(gap)*a); }
        else c = mix(c, lip, fill(mouth)*a);
      }
    }
    gl_FragColor = vec4(c, 1.);
  }`;
const limbFragment = `${skin} uniform float uPart; void main(){ vec3 n = normalize(vN); float f = clamp(dot(n, normalize(vV)), 0., 1.);
  vec3 c = iron(n, f);
  if (uPart == 1.) c = mix(c, mix(ramp(.72), CREAM, smoothstep(.05, .75, f*.6 + .5*max(n.y,0.))), uAlive);
  if (uPart == 2.) c = mix(c, ramp(.6 + .3*pow(f, 1.5)), uAlive);
  gl_FragColor = vec4(c, 1.); }`;

/** A round tube through changing points, with closed round ends. */
class Tube {
  constructor(radius, material, seg = 22, sides = 14, cap = 5) {
    Object.assign(this, { radius, seg, sides, cap, rings: seg + 1 + 2 * cap });
    const g = this.geometry = new THREE.BufferGeometry(), n = this.rings * (sides + 1), idx = [];
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    for (let i = 0; i < this.rings - 1; i++) for (let j = 0; j < sides; j++) { const a = i * (sides + 1) + j, b = a + sides + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false;
    material.side = THREE.DoubleSide;
  }
  set(points) {
    const curve = new THREE.CatmullRomCurve3(points), P = this.geometry.attributes.position, N = this.geometry.attributes.normal;
    const side = new THREE.Vector3(0, 0, 1), up = new THREE.Vector3(), p = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3();
    let k = 0;
    for (let i = 0; i < this.rings; i++) {
      const c = i < this.cap ? (i - this.cap) / this.cap : i > this.cap + this.seg ? (i - this.cap - this.seg) / this.cap : 0;
      const u = Math.min(1, Math.max(0, (i - this.cap) / this.seg)), r = this.radius * Math.sqrt(1 - c * c);
      curve.getPoint(u, p); curve.getTangent(u, t);
      side.addScaledVector(t, -side.dot(t)).normalize(); up.crossVectors(t, side);
      for (let j = 0; j <= this.sides; j++, k++) {
        const a = (j / this.sides) * Math.PI * 2;
        n.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
        P.setXYZ(k, p.x + n.x * r + t.x * c * this.radius, p.y + n.y * r + t.y * c * this.radius, p.z + n.z * r + t.z * c * this.radius);
        const m = Math.sqrt(1 - c * c); N.setXYZ(k, n.x * m + t.x * c, n.y * m + t.y * c, n.z * m + t.z * c);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
}

const ball = (sx, sy, sz) => new THREE.SphereGeometry(1, 32, 24).scale(sx, sy, sz);

export class Buddy {
  constructor(name) {
    const s = this.style = STYLES[name]; this.name = name;
    this.shared = { uAlive: { value: 1 }, uStyle: { value: s.id }, uGlow: { value: 0 } };
    this.face = { uBlink: { value: 1 }, uJoy: { value: 0 }, uSmile: { value: 1 }, uOpen: { value: 0 }, uBrow: { value: 0 }, uLook: { value: new THREE.Vector2() } };
    const material = (fragmentShader, extra) => new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms: { ...this.shared, ...extra } });
    const limb = (part) => material(limbFragment, { uPart: { value: part } });
    this.group = new THREE.Group(); this.torso = new THREE.Group(); this.group.add(this.torso);
    let body = bellGeometry(96);
    if (name === 'griff') {
      // Without its handle, the arms take that place
      const pts = [new THREE.Vector2(0.0001, -0.86)];
      for (let i = 0; i <= 40; i++) { const t = -1.03 + (i / 40) * (Math.PI / 2 + 1.03); pts.push(new THREE.Vector2(Math.max(0.0001, Math.cos(t)), Math.sin(t))); }
      body = new THREE.LatheGeometry(pts, 96);
    }
    this.torso.add(new THREE.Mesh(body, material(bodyFragment, this.face)));
    this.sides = [1, -1].map((m) => {
      const o = { m };
      if (s.arm) { o.arm = new Tube(s.arm, limb(0)); this.torso.add(o.arm.mesh); }
      const glove = { glut: ball(0.27, 0.25, 0.22), gummi: ball(0.25, 0.25, 0.2), griff: ball(0.27, 0.25, 0.25) }[name];
      o.hand = new THREE.Group(); o.hand.add(new THREE.Mesh(glove, limb({ glut: 0, gummi: 1, griff: 0 }[name])));
      if (name !== 'griff') { const thumb = new THREE.Mesh(ball(0.1, 0.16, 0.1), o.hand.children[0].material); thumb.position.set(-0.18 * m, 0.14, 0.05); thumb.rotation.z = 0.5 * m; o.hand.add(thumb); }
      this.torso.add(o.hand);
      if (s.leg) {
        o.leg = new Tube(s.leg, limb(0), 14); this.torso.add(o.leg.mesh);
        o.foot = new THREE.Mesh(name === 'gummi' ? ball(0.24, 0.17, 0.36) : ball(0.27, 0.16, 0.33), limb(name === 'gummi' ? 1 : 0)); this.torso.add(o.foot);
      }
      return o;
    });
    this.time = 0; this.nextBlink = 1.6; this.blink = 1;
    this.now = { hands: this.sides.map(() => s.rest.map(V)), run: 0, close: 0, joy: 0, smile: 1, open: 0, brow: 0, lx: 0, ly: 0, yaw: 0, squash: 0, lift: 0 };
    this.want = { pose: 'rest', run: 0, close: 0, joy: 0, smile: 1, talk: false, brow: 0, lx: 0, ly: 0, yaw: 0, squash: 0, lift: 0 };
    this.update(0);
  }

  update(dt) {
    const s = this.style, n = this.now, w = this.want; this.time += dt;
    const T = this.time, k = 1 - Math.exp(-13 * dt), quick = 1 - Math.exp(-26 * dt);
    for (const key of ['run', 'smile', 'brow', 'lx', 'ly', 'yaw']) n[key] = mix(n[key], w[key], k);
    n.squash = mix(n.squash, w.squash, quick); n.close = w.close; n.lift = w.lift; n.joy = w.joy;
    n.open = mix(n.open, w.talk ? 0.22 + 0.55 * Math.abs(Math.sin(T * 9.1) * Math.sin(T * 5.3 + 1)) : w.joy && w.pose !== 'rest' ? 0.7 : 0, quick);
    if (T > this.nextBlink) this.nextBlink = T + 2.4 + 1.9 * Math.abs(Math.sin(T * 7));
    const until = this.nextBlink - T, blink = until < 0.14 ? Math.abs(until - 0.07) / 0.07 : 1;

    const alive = 1 - smooth(0.45, 0.95, n.close), fold = smooth(0, 1, n.close);
    this.shared.uAlive.value = alive;
    const F = this.face; F.uBlink.value = blink; F.uJoy.value = n.joy; F.uSmile.value = n.smile; F.uOpen.value = n.open; F.uBrow.value = n.brow; F.uLook.value.set(n.lx, n.ly);

    // Gait: he walks when he has legs and hops when he has none
    const ph = T * (s.id === 1 ? 13 : 16), breathe = Math.sin(T * 2.4) * 0.018 * (1 - n.run);
    const hop = s.leg ? Math.abs(Math.sin(ph)) * 0.1 : Math.abs(Math.sin(T * 8.5)) * 0.62;
    const press = s.leg ? 0 : Math.pow(1 - Math.abs(Math.sin(T * 8.5)), 3) * 0.16;
    const squash = n.squash + press * n.run + breathe, awake = 1 - fold;
    const up = (s.height * (1 - 0.75 * n.squash) + hop * n.run) * awake + n.lift;
    this.torso.position.y = up;
    this.torso.scale.set(1 + squash * 0.55, 1 - squash, 1 + squash * 0.55);
    this.torso.rotation.set(0.2 * n.run * awake, THREE.MathUtils.degToRad(n.yaw) * awake, (s.leg ? Math.sin(ph) * 0.09 * n.run : 0) + (w.pose === 'cheer' ? Math.sin(T * 9) * 0.05 : 0));

    this.sides.forEach((o, i) => {
      const { m } = o, target = (w.pose === 'wave' && m === 1 ? s.rest : POSES[w.pose] ?? s.rest).map(V);
      if (w.pose === 'wave' && m === -1) { target[0].x += Math.sin(T * 11) * 0.24; }
      if (w.pose === 'flex') target[0].y += Math.sin(T * 8) * 0.07;
      if (w.pose === 'cheer') target[0].y += Math.sin(T * 10 + m) * 0.12;
      n.hands[i].forEach((v, j) => v.lerp(target[j], k));
      const [hand, elbow] = n.hands[i].map((v) => v.clone());
      hand.z += Math.sin(ph + (m > 0 ? 0 : Math.PI)) * 0.55 * n.run;
      hand.y += breathe * 2 + (s.leg ? 0.25 * n.run : 0);
      const root = V(s.root), pts = [0, 0.25, 0.5, 0.75, 1].map((u) => root.clone().multiplyScalar((1 - u) ** 2).addScaledVector(elbow, 2 * u * (1 - u)).addScaledVector(hand, u * u));
      const goal = this.name === 'griff' ? HANDLE.map(V) : pts.map(() => root.clone().multiplyScalar(0.8));
      pts.forEach((p, j) => { p.lerp(goal[j], fold); p.x *= m; });
      if (o.arm) { o.arm.set(pts); o.arm.mesh.visible = this.name === 'griff' || fold < 0.98; }
      o.hand.position.copy(pts[4]); o.hand.scale.setScalar(Math.max(0.001, this.name === 'griff' ? mix(1, 0.6, fold) : 1 - fold)); o.hand.visible = fold < 0.98;
      if (o.leg) {
        const step = ph + (m > 0 ? Math.PI : 0), hip = new THREE.Vector3(0.36 * m, -0.7, 0);
        const ground = (-up + 0.15) / (1 - squash);
        const foot = new THREE.Vector3((s.id === 1 ? 0.42 : 0.44) * m, (n.lift > 0.02 ? -s.height + 0.15 : ground) + Math.max(0, Math.cos(step)) * 0.34 * n.run, 0.12 + Math.sin(step) * (s.id === 1 ? 0.62 : 0.4) * n.run);
        foot.lerp(hip, fold);
        const ankle = foot.clone().add(new THREE.Vector3(0, 0.05, -0.1 * awake)), knee = hip.clone().lerp(ankle, 0.5).add(new THREE.Vector3(0.05 * m, 0, 0.24 * n.run + 0.5 * n.squash));
        o.leg.set([hip, knee, ankle]); o.foot.position.copy(foot); o.foot.rotation.x = -Math.sin(step) * 0.35 * n.run; o.foot.rotation.y = 0.22 * m;
        o.foot.scale.setScalar(Math.max(0.001, 1 - fold)); o.leg.mesh.visible = o.foot.visible = fold < 0.98;
      }
    });
  }
}
