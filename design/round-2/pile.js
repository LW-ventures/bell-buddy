import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { bellGeometry } from './bell-geometry.js';

// Colour = muscle, size and number = weight. 24 sets done this week.
const RED = '#f23a25', BLUE = '#2140e8', YELLOW = '#ffcf1a', PINK = '#ff9cc8', CREAM = '#fff4e2';
const done = [
  ...Array(4).fill([BLUE, 10]), ...Array(5).fill([BLUE, 6]), // Beine
  ...Array(3).fill([RED, 10]), ...Array(3).fill([RED, 4]), // Schultern
  ...Array(3).fill([YELLOW, 10]), // Rücken
  ...Array(3).fill([PINK, 10]), // Brust
  ...Array(3).fill([CREAM, 6]), // Rumpf
];
const radius = { 4: 0.84, 6: 1.0, 10: 1.24 };
const SHELF = 104, UNITS = 10;

let seed = 11;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

function face(color, kg) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = color; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = color === CREAM || color === YELLOW || color === PINK ? '#141b4d' : '#fff';
  g.font = "800 128px 'Unbounded Variable'";
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // Printed on both sides of the body
  for (const x of [256, 768]) g.fillText(kg, x, 236);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.offset.x = 0.25;
  t.anisotropy = 8;
  return t;
}

export function startPile(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight, px = w / UNITS, H = h / px;
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.setSize(w, h, false);
  r.toneMapping = THREE.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  const dist = H / 2 / Math.tan(THREE.MathUtils.degToRad(11));
  const cam = new THREE.PerspectiveCamera(22, w / h, 1, 200);
  cam.position.z = dist;
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.5);
  sun.position.set(-7, 14, 13);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 13, bottom: -13, near: 1, far: 50 });
  sun.shadow.radius = 7; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const DEPTH = 2.9, floorY = (-H / 2 + SHELF / px) * ((dist - DEPTH) / dist);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 60), new THREE.ShadowMaterial({ color: 0x1a3f8f, opacity: 0.3 }));
  wall.position.z = -DEPTH - 0.1; wall.receiveShadow = true;
  const floor = wall.clone();
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, floorY, 0);
  scene.add(wall, floor);

  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -30, 0), allowSleep: true });
  world.solver.iterations = 18;
  world.defaultContactMaterial.friction = 0.12;
  world.defaultContactMaterial.restitution = 0.18;
  const plane = (x, y, z, ax, ay) => {
    const b = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() });
    b.position.set(x, y, z); b.quaternion.setFromEuler(ax, ay, 0); world.addBody(b);
  };
  const half = (UNITS / 2) * ((dist - DEPTH * 0.4) / dist);
  plane(0, floorY, 0, -Math.PI / 2, 0);
  plane(-half, 0, 0, 0, Math.PI / 2);
  plane(half, 0, 0, 0, -Math.PI / 2);
  plane(0, 0, -DEPTH, 0, 0);
  plane(0, 0, DEPTH, 0, Math.PI);

  const geo = bellGeometry(64), mats = {};
  const order = done.map((d) => [rnd(), d]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const items = order.map(([color, kg], i) => {
    const s = radius[kg];
    const key = color + kg;
    mats[key] ??= new THREE.MeshPhysicalMaterial({ map: face(color, kg), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22 });
    const mesh = new THREE.Mesh(geo, mats[key]);
    mesh.scale.setScalar(s); mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
    const b = new CANNON.Body({ mass: kg, angularDamping: 0.35, linearDamping: 0.04, sleepSpeedLimit: 0.25, sleepTimeLimit: 0.4 });
    b.addShape(new CANNON.Sphere(s));
    [[-0.7, 1.02], [-0.62, 1.4], [-0.22, 1.6], [0.22, 1.6], [0.62, 1.4], [0.7, 1.02]].forEach(([x, y]) => b.addShape(new CANNON.Sphere(0.19 * s), new CANNON.Vec3(x * s, y * s, 0)));
    b.position.set((rnd() - 0.5) * 5.5, H / 2 + 3 + i * 2.7, (rnd() - 0.5) * 1.6);
    b.quaternion.setFromEuler((rnd() - 0.5) * 0.9, (rnd() - 0.5) * 1.3, (rnd() - 0.5) * 3.4);
    b.angularVelocity.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 4 - 2);
    world.addBody(b);
    return { mesh, b };
  });

  const draw = () => {
    items.forEach(({ mesh, b }) => { mesh.position.copy(b.position); mesh.quaternion.copy(b.quaternion); });
    r.render(scene, cam);
  };
  const settle = () => { for (let i = 0; i < 900; i++) world.step(1 / 90); draw(); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return settle();
  let last = performance.now(), left = 14;
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; left -= dt;
    world.step(1 / 90, dt, 6);
    draw();
    if (left > 0) requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
