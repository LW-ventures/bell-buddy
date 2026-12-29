// Bell Buddy: the training bell with a glowing face and floating hands. Units: radius of the bell body = 1, the face looks along +z.
// Chosen from the drafts in design/buddy ("Glut").
import * as THREE from 'three';
import { rampGLSL } from './heat-material.js';
import { bellGeometry } from './bell-geometry.js';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

type Gesture = 'rest' | 'wave' | 'cheer';
// Hand positions for his left side, mirrored for the other
const HANDS: Record<Gesture, [number, number, number]> = { rest: [1.32, -0.2, 0.35], wave: [1.45, 1.05, 0.25], cheer: [1.25, 1.6, 0.05] };

const vertexShader = 'varying vec3 vN, vV, vP; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalMatrix*normal; vV = -mv.xyz; vP = position; gl_Position = projectionMatrix*mv; }';
const skin = `
  uniform float uAlive; varying vec3 vN, vV, vP; ${rampGLSL}
  // The same cold iron as the training bell, a little brighter while he is awake
  vec3 iron(){
    vec3 n = normalize(vN); float f = clamp(dot(n, normalize(vV)), 0., 1.);
    float rim = pow(1.-f, 2.2), spec = pow(max(dot(n, normalize(vec3(-.4,.8,.45))), 0.), 6.);
    return ramp(mix(.02 + .24*rim + .05*spec, .1 + .3*rim + .13*spec + .05*max(n.y, 0.), uAlive));
  }`;
const bodyShader = `${skin}
  uniform float uBlink, uJoy, uOpen; uniform vec2 uLook;
  float ell(vec2 p, vec2 r){ return (length(p/r) - 1.) * min(r.x, r.y); }
  float arc(vec2 p, float w, float bend, float th){ float x = clamp(p.x, -w, w); return length(p - vec2(x, bend*x*x/(w*w))) - th; }
  void main(){
    vec3 c = iron();
    if (vP.z > 0. && uAlive > 0. && vP.y < .95) {
      // The face is drawn on the ball in angles, so it stays sharp at every size
      vec2 p = vec2(atan(vP.x, vP.z), asin(clamp(vP.y, -1., 1.))) - uLook*vec2(.07, .06);
      vec2 q = vec2(abs(p.x), p.y) - vec2(.29, .12), m = p - vec2(0., -.2);
      float eye = uJoy > .5 ? arc(q - vec2(0., .05), .1, -.11, .038) : ell(q, vec2(.1, .19*max(.06, uBlink)));
      float mouth = uOpen > .04 ? max(ell(m - vec2(0., .05), vec2(.158, .08 + .3*uOpen)), m.y - .05) - .02 : arc(m, .15, .1, .036);
      float d = min(eye, mouth), a = smoothstep(0., .5, uAlive), w = fwidth(d);
      c += ramp(.62) * .5 * exp(-max(d, 0.)*9.) * a;
      c = mix(c, ramp(.82 + .2*smoothstep(0., -.07, d)), (1. - smoothstep(-w, w, d))*a);
    }
    gl_FragColor = vec4(c, 1.);
  }`;

export class Buddy {
  readonly group = new THREE.Group();
  /** what he does right now; close folds him back into a plain bell */
  readonly want = { gesture: 'rest' as Gesture, run: 0, close: 0, joy: false, talk: false, lookX: 0, lookY: 0, yaw: 0, squash: 0, lift: 0 };
  private readonly torso = new THREE.Group();
  private readonly hands: THREE.Group[];
  private readonly at: THREE.Vector3[];
  private readonly uniforms = { uAlive: { value: 1 }, uBlink: { value: 1 }, uJoy: { value: 0 }, uOpen: { value: 0 }, uLook: { value: new THREE.Vector2() } };
  private now = { run: 0, yaw: 0, squash: 0, open: 0, lookX: 0, lookY: 0 };
  private time = 0;
  private nextBlink = 1.6;

  constructor() {
    const material = (fragmentShader: string) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: this.uniforms });
    const metal = material(`${skin} void main(){ gl_FragColor = vec4(iron(), 1.); }`);
    const palm = new THREE.SphereGeometry(1, 24, 18).scale(0.27, 0.25, 0.22), thumb = new THREE.SphereGeometry(1, 16, 12).scale(0.1, 0.16, 0.1);
    this.torso.add(new THREE.Mesh(bellGeometry(64), material(bodyShader)));
    this.hands = [1, -1].map((m) => {
      const hand = new THREE.Group(), finger = new THREE.Mesh(thumb, metal);
      finger.position.set(-0.18 * m, 0.14, 0.05); finger.rotation.z = 0.5 * m;
      hand.add(new THREE.Mesh(palm, metal), finger);
      this.torso.add(hand);
      return hand;
    });
    this.at = this.hands.map(() => new THREE.Vector3(...HANDS.rest));
    this.group.add(this.torso);
    this.group.visible = false;
  }

  /** snap: takes the posture at once, for reduced motion */
  update(dt: number, snap = false) {
    const w = this.want, n = this.now;
    if (!snap) this.time += dt;
    const t = this.time, k = snap ? 1 : 1 - Math.exp(-13 * dt), quick = snap ? 1 : 1 - Math.exp(-26 * dt);
    n.run = mix(n.run, w.run, k); n.yaw = mix(n.yaw, w.yaw, k); n.lookX = mix(n.lookX, w.lookX, k); n.lookY = mix(n.lookY, w.lookY, k);
    n.squash = mix(n.squash, w.squash, quick);
    n.open = mix(n.open, w.talk ? 0.22 + 0.55 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 5.3 + 1)) : w.joy && w.gesture === 'cheer' ? 0.7 : 0, quick);
    if (t > this.nextBlink) this.nextBlink = t + 2.4 + 1.9 * Math.abs(Math.sin(t * 7));
    const until = this.nextBlink - t, fold = smooth(0, 1, w.close), awake = 1 - fold, u = this.uniforms;
    u.uAlive.value = 1 - smooth(0.45, 0.95, w.close);
    u.uBlink.value = !snap && until < 0.14 ? Math.abs(until - 0.07) / 0.07 : 1;
    u.uJoy.value = w.joy ? 1 : 0; u.uOpen.value = n.open; u.uLook.value.set(n.lookX, n.lookY);

    // No legs: he hops, and lands a little flatter each time
    const hop = Math.abs(Math.sin(t * 8.5)), breathe = Math.sin(t * 2.4) * 0.018 * (1 - n.run);
    const squash = (n.squash + Math.pow(1 - hop, 3) * 0.16 * n.run + breathe) * awake;
    this.torso.position.y = (0.86 * (1 - squash) + hop * 0.62 * n.run) * awake + w.lift;
    this.torso.scale.set(1 + squash * 0.55, 1 - squash, 1 + squash * 0.55);
    this.torso.rotation.set(0.2 * n.run * awake, THREE.MathUtils.degToRad(n.yaw) * awake, 0);
    this.hands.forEach((hand, i) => {
      const m = i ? -1 : 1, goal = new THREE.Vector3(...HANDS[w.gesture === 'wave' && m === 1 ? 'rest' : w.gesture]);
      if (w.gesture === 'wave' && m === -1) goal.x += Math.sin(t * 11) * 0.24;
      if (w.gesture === 'cheer') goal.y += Math.sin(t * 10 + m) * 0.12;
      const p = this.at[i].lerp(goal, k), swing = Math.sin(t * 16 + (m > 0 ? 0 : Math.PI)) * 0.4 * n.run;
      hand.position.set(mix(p.x, 0.75, fold) * m, mix(p.y + breathe * 2, 0, fold), mix(p.z + swing, 0, fold));
      hand.scale.setScalar(Math.max(0.001, awake)); hand.visible = fold < 0.98;
    });
  }
}
