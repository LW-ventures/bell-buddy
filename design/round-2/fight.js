import * as THREE from 'three';
import { bellGeometry } from './bell-geometry.js';

const families = {
  league: { family: "'League Gothic Variable'", cap: 0.72, min: 75, max: 100, wght: 400 },
  archivo: { family: "'Archivo Variable'", cap: 0.686, min: 62, max: 125, wght: 900 },
};

/** Wood type: every line fills the width at a given cap height, first through the font's width axis, then by stretching. */
export function fitLines(root) {
  root.querySelectorAll('.fit').forEach((el) => {
    const f = families[el.dataset.font];
    const text = el.textContent.trim();
    el.innerHTML = '';
    const s = el.appendChild(document.createElement('span'));
    s.textContent = text;
    const cap = Number(el.dataset.cap);
    s.style.font = `${f.wght} ${cap / f.cap}px/1 ${f.family}`;
    const room = el.clientWidth;
    let lo = f.min, hi = f.max;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      s.style.fontStretch = `${mid}%`;
      if (s.offsetWidth > room) hi = mid; else lo = mid;
    }
    s.style.transform = `scaleX(${room / s.getBoundingClientRect().width * (el.getBoundingClientRect().width / room)})`;
    // Only the capitals count for the spacing, umlaut dots may stand out
    const box = cap / f.cap;
    el.style.height = `${cap}px`;
    s.style.marginTop = `${-(box - cap) / 2 - box * 0.012}px`;
  });
}

/** Two bells crashing into each other, rendered once and turned into a halftone. */
export function halftone(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = 2;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  r.setSize(w, h);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, w / h, 0.1, 50);
  cam.position.set(0, 0.2, 8.2);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 1.5));
  const l = new THREE.DirectionalLight(0xffffff, 5.2);
  l.position.set(-5, 6, 1.6);
  scene.add(l);
  const geo = bellGeometry(96), mat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.42, metalness: 0.1 });
  // Diagonal, handles hooked into each other
  [[-1.5, -0.2, -1.16, 0.3, 0], [1.5, 0.72, Math.PI - 1.16, 0.3, 0.25]].forEach(([x, y, rz, ry, z]) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(0, ry, rz);
    m.scale.setScalar(1.12);
    scene.add(m);
  });
  r.render(scene, cam);
  const tmp = document.createElement('canvas');
  tmp.width = w; tmp.height = h;
  const t = tmp.getContext('2d', { willReadFrequently: true });
  t.drawImage(r.domElement, 0, 0, w, h);
  const px = t.getImageData(0, 0, w, h).data;
  r.dispose(); r.forceContextLoss();

  canvas.width = w * dpr; canvas.height = h * dpr;
  const c = canvas.getContext('2d');
  c.scale(dpr, dpr);
  c.fillStyle = '#000';
  const step = 4.6, a = Math.PI / 4, R = Math.hypot(w, h);
  for (let i = -R; i < R; i += step) for (let j = -R; j < R; j += step) {
    const x = w / 2 + i * Math.cos(a) - j * Math.sin(a), y = h / 2 + i * Math.sin(a) + j * Math.cos(a);
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const k = ((y | 0) * w + (x | 0)) * 4;
    if (px[k + 3] < 100) continue;
    const lum = (px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11) / 255;
    const rad = step * 0.78 * Math.sqrt(Math.min(1, Math.max(0, 1.12 - lum * 1.15)));
    c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
  }
}
