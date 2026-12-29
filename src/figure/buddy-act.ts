// His appearances: hopping in and jumping into the hand, or out of the hand and onto the panel.
import * as THREE from 'three';
import { Buddy, smooth } from './buddy';

/** enter: once a day on the start screen. guide: the same, but he stays for the tour. pause, done: out of the hand. */
export type Act = 'enter' | 'guide' | 'pause' | 'done';
export interface Place { bell: THREE.Object3D; camera: THREE.PerspectiveCamera; yaw: number; w: number; h: number; /** size of the type compared to a phone */ unit: number; edge: number; /** the figure holds a bell in this picture */ held: boolean; calm: boolean }

const DEPTH = 0.45, RADIUS = 34;
export const ENTER = { run: 1.2, talk: [1.3, 3.1], jump: [3.35, 4] };
const OUT = { jump: [0.45, 1], talk: [1.1, 2.9], still: 5.5 };
const BACK = 0.34;
const part = (t: number, [a, b]: number[]) => Math.min(1, Math.max(0, (t - a) / (b - a)));

export class BuddyAct {
  readonly buddy = new Buddy();
  private act: Act | null = null;
  private t = 0;
  /** seconds since he was sent away, null while he may stay */
  private leaving: number | null = null;
  private readonly ray = new THREE.Raycaster();
  private readonly plane = new THREE.Plane();

  /** How far the hand gives way under the arriving weight, in metres. */
  get give() { const t = this.t - ENTER.jump[1]; return this.act === 'enter' && t > 0 && t < 1 ? 0.035 * Math.exp(-6 * t) * Math.sin(t * 15) : 0; }

  /** Gone at once, without a jump */
  stop() { this.act = null; this.buddy.group.visible = false; }

  get busy() { return this.buddy.group.visible; }
  /** He has started to speak. */
  get speaking() { return this.act !== null && this.leaving === null && this.t >= (this.act === 'enter' || this.act === 'guide' ? ENTER : OUT).talk[0]; }

  /** Call after the figure has its pose and the camera its place. Draws him instead of the bell while he is awake. */
  update(dt: number, wish: Act | null, place: Place) {
    const { bell, calm } = place, group = this.buddy.group;
    if (wish && (wish !== this.act || this.leaving !== null)) { this.act = wish; this.t = 0; this.leaving = null; }
    else if (!wish && this.act && this.leaving === null) {
      // Only from the panel is there a way back, everything else just ends
      if (calm || this.act === 'enter' || this.t < (this.act === 'guide' ? ENTER.run : OUT.jump[1])) this.act = null; else this.leaving = 0;
    }
    if (!this.act) { group.visible = false; return; }
    this.t += dt;
    if (this.leaving !== null) this.leaving += dt;
    const t = this.t, w = this.buddy.want, enter = this.act === 'enter', guide = this.act === 'guide';
    // Both walk in from the side and greet, only enter goes on into the hand
    const arrives = enter || guide;
    if ((enter && (calm || t > ENTER.jump[1] + 1)) || (this.leaving !== null && this.leaving >= BACK)) {
      // With enter he stays what he now is, a bell in the hand
      if (this.leaving !== null) this.act = null;
      group.visible = false; return;
    }

    // u: 0 = on the panel, 1 = in the hand
    const u = calm ? 0 : this.leaving !== null ? part(this.leaving, [0, BACK]) : enter ? part(t, ENTER.jump) : guide ? 0 : 1 - part(t, OUT.jump);
    const come = arrives ? part(t, [0, ENTER.run]) : 1, talk = (arrives ? ENTER : OUT).talk, talking = t > talk[0] && t < talk[1];
    const landed = arrives ? 9 : t - OUT.jump[1], cheering = this.act === 'done' && landed > 0.2 && t < OUT.still;
    Object.assign(w, {
      run: come < 1 ? 1 : 0, yaw: come < 1 ? -58 : -8,
      close: u === 0 ? 0 : enter || this.leaving !== null ? smooth(0.1, 0.8, u) : smooth(0.2, 0.9, u),
      squash: enter && t > ENTER.jump[0] - 0.2 && t < ENTER.jump[0] ? 0.26 : landed > 0 && landed < 0.12 ? 0.3 : 0,
      gesture: cheering && !calm ? 'cheer' : talking && t < talk[0] + 1.1 ? 'wave' : 'rest',
      talk: talking && !calm, joy: this.act === 'done' && (calm || (cheering && !talking)),
      lift: cheering && !talking && !calm ? Math.abs(Math.sin((t - OUT.jump[1]) * 5.2)) * 0.45 : 0,
      lookX: come < 1 ? -0.6 : enter && t > talk[1] ? -0.9 : 0, lookY: enter && t > talk[1] ? 0.8 : 0,
    });
    this.buddy.update(dt, calm);

    const stand = place.w * (this.act === 'done' ? 0.8 : 0.66), x = stand + (1 - come) * (place.w - stand + RADIUS * place.unit * 2);
    const { point: ground, metres } = this.spot(place, x, place.edge - 5);
    const awake = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(place.yaw));
    const hold = place.held || this.leaving === null, e = u * u * (3 - 2 * u), size = metres * RADIUS * place.unit;
    // Without a bell in the next movement he drops behind the panel instead
    const to = hold ? bell.position : ground.clone().add(new THREE.Vector3(0, -4 * size, 0));
    group.position.lerpVectors(ground, to, e); if (hold) group.position.y += 4 * u * (1 - u) * 0.16;
    group.quaternion.slerpQuaternions(awake, hold ? bell.quaternion : awake, smooth(0.15, 0.9, u));
    group.scale.setScalar(size + ((hold ? bell.scale.x : size) - size) * e);
    group.visible = true; bell.visible = false;
  }

  /** The point in front of the figure behind a pixel, and how many metres one pixel is there. */
  private spot({ camera, yaw, w, h }: Place, x: number, y: number) {
    camera.updateMatrixWorld();
    const a = THREE.MathUtils.degToRad(yaw), normal = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), point = new THREE.Vector3();
    this.plane.setFromNormalAndCoplanarPoint(normal, normal.clone().multiplyScalar(DEPTH));
    this.ray.setFromCamera(new THREE.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera);
    this.ray.ray.intersectPlane(this.plane, point);
    const dist = Math.abs(this.plane.distanceToPoint(camera.position));
    return { point, metres: (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / h };
  }
}
