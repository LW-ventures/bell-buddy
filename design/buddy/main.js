// Live drafts of the mascot: portraits to choose from, and the three moments in which he appears in the app.
// ?pick=griff&scene=hello&at=2.4 freezes the app scene at that second, ?pose=cheer freezes the portraits.
import * as THREE from 'three';
import '@fontsource-variable/funnel-display';
import '../../src/styles/app.css';
import './style.css';
import { Buddy, smooth } from './buddy.js';
import { Figure, fitCamera, loadFigureData } from '../../src/figure/figure.js';
import * as moves from '../../src/figure/exercises.js';
import maleUrl from '../../src/figure/male.bin?url';

const $ = (s) => document.querySelector(s), q = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, at = q.has('at') ? Number(q.get('at')) : null;
const NAMES = ['glut', 'gummi', 'griff'];
let pick = NAMES.includes(q.get('pick')) ? q.get('pick') : 'griff', scene = q.get('scene') ?? 'hello';
const renderer = (canvas) => { const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setClearColor(0, 0); return r; };

// Portraits
const cast = renderer($('#cast')), row = $('.row'), camera = new THREE.PerspectiveCamera(22, 1, 0.1, 60);
const pool = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec2 u; void main(){ float d = length(u); gl_FragColor = vec4(mix(vec3(.02,.008,.07), vec3(.34,.1,.6), smoothstep(.12,.5,d)), .75*(1.-smoothstep(.1,1.,d))); }' });
const portraits = NAMES.map((name, i) => {
  const s = new THREE.Scene(), b = new Buddy(name), floor = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4).rotateX(-Math.PI / 2), pool);
  s.add(floor, b.group); return { s, b, offset: i * 1.7 };
});
const CYCLE = 7;
function portrait({ b, offset }, t, dt) {
  const c = (t + offset) % CYCLE, w = b.want, fixed = q.get('pose');
  const phase = fixed ?? (c < 2.2 ? b.style.sign : c < 4.6 ? 'talk' : 'rest');
  Object.assign(w, { pose: phase === 'talk' ? 'hips' : phase, talk: phase === 'talk', joy: phase === 'cheer' ? 1 : 0, brow: phase === 'flex' ? 0.55 : phase === 'talk' ? 1 : 0.7, yaw: Math.sin(t * 0.7 + offset) * 14, lx: Math.sin(t * 0.9 + offset) * 0.8, ly: 0.1 });
  if (phase === 'cheer' && b.name === 'glut') w.lift = Math.abs(Math.sin(t * 5)) * 0.35; else w.lift = 0;
  b.update(dt);
}
function drawCast() {
  const w = row.clientWidth, cell = row.children[1].offsetWidth, h = Math.min(cell * 1.18, 400);
  const p = cast.getSize(new THREE.Vector2());
  if (Math.abs(p.x - w) > 0.5 || Math.abs(p.y - h) > 0.5) { cast.setSize(w, h, false); $('#cast').style.height = `${h}px`; row.style.setProperty('--shot', `${h}px`); }
  cast.setScissorTest(true);
  portraits.forEach(({ s }, i) => {
    const x = row.children[i + 1].offsetLeft;
    cast.setViewport(x, 0, cell, h); cast.setScissor(x, 0, cell, h);
    camera.aspect = cell / h; camera.position.set(0, 2.2, 12.6); camera.lookAt(0, 1.5, 0); camera.updateProjectionMatrix();
    cast.render(s, camera);
  });
}

// App scene
const SCENES = {
  hello: { title: 'Na, bereit?', text: 'Heute sind Rücken und Schultern dran. Ich bin dein Gewicht.', cta: 'Training starten', heat: { shoulders: 0.15, chest: 0.5, back: 0.15, arms: 0.35, core: 0.3, legs: 0.6 }, talk: [1.45, 3.7], jump: [4.1, 4.75] },
  pause: { title: 'Kurz absetzen.', text: 'Noch zwei Sätze Rudern. Der letzte zählt am meisten.', cta: 'Weiter', heat: { shoulders: 0.4, chest: 0.3, back: 0.75, arms: 0.6, core: 0.3, legs: 0.2 }, talk: [1.1, 3.3], drop: [0.35, 0.95] },
  done: { title: 'Geschafft!', text: 'Alle zwölf Sätze. Das war stark.', cta: 'Zum Fortschritt', heat: { shoulders: 0.9, chest: 0.5, back: 1, arms: 0.95, core: 0.6, legs: 0.5 }, talk: [1.1, 2.9], drop: [0.35, 0.95] },
};
const app = $('.phone'), panel = $('.phone .panel'), view = renderer($('#scene')), eye = new THREE.PerspectiveCamera(24, 1, 0.1, 50), world = new THREE.Scene();
const figure = new Figure(await loadFigureData(maleUrl)); world.add(figure.group);
const HELD = 0.105, WALK = 0.125, DEPTH = 0.45;
let buddy, time = 0, clock = 0;

function start(name = scene) {
  scene = name; time = 0;
  if (buddy?.name !== pick) { if (buddy) world.remove(buddy.group); buddy = new Buddy(pick); world.add(buddy.group); }
  const S = SCENES[scene], words = (t) => t.split(' ').map((x) => `<span>${x}</span>`).join(' ');
  $('.say').innerHTML = `<h2>${words(S.title)}</h2><p>${words(S.text)}</p>`; $('#cta').textContent = S.cta;
  for (const b of document.querySelectorAll('[data-pick]')) b.setAttribute('aria-checked', String(b.dataset.pick === pick));
  for (const b of document.querySelectorAll('[data-scene]')) b.setAttribute('aria-pressed', String(b.dataset.scene === scene));
  figure.setHeat({ ...S.heat, neutral: 0.5 });
  if (calm) for (let i = 0; i < 180; i++) step(1 / 60);
}

const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -DEPTH);
/** Point in the figure's world above a pixel of the phone. */
const spot = (x, y) => { ray.setFromCamera(new THREE.Vector2((x / app.clientWidth) * 2 - 1, 1 - (y / app.clientHeight) * 2), eye); return ray.ray.intersectPlane(plane, new THREE.Vector3()); };
const upright = new THREE.Quaternion();

function step(dt) {
  time += dt; clock += dt;
  const S = SCENES[scene], w = app.clientWidth, h = app.clientHeight, edge = panel.offsetTop, t = time, B = buddy.want;
  const top = 58, bottom = Math.min(h * 0.9, Math.max(h * 0.7, top + (edge - top) / 0.67));
  fitCamera(eye, { at: [0, 0.92, 0], size: [0.95, 1.9], yaw: 0 }, w, h, top, bottom); eye.updateMatrixWorld();

  const [a, b] = S.jump ?? S.drop, land = S.jump ? b : a, stand = 0.7 * w;
  // u: 0 = on the edge of the panel, 1 = in the hand
  const u = S.jump ? Math.min(1, Math.max(0, (t - a) / (b - a))) : 1 - Math.min(1, Math.max(0, (t - a) / (b - a)));
  const pose = moves.stand((clock / 5) % 1);
  // The hand gives way when the weight arrives
  const give = S.jump && t > land ? 0.035 * Math.exp(-6 * (t - land)) * Math.sin((t - land) * 15) : 0;
  pose.hands.R.p[1] -= give; pose.bell.p[1] -= give;
  figure.pose(pose); figure.bell.visible = false; figure.material.uniforms.uTime.value = clock;

  const come = S.jump ? Math.min(1, t / 1.25) : 1, x = stand + (1 - come) * (w * 0.42 + 40), ground = spot(x, edge - 5);
  const talking = t > S.talk[0] && t < S.talk[1], after = S.drop ? t - b : 9;
  Object.assign(B, {
    run: come < 1 ? 1 : 0, yaw: come < 1 ? -58 : -8, close: u === 0 ? 0 : S.jump ? smooth(0.1, 0.8, u) : smooth(0.2, 0.9, u),
    talk: talking, lift: 0, squash: S.jump && t > a - 0.22 && t < a ? 0.26 : S.drop && after > 0 && after < 0.12 ? 0.3 : 0,
    pose: scene === 'done' && after > 0.2 ? (talking && t > S.talk[0] + 1.2 ? 'hips' : 'cheer') : talking ? (t < S.talk[0] + 1.1 ? buddy.style.sign : 'hips') : 'rest',
    joy: scene === 'done' && !talking ? 1 : 0, brow: scene === 'pause' ? 0.5 : 1, lx: come < 1 ? -0.6 : S.jump && t > S.talk[1] ? -0.9 : 0, ly: S.jump && t > S.talk[1] ? 0.7 : 0,
  });
  if (scene === 'done' && after > 0.2 && !talking) B.lift = Math.abs(Math.sin((t - b) * 5.2)) * 0.45;
  if (scene === 'done' && !S.jump && t > 6.5) { B.pose = 'hips'; B.joy = 0; B.lift = 0; }
  buddy.update(dt);

  const e = u * u * (3 - 2 * u), g = buddy.group;
  g.position.lerpVectors(ground, figure.bell.position, e); g.position.y += 4 * u * (1 - u) * 0.16;
  g.quaternion.slerpQuaternions(upright, figure.bell.quaternion, smooth(0.15, 0.9, u));
  g.scale.setScalar(WALK + (HELD - WALK) * e);

  // His words appear while he speaks
  const spans = $('.say').querySelectorAll('span'), shown = Math.ceil(spans.length * Math.min(1, Math.max(0, (t - S.talk[0]) / (S.talk[1] - S.talk[0] - 0.5))));
  spans.forEach((s, i) => s.classList.toggle('on', i < shown));
}
function drawApp() {
  const w = app.clientWidth, h = app.clientHeight, p = view.getSize(new THREE.Vector2());
  if (p.x !== w || p.y !== h) view.setSize(w, h, false);
  view.render(world, eye);
  const g = $('#glow'); g.width = w / 5; g.height = h / 5; g.getContext('2d').drawImage($('#scene'), 0, 0, g.width, g.height);
}

document.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pick) { pick = b.dataset.pick; start(); }
  else if (b.dataset.scene) start(b.dataset.scene);
  else if (b.id === 'again' || b.id === 'cta') start();
});

/** Same picture for the same second, for checking single moments. */
window.seek = (name, s, t) => { pick = name; start(s); clock = 0; for (let i = 0; i < t * 60; i++) step(1 / 60); drawApp(); frozen = true; };
/** Film strip of one moment, for checking the motion: strip('griff', 'hello', [0.5, 2, 4.4]) */
window.strip = (name, s, times) => { const c = document.createElement('canvas'), w = app.clientWidth, h = app.clientHeight; c.width = w * times.length; c.height = h; const x = c.getContext('2d'); x.fillStyle = '#140a3c'; x.fillRect(0, 0, c.width, h);
  times.forEach((t, i) => { window.seek(name, s, t); x.drawImage($('#scene'), i * w, 0, w, h); x.fillStyle = '#ffffff18'; x.fillRect(i * w + 12, panel.offsetTop, w - 24, panel.offsetHeight); }); return c; };
let frozen = false, prev = performance.now(), total = 0;
start();
if (q.has('pose')) { for (let i = 0; i < 90; i++) portraits.forEach((p) => portrait(p, i / 60, 1 / 60)); }
if (at !== null) window.seek(pick, scene, at);
(function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000)); prev = now; total += dt;
  if (!q.has('pose')) portraits.forEach((p) => portrait(p, calm ? 5.5 : total, calm ? 0.02 : dt));
  drawCast();
  if (!frozen) { if (!calm) step(dt); drawApp(); }
})(prev);
