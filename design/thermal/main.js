import '@fontsource-variable/funnel-display';
import '@phosphor-icons/web/regular';
import '@phosphor-icons/web/bold';
import '@phosphor-icons/web/fill';
import * as THREE from 'three';
import { loadFigureData, Figure, fitCamera } from './figure/figure.js';
import * as ex from './figure/exercises.js';
import { ramp } from './ramp.js';

const $ = (s, r = document) => r.querySelector(s);

// ---------- sample data
const before = { shoulders: 1, legs: 1, core: 1, chest: 0.5, back: 0.5, arms: 0.04, neutral: 0.6 };
const after = { shoulders: 1, legs: 1, core: 1, chest: 1, back: 1, arms: 1, neutral: 0.7 };
const muscles = [['Schultern', 6, 6], ['Beine', 9, 9], ['Rumpf', 3, 3], ['Rücken', 3, 6], ['Brust', 3, 6], ['Arme', 0, 6]];
const rows = [11, 11, 12, 13, 13, 14, 15, 15, 17];

// ---------- charts
$('.prog').innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="${i < 7 ? `background:${ramp(0.45 + (i / 11) * 0.55)}` : i === 7 ? 'background:rgb(255 246 224/.6)' : ''}"></i>`).join('');
$('#cal').innerHTML = Array.from({ length: 16 * 7 }, (_, k) => {
  const w = Math.floor(k / 7), d = k % 7, on = w > 10 && [1, 3, 5].includes(d);
  if (w === 15 && d > 5) return '<i class="later"></i>';
  if (w === 15 && d === 5) return '<i class="today"></i>';
  return on ? `<i style="background:${ramp([0.62, 0.72, 0.8, 0.92, 1][w - 11] - (d === 3 ? 0.08 : 0))}"></i>` : '<i></i>';
}).join('');
$('#meters').innerHTML = muscles.map(([n, a, b]) => `<li><span>${n}</span><span class="bar"><i style="width:${(a / b) * 100}%;background:${ramp(a / b)}"></i></span><b>${a}/${b}</b></li>`).join('');
{
  const x = (i) => 26 + (i / (rows.length - 1)) * 252, y = (v) => 118 - ((v - 8) / 12) * 100;
  const pts = rows.map((v, i) => `${x(i)},${y(v)}`), last = rows.length - 1;
  $('#line').innerHTML = `${[10, 15, 20].map((v) => `<line x1="26" x2="300" y1="${y(v)}" y2="${y(v)}" stroke="rgb(255 240 225/.16)"/><text x="0" y="${y(v) + 4}">${v}</text>`).join('')}
    <defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y(8)}" y2="${y(20)}">${[0, 0.25, 0.5, 0.75, 1].map((t) => `<stop offset="${t}" stop-color="${ramp(0.4 + t * 0.6)}"/>`).join('')}</linearGradient></defs>
    <polyline points="${pts.join(' ')}" fill="none" stroke="url(#g)" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${x(last)}" cy="${y(rows[last])}" r="6" fill="${ramp(0.85)}" stroke="#2a1250" stroke-width="2"/><text class="end" x="${x(last) + 12}" y="${y(rows[last]) + 7}">${rows[last]}</text>
    <text x="26" y="146">Woche 1</text><text x="278" y="146" text-anchor="middle">Woche 5</text>`;
}

// ---------- one renderer for all four phones
const data = await loadFigureData(new URL('./figure/figure.bin', import.meta.url));
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
renderer.setPixelRatio(1);
const scene = new THREE.Scene(), figure = new Figure(data), cam = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
scene.add(figure.group);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'varying vec2 u; void main(){ float d = exp(-dot(u,u)*4.5); gl_FragColor = vec4(.62,.12,.62, d*.5); }',
}));
floor.rotation.x = -Math.PI / 2; scene.add(floor);

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lerpHeat = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, a[k] + (b[k] - a[k]) * t]));
const ease = (x) => 1 - (1 - x) ** 4;
// offset moves the figure up so that it stands behind the glass, not hidden by it
const turn = { now: 0, goal: 0 };
$('#turn').onclick = (e) => { turn.goal += 180; e.currentTarget.setAttribute('aria-label', turn.goal % 360 ? 'Von vorn zeigen' : 'Von hinten zeigen'); $('.tags').classList.toggle('back', turn.goal % 360 !== 0); };
const screens = {
  start: { draw: (t) => ({ pose: ex.stand((t / 5) % 1), heat: before, y: 0.8, dist: 5.85, yaw: turn.now + 14 * Math.sin(t * 0.4) }) },
  train: { draw: (t) => ({ pose: ex.swing((t / ex.meta.swing.seconds) % 1), heat: { ...before, legs: 0.86, core: 0.72, back: 0.6, shoulders: 0.35, chest: 0.2, arms: 0.2 }, fit: ex.meta.swing }) },
  done: { draw: (t) => ({ pose: ex.stand((t / 5) % 1), heat: lerpHeat(before, after, still ? 1 : ease(Math.min(1, Math.max(0, ((t % 9) - 1.2) / 2.2)))), y: 0.79, dist: 5.95, yaw: 14 * Math.sin(t * 0.4) }) },
  stats: { draw: () => ({ pose: ex.stand(0), heat: before, y: 1.0, dist: 3.3, yaw: 20 }) },
};
// Every movement of the programme, with the muscles it warms up
const warm = { swing: 'legs back core', press: 'shoulders arms', pushup: 'chest arms shoulders', pullup: 'back arms', row: 'back arms', lateral: 'shoulders', curl: 'arms', triceps: 'arms', splitsquat: 'legs', deadlift: 'legs back', pullthrough: 'core shoulders' };
const names = { pullup: 'Klimmzüge', pushup: 'Liegestütze, Füße erhöht', press: 'Press einarmig', lateral: 'Seitheben', splitsquat: 'Bulgarian Split Squat', pullthrough: 'Plank mit Durchziehen', deadlift: 'Einbeiniges Kreuzheben', swing: 'Swing', row: 'Rudern einarmig', curl: 'Bizeps-Curls', triceps: 'Trizepsstrecken über Kopf' };
for (const [k, n] of Object.entries(names)) {
  $('#moves').insertAdjacentHTML('beforeend', `<li data-screen="x-${k}"><canvas class="glow" aria-hidden="true"></canvas><canvas class="body" role="img" aria-label="${n}"></canvas><span>${n}</span></li>`);
  const heat = Object.fromEntries(Object.keys(before).map((g) => [g, warm[k].split(' ')[0] === g ? 0.95 : warm[k].includes(g) ? 0.68 : g === 'neutral' ? 0.5 : 0.24]));
  screens['x-' + k] = { draw: (t) => ({ pose: ex[k](still ? 0.45 : (t / ex.meta[k].seconds) % 1), heat, fit: ex.meta[k] }) };
}
for (const [k, s] of Object.entries(screens)) { s.el = $(`[data-screen=${k}]`); s.body = $('.body', s.el); s.glow = $('.glow', s.el); s.panel = $('.panel', s.el); s.seen = true; new IntersectionObserver(([e]) => { s.seen = e.isIntersecting; }).observe(s.el); }

function paint(s, t) {
  const w = s.glow.clientWidth, h = s.glow.clientHeight, dpr = s.body ? Math.min(2, devicePixelRatio) : 0.5, v = s.draw(t);
  const W = Math.round(w * dpr), H = Math.round(h * dpr);
  const size = renderer.getSize(new THREE.Vector2()); if (size.x < W || size.y < H) renderer.setSize(Math.max(size.x, W), Math.max(size.y, H), false);
  const full = renderer.getSize(size);
  renderer.setViewport(0, 0, W, H); renderer.setScissor(0, 0, W, H); renderer.setScissorTest(true);
  figure.pose(v.pose); figure.setHeat(v.heat); figure.material.uniforms.uTime.value = t;
  if (v.fit) fitCamera(cam, v.fit, w, h, s.panel ? 78 : 8, s.panel ? s.panel.offsetTop + 40 : h - 8);
  else { const a = THREE.MathUtils.degToRad(v.yaw); cam.aspect = w / h; cam.updateProjectionMatrix();
  const z = v.z ?? 0; cam.position.set(Math.sin(a) * v.dist, v.y + 0.12, Math.cos(a) * v.dist + z); cam.lookAt(0, v.y, z); }
  renderer.render(scene, cam);
  const src = [renderer.domElement, 0, full.y - H, W, H];
  if (s.body) { if (s.body.width !== W || s.body.height !== H) { s.body.width = W; s.body.height = H; } const c = s.body.getContext('2d'); c.clearRect(0, 0, W, H); c.drawImage(...src, 0, 0, W, H); }
  const gw = Math.round(w / 5), gh = Math.round(h / 5); if (s.glow.width !== gw) { s.glow.width = gw; s.glow.height = gh; }
  const g = s.glow.getContext('2d'); g.clearRect(0, 0, gw, gh); g.drawImage(...src, 0, 0, gw, gh);
}
let painted = false, prev = 0;
const loop = (now) => {
  const t = still ? 0 : now / 1000, dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  // Critically damped, can be reversed at any moment
  turn.now += (turn.goal - turn.now) * (still ? 1 : 1 - Math.exp(-7 * dt));
  for (const [k, s] of Object.entries(screens)) if (s.seen && !(k === 'stats' && painted)) paint(s, t);
  painted = true;
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
