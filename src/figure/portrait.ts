// Bell Buddy in the card of the tour and of the tips. Same renderer as the figure: iPhones drop pages with a second WebGL context.
import * as THREE from 'three';
import { Buddy } from './buddy';

export class Portrait {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(22, 1, 0.1, 50);
  private readonly buddy = new Buddy();
  private step = '';
  private t = 0;

  constructor() {
    this.camera.position.set(0, 1.45, 10.5);
    this.camera.lookAt(0, 1.45, 0);
    this.buddy.group.visible = true;
    this.scene.add(this.buddy.group);
  }

  /** Draws him into a corner of the renderer and copies that into the card. Call before the figure is drawn. */
  draw(renderer: THREE.WebGLRenderer, to: HTMLCanvasElement, dt: number, calm: boolean) {
    const size = to.clientWidth;
    if (!size) return;
    const { step = '', talk = '0', lookx = '0', looky = '0' } = to.dataset;
    if (step !== this.step) { this.step = step; this.t = 0; }
    this.t += dt;
    const talking = !calm && this.t < Number(talk);
    Object.assign(this.buddy.want, { talk: talking, gesture: talking && this.t < 1.1 ? 'wave' : 'rest', lookX: Number(lookx), lookY: Number(looky), yaw: -6 });
    this.buddy.update(dt, calm);

    const full = renderer.getSize(new THREE.Vector2());
    renderer.setViewport(0, 0, size, size); renderer.setScissor(0, 0, size, size); renderer.setScissorTest(true);
    renderer.render(this.scene, this.camera);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, full.x, full.y);

    const px = Math.floor(size * renderer.getPixelRatio()), source = renderer.domElement;
    if (to.width !== px) { to.width = px; to.height = px; }
    const ctx = to.getContext('2d')!;
    ctx.clearRect(0, 0, px, px);
    // WebGL counts from the bottom, the 2D canvas from the top
    ctx.drawImage(source, 0, source.height - px, px, px, 0, 0, px, px);
  }
}
