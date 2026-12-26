import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const looks = {
  a: { color: 0x9a9ea3, metalness: 1, roughness: 0.34, env: 0.85, key: 0xffd9a0, rim: 0xff9d1f },
  b: { color: 0x2338c9, metalness: 0, roughness: 0.62, env: 0.9, key: 0xffffff, rim: 0xffffff },
  c: { color: 0x0c0c0f, metalness: 0.3, roughness: 0.2, clearcoat: 1, env: 0.5, key: 0xffffff, rim: 0xff2418 },
};
let renderer, scene, camera, group, mat, key, rim, raf;

function init() {
  renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  camera.position.set(0, 0.9, 7.6);
  camera.lookAt(0, 0.28, 0);
  mat = new THREE.MeshPhysicalMaterial();
  group = new THREE.Group();
  // Body: sphere with a flat base, turned on a lathe
  const pts = [new THREE.Vector2(0, -0.86)];
  for (let i = 0; i <= 60; i++) {
    const t = -1.03 + (i / 60) * (Math.PI / 2 + 1.03);
    pts.push(new THREE.Vector2(Math.cos(t), Math.sin(t)));
  }
  group.add(new THREE.Mesh(new THREE.LatheGeometry(pts, 96), mat));
  const v = (x, y) => new THREE.Vector3(x, y, 0);
  const curve = new THREE.CatmullRomCurve3([v(-0.6, 0.55), v(-0.74, 1.0), v(-0.68, 1.42), v(-0.4, 1.62), v(0, 1.65), v(0.4, 1.62), v(0.68, 1.42), v(0.74, 1.0), v(0.6, 0.55)]);
  group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 120, 0.165, 28), mat));
  group.position.y = -0.1;
  scene.add(group);
  key = new THREE.DirectionalLight(0xffffff, 2);
  key.position.set(-3, 5, 4);
  rim = new THREE.DirectionalLight(0xffffff, 5);
  rim.position.set(4, 1.5, -3);
  scene.add(key, rim);
}

export function mountBell(host, variant) {
  if (!renderer) init();
  const { env, key: k, rim: r, color, ...rest } = looks[variant];
  mat.setValues({ clearcoat: 0, ...rest });
  mat.color.set(color);
  mat.envMapIntensity = env;
  scene.environmentIntensity = env;
  key.color.set(k);
  rim.color.set(r);
  host.append(renderer.domElement);
  cancelAnimationFrame(raf);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let drag = 0, last = null, angle = 0.5;
  const el = renderer.domElement;
  el.onpointerdown = (e) => { last = e.clientX; el.setPointerCapture(e.pointerId); };
  el.onpointermove = (e) => { if (last !== null) { drag = (e.clientX - last) * 0.012; angle += drag; last = e.clientX; } };
  el.onpointerup = el.onpointercancel = () => { last = null; };
  const loop = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (w && h) {
      const s = renderer.getSize(new THREE.Vector2());
      if (s.x !== w || s.y !== h) { renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix(); }
      if (last === null && !still) angle += 0.004;
      group.rotation.y = angle;
      renderer.render(scene, camera);
    }
    raf = requestAnimationFrame(loop);
  };
  loop();
}
