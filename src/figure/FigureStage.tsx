import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Figure, fitCamera, loadFigureData, type Meta, type Pose } from './figure.js';
import * as moves from './exercises.js';
import { blend, canBlend } from './blend';
import { BuddyAct } from './buddy-act';
import { Portrait } from './portrait';
import maleUrl from './male.bin?url';
import femaleUrl from './female.bin?url';
import { useStore } from '../store/useStore';
import { COLD, stage, type FigureKind, type Heat } from './scene';

const URLS: Record<FigureKind, string> = { male: maleUrl, female: femaleUrl };
const wanted = (): FigureKind => stage.preview ?? useStore.getState().profile?.figure ?? 'male';

const still = matchMedia('(prefers-reduced-motion: reduce)');
const BODY: Meta = { at: [0, 0.92, 0], size: [0.95, 1.9], yaw: 0 };

// One renderer for the lifetime of the app: iOS drops pages that keep creating WebGL contexts.
let engine: ReturnType<typeof createEngine> | null = null;

function createEngine() {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec2 u; void main(){ float d = exp(-dot(u,u)*4.5); gl_FragColor = vec4(.62,.12,.62, d*.5); }',
  }));
  floor.rotation.x = -Math.PI / 2;
  scene.add(floor);
  const buddy = new BuddyAct();
  scene.add(buddy.buddy.group);
  // Loads a figure when another one is asked for; the old one stays on screen until the new one is there
  const shown: { figure: Figure | null; kind: FigureKind | null; asked: FigureKind | null; failed: boolean } = { figure: null, kind: null, asked: null, failed: false };
  const show = (kind: FigureKind) => {
    if (shown.asked === kind) return;
    shown.asked = kind;
    loadFigureData(URLS[kind]).then((data) => {
      if (shown.asked !== kind || shown.kind === kind) return;
      if (shown.figure) { scene.remove(shown.figure.group); shown.figure.dispose(); }
      shown.figure = new Figure(data); shown.kind = kind;
      scene.add(shown.figure.group);
    }).catch(() => { if (!shown.figure) shown.failed = true; else shown.asked = shown.kind; });
  };
  return { renderer, scene, camera, shown, show, buddy, portrait: new Portrait() };
}

export default function FigureStage() {
  const host = useRef<HTMLDivElement>(null), glow = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try { engine ??= createEngine(); } catch { setFailed(true); return; }
    const { renderer, scene, camera, shown, show, buddy, portrait } = engine;
    const box = host.current!, canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    box.append(canvas);

    let raf = 0;
    // Tablets show everything a little larger, distances in the picture follow the type size
    let unit = 1;
    const measure = () => { unit = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16; };
    measure();
    addEventListener('resize', measure);

    let ratio = Math.min(2, devicePixelRatio), sum = 0, frames = 0;
    let prev = performance.now(), clock = 0, since = 0, turn = 0, lastKey = '';
    const heat: Heat = { ...COLD };
    // Camera and posture travel to a new screen instead of jumping there
    let view: Meta & { top: number; bottom: number } | null = null, moving = false;
    let shape = '', drawn: Pose | null = null, from: Pose | null = null, mixed = 1;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      show(wanted());
      const { figure, kind } = shown;
      if (shown.failed) setFailed(true);
      if (!figure) return;
      const elapsed = now - prev, s = stage.scene;
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      const paused = s.kind === 'exercise' && s.paused;
      const key = `${s.kind}${s.kind === 'exercise' ? s.move : ''}`;
      // Beside the figure instead of below it, the panel takes nothing away from her height
      const beside = !!stage.panel && stage.panel.offsetLeft >= w;
      const panelTop = beside ? h * 0.93 : stage.panel?.offsetTop ?? h;
      const card = stage.portrait;
      // Idle poses breathe slowly, half the frame rate is plenty and saves battery
      if ((s.kind === 'body' || s.kind === 'cold') && elapsed < 30 && key === lastKey && !buddy.busy && !card) return;
      prev = now;
      // Easing follows the real time, also on a throttled or slow phone; only the movement clock is capped
      const dt = Math.min(0.5, elapsed / 1000);
      const fixed = s.kind === 'still' || paused || (s.kind === 'exercise' && s.hold !== undefined);
      if (key !== lastKey) { measure(); since = 0; if (s.kind === 'exercise') clock = 0; }
      const size = renderer.getSize(new THREE.Vector2());
      const resized = size.x !== w || size.y !== h || renderer.getPixelRatio() !== ratio;
      // A paused or still picture only needs redrawing when something about it changed
      const signature = JSON.stringify(s) + panelTop + kind + !!stage.card?.offsetHeight;
      if (fixed && !resized && !moving && !card && signature === box.dataset.signature) return;
      if (resized) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
      lastKey = key; box.dataset.signature = signature;
      if (!paused && !still.matches) clock += Math.min(0.05, dt);
      since += dt;

      const goal: Heat = s.kind === 'cold' ? COLD : s.kind === 'done' ? s.to : s.heat;
      if (s.kind === 'done') {
        const x = still.matches ? 1 : Math.min(1, Math.max(0, (since - 0.9) / 2.2)), e = 1 - (1 - x) ** 4;
        for (const k of Object.keys(heat) as (keyof Heat)[]) heat[k] = s.from[k] + (s.to[k] - s.from[k]) * e;
      } else {
        const a = still.matches || fixed ? 1 : 1 - Math.exp(-6 * dt);
        for (const k of Object.keys(heat) as (keyof Heat)[]) heat[k] += (goal[k] - heat[k]) * a;
      }

      // Standing figure: head just under the header, legs running on behind the glass
      let pose: Pose, meta: Meta, top = 58 * unit, bottom = h * 0.9;
      if (s.kind === 'exercise') {
        meta = moves.meta[s.move];
        pose = moves[s.move](s.hold ?? (clock / moves.meta[s.move].seconds) % 1);
        if (!s.bell) pose = { ...pose, bell: undefined };
        // A tip card takes the upper part, the movement moves down to stay in view
        const tip = stage.card;
        top = tip?.offsetHeight ? tip.offsetTop + tip.offsetHeight : 78 * unit;
        bottom = Math.max(top + (tip ? 160 : 200), Math.min(h - 8, panelTop + 16));
      } else {
        const goalTurn = s.kind === 'body' ? s.turn : 0;
        turn = still.matches ? goalTurn : turn + (goalTurn - turn) * (1 - Math.exp(-7 * dt));
        pose = moves.stand(still.matches ? 0 : (clock / 5) % 1);
        meta = { ...BODY, yaw: turn + (s.kind === 'still' || still.matches ? 0 : 14 * Math.sin(clock * 0.4)) };
        if (s.kind === 'done') bottom = Math.max(top + 240, panelTop + 40);
        // The bell in the hanging hand (two thirds down the figure) stays above the panel, as far as the figure stays big enough
        if (s.kind === 'body' || s.kind === 'rest') bottom = Math.min(bottom, Math.max(h * 0.7, top + (panelTop - top) / 0.67));
      }
      const give = buddy.give;
      if (give) {
        const hands = pose.hands as { R: { p: number[] } };
        hands.R.p[1] -= give; if (pose.bell) pose.bell.p[1] -= give;
      }
      const next = s.kind === 'exercise' ? s.move : 'stand';
      if (next !== shape) {
        from = drawn && !still.matches && canBlend(drawn, pose) ? drawn : null;
        mixed = from ? 0 : 1; shape = next;
      }
      if (mixed < 1) {
        mixed = Math.min(1, mixed + Math.min(0.05, dt) / 0.42);
        pose = blend(from, pose, mixed * mixed * (3 - 2 * mixed)) as Pose;
      }
      drawn = pose;

      const to = { at: meta.at, size: meta.size, yaw: meta.yaw, top, bottom };
      const k = still.matches || !view ? 1 : 1 - Math.exp(-9 * Math.min(0.05, dt));
      const old: typeof to = view ? { at: view.at, size: view.size, yaw: view.yaw, top: view.top, bottom: view.bottom } : to;
      const near = (a: number, b: number) => a + (b - a) * k;
      // The shortest way round
      const spin = ((to.yaw - old.yaw + 540) % 360) - 180;
      view = { at: old.at.map((v, i) => near(v, to.at[i])), size: old.size.map((v, i) => near(v, to.size[i])), yaw: old.yaw + spin * k, top: near(old.top, to.top), bottom: near(old.bottom, to.bottom) };
      moving = mixed < 1 || Math.abs(spin * (1 - k)) > 0.2 || Math.abs((to.top - view.top) + (to.bottom - view.bottom)) > 0.5 || to.at.some((v, i) => Math.abs(v - view!.at[i]) > 0.005) || to.size.some((v, i) => Math.abs(v - view!.size[i]) > 0.005);

      figure.pose(pose);
      figure.setHeat(heat);
      figure.material.uniforms.uTime.value = clock;
      fitCamera(camera, view, w, h, view.top, view.bottom);
      // He is never twice on screen: while he stands in a card, the hand is empty
      figure.bell.visible = !!pose.bell && !card;
      if (card) buddy.stop();
      else buddy.update(Math.min(0.05, dt), 'buddy' in s && s.buddy ? s.buddy : null, { bell: figure.bell, camera, yaw: view.yaw, w, h, unit, edge: panelTop, held: !!pose.bell, calm: still.matches });
      // His words in the panel wait for him, see Spoken.tsx
      const words = stage.panel;
      if (words && buddy.speaking !== words.hasAttribute('data-speaking')) {
        const first = words.querySelector('.word');
        // On a slow start the words may already be there, then they stay
        if (buddy.speaking) words.dataset.speaking = first && getComputedStyle(first).opacity === '0' ? 'now' : 'late';
        else delete words.dataset.speaking;
      }
      if (card) portrait.draw(renderer, card, Math.min(0.05, dt), still.matches);
      renderer.render(scene, camera);

      // The figure's warmth in the room: a small copy, blurred by CSS
      const g = glow.current!, gw = Math.round(w / 5), gh = Math.round(h / 5);
      if (g.width !== gw || g.height !== gh) { g.width = gw; g.height = gh; }
      const ctx = g.getContext('2d')!;
      ctx.clearRect(0, 0, gw, gh);
      ctx.drawImage(canvas, 0, 0, gw, gh);
      canvas.style.opacity = s.kind === 'still' ? '0' : '1';

      // Step the resolution down when the phone cannot keep up
      if (!fixed && s.kind === 'exercise' && !document.hidden) {
        sum += Math.min(elapsed, 100); frames++;
        if (frames === 60) { if (sum / frames > 24 && ratio > 1) ratio = ratio > 1.5 ? 1.5 : 1; sum = 0; frames = 0; }
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', measure); delete box.dataset.signature; canvas.remove(); };
  }, []);

  return (
    <div ref={host} className="stage" data-failed={failed || undefined}>
      <canvas ref={glow} className="glow" aria-hidden="true" />
    </div>
  );
}
