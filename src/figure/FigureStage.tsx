import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Figure, fitCamera, loadFigureData, type Meta, type Pose } from './figure.js';
import * as moves from './exercises.js';
import figureUrl from './figure.bin?url';
import { COLD, stage, type Heat, type Scene } from './scene';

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
  const ready = loadFigureData(figureUrl).then((data) => { const f = new Figure(data); scene.add(f.group); return f; });
  return { renderer, scene, camera, ready };
}

export default function FigureStage() {
  const host = useRef<HTMLDivElement>(null), glow = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    try { engine ??= createEngine(); } catch { setFailed(true); return; }
    const { renderer, scene, camera, ready } = engine;
    const box = host.current!, canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    box.append(canvas);

    let figure: Figure | null = null, raf = 0, gone = false;
    ready.then((f) => { if (!gone) figure = f; }).catch(() => setFailed(true));

    let ratio = Math.min(2, devicePixelRatio), sum = 0, frames = 0;
    let prev = performance.now(), clock = 0, since = 0, turn = 0, last: Scene | null = null, lastKey = '';
    const heat: Heat = { ...COLD };

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!figure) return;
      const elapsed = now - prev, s = stage.scene;
      const w = box.clientWidth, h = box.clientHeight;
      if (!w || !h) return;
      const paused = s.kind === 'exercise' && s.paused;
      const key = `${s.kind}${s.kind === 'exercise' ? s.move : ''}`;
      const panelTop = stage.panel?.offsetTop ?? h;
      // Idle poses breathe slowly, half the frame rate is plenty and saves battery
      if ((s.kind === 'body' || s.kind === 'cold') && elapsed < 30 && key === lastKey) return;
      prev = now;
      // Easing follows the real time, also on a throttled or slow phone; only the movement clock is capped
      const dt = Math.min(0.5, elapsed / 1000);
      const fixed = s.kind === 'still' || paused || (s.kind === 'exercise' && s.hold !== undefined);
      if (key !== lastKey) { since = 0; if (s.kind === 'exercise') clock = 0; }
      const size = renderer.getSize(new THREE.Vector2());
      const resized = size.x !== w || size.y !== h || renderer.getPixelRatio() !== ratio;
      // A paused or still picture only needs redrawing when something about it changed
      const signature = JSON.stringify(s) + panelTop;
      if (fixed && !resized && last && signature === JSON.stringify(last) + box.dataset.top) return;
      if (resized) { renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); }
      last = s; lastKey = key; box.dataset.top = String(panelTop);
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
      let pose: Pose, meta: Meta, top = 58, bottom = h * 0.9;
      if (s.kind === 'exercise') {
        meta = moves.meta[s.move];
        pose = moves[s.move](s.hold ?? (clock / moves.meta[s.move].seconds) % 1);
        if (!s.bell) pose = { ...pose, bell: undefined };
        top = 78; bottom = Math.max(top + 200, Math.min(h - 8, panelTop + 16));
      } else {
        const goalTurn = s.kind === 'body' ? s.turn : 0;
        turn = still.matches ? goalTurn : turn + (goalTurn - turn) * (1 - Math.exp(-7 * dt));
        pose = moves.stand(still.matches ? 0 : (clock / 5) % 1);
        meta = { ...BODY, yaw: turn + (s.kind === 'still' || still.matches ? 0 : 14 * Math.sin(clock * 0.4)) };
        if (s.kind === 'done') bottom = Math.max(top + 240, panelTop + 40);
      }
      figure.pose(pose);
      figure.setHeat(heat);
      figure.material.uniforms.uTime.value = clock;
      fitCamera(camera, meta, w, h, top, bottom);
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
    return () => { gone = true; cancelAnimationFrame(raf); canvas.remove(); };
  }, []);

  return (
    <div ref={host} className="stage" data-failed={failed || undefined}>
      <canvas ref={glow} className="glow" aria-hidden="true" />
    </div>
  );
}
