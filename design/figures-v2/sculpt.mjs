/**
 * Sculpts both training figures from anatomical volumes: male.bin and female.bin next to this file.
 * Units are metres, y is up, the figure faces +z. Everything is modelled on the +x side and mirrored.
 * Run: node design/figures-v2/sculpt.mjs male && node design/figures-v2/sculpt.mjs female
 */
import { writeFileSync } from 'node:fs';

const KIND = process.argv[2] === 'female' ? 'female' : 'male', FEMALE = KIND === 'female';
/** Picks the value for the figure being built: male, female */
const mf = (m, f) => (FEMALE ? f : m);
const OUT = new URL(`./${KIND}.bin`, import.meta.url);
const CELL = 0.0088;

// ---------- small vector helpers
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// ---------- skeleton (rest pose: arms 40 degrees out)
const T = (40 * Math.PI) / 180;
const ARM = [Math.sin(T), -Math.cos(T), 0], OUTW = [Math.cos(T), Math.sin(T), 0], FRONT = [0, 0, 1];
const S = [mf(0.187, 0.168), 1.468, -0.012];
const arm = (t, o = 0, f = 0) => add(add(add(S, mul(ARM, t)), mul(OUTW, o)), mul(FRONT, f));
const HIP = [mf(0.095, 0.098), 0.945, 0], KNEE = [0.115, 0.505, 0.006], ANKLE = [0.125, 0.085, -0.018];
const side = (name, parent, p) => [['L', 1], ['R', -1]].map(([s, m]) => ({ name: name + s, parent: parent === 'chest' || parent === 'hips' ? parent : parent + s, p: [p[0] * m, p[1], p[2]] }));
const [clL, clR] = side('clav', 'chest', [0.03, 1.475, 0]), [uaL, uaR] = side('upperArm', 'clav', S), [faL, faR] = side('foreArm', 'upperArm', arm(0.29)), [haL, haR] = side('hand', 'foreArm', arm(0.55));
const [thL, thR] = side('thigh', 'hips', HIP), [shL, shR] = side('shin', 'thigh', KNEE), [ftL, ftR] = side('foot', 'shin', ANKLE);
const bones = [
  { name: 'hips', parent: null, p: [0, 0.965, 0] }, { name: 'spine', parent: 'hips', p: [0, 1.06, -0.02] }, { name: 'chest', parent: 'spine', p: [0, 1.22, -0.025] },
  { name: 'neck', parent: 'chest', p: [0, 1.51, -0.02] }, { name: 'head', parent: 'neck', p: [0, 1.615, 0] },
  clL, uaL, faL, haL, clR, uaR, faR, haR, thL, shL, ftL, thR, shR, ftR,
];
const boneIndex = Object.fromEntries(bones.map((b, i) => [b.name, i]));

// ---------- volumes
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const GROUPS = ['shoulders', 'chest', 'back', 'arms', 'core', 'legs', 'neutral'];
const parts = [];
function field(p) {
  const q = [Math.abs(p[0]), p[1], p[2]];
  let d = 1e3;
  for (const s of parts) { const e = s.sdf(q); d = s.op > 0 ? smin(d, e, s.k * 2) : -smin(-d, e, s.k * 2); }
  return Math.max(d, 0.001 - p[1]);
}
/** Ellipsoid with its own axes, default world axes */
const ell = (c, r, ax) => { const A = ax && [norm(ax[0]), norm(ax[1]), norm(ax[2])]; return (p) => {
  let d = sub(p, c); if (A) d = [dot(d, A[0]), dot(d, A[1]), dot(d, A[2])];
  const a = Math.hypot(d[0] / r[0], d[1] / r[1], d[2] / r[2]), b = Math.hypot(d[0] / r[0] ** 2, d[1] / r[1] ** 2, d[2] / r[2] ** 2);
  return b < 1e-9 ? -Math.min(...r) : (a * (a - 1)) / b; }; };
/** Tapered capsule */
const cone = (a, b, r1, r2) => { const ba = sub(b, a), l2 = dot(ba, ba); return (p) => { const h = Math.min(1, Math.max(0, dot(sub(p, a), ba) / l2)); return len(sub(sub(p, a), mul(ba, h))) - (r1 + (r2 - r1) * h); }; };
const tilt = (deg, axis = 'z') => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return axis === 'z' ? [[c, s, 0], [-s, c, 0], [0, 0, 1]] : axis === 'x' ? [[1, 0, 0], [0, c, s], [0, -s, c]] : [[c, 0, -s], [0, 1, 0], [s, 0, c]]; };
const armAx = [ARM, OUTW, FRONT];
const P = (bone, groups, sdf, k = 0.02, op = 1, over = 1) => parts.push({ bone, groups, sdf, k, op, over });
const Cut = (sdf, k) => P(null, {}, sdf, k, -1);

// torso
P('chest', { back: 0.5, chest: 0.5 }, ell([0, 1.32, -0.008], [mf(0.146, 0.126), 0.178, mf(0.1, 0.09)]));
P('chest', { shoulders: 0.7, chest: 0.3 }, cone([0.02, 1.478, 0.0], [mf(0.155, 0.136), 1.482, -0.015], mf(0.043, 0.036), mf(0.036, 0.029)), 0.03);
P('spine', { core: 1 }, ell([0, 1.13, 0], [mf(0.12, 0.1), 0.15, mf(0.082, 0.074)]), 0.045);
P('hips', { legs: 0.55, core: 0.45 }, ell([0, 0.985, -0.006], [mf(0.138, 0.142), 0.088, 0.086]), 0.045);
P('chest', { back: 1 }, cone([mf(0.142, 0.116), 1.385, -0.04], [mf(0.088, 0.072), 1.15, -0.04], mf(0.06, 0.05), 0.03), 0.022);
P('chest', { back: 1 }, ell([0.078, 1.405, -0.072], [0.07, 0.085, 0.043], tilt(16)), 0.013);
P('chest', { back: 1 }, ell([0.026, 1.36, -0.093], [0.034, 0.15, 0.027], tilt(-7)), 0.011);
P('spine', { back: 0.8, core: 0.2 }, cone([0.034, 1.24, -0.078], [0.036, 1.02, -0.066], 0.037, 0.037), 0.013);
P('chest', { shoulders: 0.6, back: 0.4 }, cone([0.02, 1.572, -0.03], [mf(0.14, 0.124), 1.495, -0.032], mf(0.03, 0.023), mf(0.033, 0.026)), 0.035);
P('chest', { chest: 1 }, ell([mf(0.076, 0.068), mf(1.383, 1.368), mf(0.066, 0.062)], [mf(0.087, 0.07), mf(0.064, 0.062), mf(0.045, 0.052)], tilt(mf(14, 6))), mf(0.017, 0.026));
P('chest', { chest: 1 }, cone([0.085, 1.39, mf(0.066, 0.05)], [mf(0.168, 0.148), 1.432, 0.024], mf(0.04, 0.032), mf(0.03, 0.025)), 0.02);
P('chest', { core: 0.6, back: 0.4 }, ell([mf(0.122, 0.103), 1.245, 0.03], [mf(0.026, 0.018), 0.055, 0.042], tilt(-20)), 0.022);
P('spine', { core: 1 }, ell([mf(0.1, 0.086), 1.085, 0.01], [mf(0.038, 0.032), 0.09, 0.055], tilt(-6)), 0.03);
for (const [y, z, h] of [[1.268, mf(0.08, 0.071), 0.036], [1.2, mf(0.081, 0.071), 0.038], [1.13, mf(0.077, 0.069), 0.04]]) P('spine', { core: 1 }, ell([0.035, y, z], [mf(0.038, 0.034), h, mf(0.021, 0.0165)]), mf(0.013, 0.018));
P('hips', { core: 1 }, ell([0.028, 1.045, 0.07], [0.034, 0.062, 0.022], tilt(8)), 0.014);
P('hips', { legs: 1 }, ell([0.07, 0.945, -0.066], [0.08, 0.085, 0.062], tilt(-10)), 0.018);
// Shorts: fabric reads a little cooler than the skin below it
const hem = (f, y) => (p) => { const a = f(p), b = y - p[1], k = 0.014, h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k * 0.25; };
P('hips', { legs: 0.6, neutral: 0.1 }, ell([0, 0.95, -0.004], [mf(0.158, 0.163), 0.088, 0.108]), 0.03, 1, 4);
P('hips', { legs: 0.6, neutral: 0.1 }, ell([0, 0.9, 0.0], [0.07, 0.06, 0.09]), 0.03, 1, 4);
P('hips', { legs: 0.6, neutral: 0.1 }, ell([0.066, 0.94, -0.06], [0.088, 0.085, 0.074]), 0.03, 1, 4);
P('thigh', { legs: 0.6, neutral: 0.1 }, hem(cone([0.093, 0.92, 0.002], [0.107, 0.7, 0.002], mf(0.093, 0.092), mf(0.091, 0.082)), mf(0.752, 0.8)), 0.012, 1, 4);
P('chest', { back: 1 }, cone([0, 1.47, -0.078], [0, 1.26, -0.084], 0.018, 0.014), 0.014);
P('spine', { back: 0.8, core: 0.2 }, cone([0, 1.26, -0.084], [0, 1.0, -0.066], 0.014, 0.018), 0.014);
if (FEMALE) { // sports top, reads a little cooler like the shorts
  P('chest', { chest: 0.6, neutral: 0.1 }, (p) => Math.max(smin(ell([0, 1.35, -0.004], [0.134, 0.14, 0.096])(p), ell([0.062, 1.366, 0.062], [0.076, 0.064, 0.056])(p), 0.05), 1.285 - p[1], p[1] - 1.425), 0.004, 1, 4);
  P('chest', { chest: 0.6, neutral: 0.1 }, cone([0.072, 1.415, 0.066], [0.074, 1.5, 0.012], 0.013, 0.013), 0.008, 1, 4);
  P('chest', { chest: 0.6, neutral: 0.1 }, cone([0.074, 1.5, 0.0], [0.05, 1.4, -0.09], 0.013, 0.014), 0.008, 1, 4);
}
// neck and head
P('neck', { neutral: 0.8, shoulders: 0.2 }, cone([0, 1.5, -0.018], [0, 1.625, -0.004], mf(0.054, 0.043), mf(0.05, 0.04)), 0.026);
P('neck', { neutral: 0.7, shoulders: 0.3 }, cone([0.016, 1.505, mf(0.032, 0.024)], [0.05, 1.632, -0.012], mf(0.012, 0.009), mf(0.014, 0.011)), 0.014);
const skin = { neutral: 0.92 }, hot = { neutral: 1.12 }, cool = { neutral: 0.7 }, dark = { neutral: 0.3 };
P('head', skin, ell([0, 1.722, -0.014], [0.071, 0.078, 0.09]), 0.016);
P('head', skin, ell([0, 1.676, 0.02], [mf(0.054, 0.0495), 0.074, 0.056]), 0.016); // face
P('head', skin, cone([0.006, mf(1.61, 1.615), 0.05], [mf(0.047, 0.037), mf(1.646, 1.655), 0.0], mf(0.019, 0.0145), mf(0.017, 0.016)), 0.016); // jaw
P('head', skin, ell([0, mf(1.606, 1.614), 0.0615], [mf(0.018, 0.0125), 0.012, 0.0115]), 0.01); // chin
P('head', skin, ell([mf(0.043, 0.041), 1.678, 0.046], [0.019, mf(0.011, 0.014), 0.02], tilt(-16)), mf(0.01, 0.014)); // cheekbone
if (!FEMALE) Cut(ell([0.0605, 1.648, 0.05], [0.014, 0.022, 0.024]), 0.018); // soft hollow below it
P('head', skin, cone([0.01, 1.713, 0.0715], [0.043, 1.7145, 0.053], mf(0.0095, 0.0045), mf(0.0065, 0.0045)), 0.01); // brow bone
/** Where the face built so far has its surface, seen from the front */
const front = (x, y) => { let z = 0.14; for (let i = 0; i < 60; i++) { const d = field([x, y, z]); if (d < 0.0002) break; z -= d * 0.8; } return z; };
const on = (x, y, out = 0) => [x, y, front(x, y) + out];
Cut(ell(on(0.0305, 1.697, mf(0.004, 0.0065)), [0.0175, 0.0105, 0.0125]), mf(0.007, 0.009)); // eye socket
P('head', hot, ell(on(0.031, 1.6965, mf(-0.0055, -0.0062)), [mf(0.0145, 0.0152), mf(0.0092, 0.0102), 0.0095]), 0.0025); // closed lid
P('head', dark, cone(on(0.0185, 1.6925, -0.0006), on(0.031, 1.6895, -0.0006), 0.0014, 0.0019), 0.0006); // lashes
P('head', dark, cone(on(0.031, 1.6895, -0.0006), on(0.0445, 1.6935, -0.0006), 0.0019, 0.0015), 0.0006);
P('head', dark, cone(on(mf(0.0155, 0.0175), 1.7125, -0.0008), on(0.033, mf(1.7165, 1.7185), -0.0008), mf(0.0034, 0.0016), mf(0.0032, 0.0017)), 0.001); // eyebrow
P('head', dark, cone(on(0.033, mf(1.7165, 1.7185), -0.0008), on(0.047, mf(1.7115, 1.713), -0.0008), mf(0.0032, 0.0017), mf(0.0013, 0.0009)), 0.001);
const base = front(0, 1.664);
P('head', skin, cone([0, 1.704, front(0, 1.704) - 0.003], [0, 1.6675, base + mf(0.0105, 0.0085)], mf(0.0062, 0.0042), mf(0.0078, 0.0056)), mf(0.007, 0.0055)); // nose
P('head', cool, ell([0, 1.6635, base + mf(0.0115, 0.0095)], [mf(0.0092, 0.0076), 0.0075, 0.0085]), 0.004);
P('head', cool, ell([mf(0.0105, 0.009), 1.6615, base + 0.0025], [mf(0.0062, 0.005), mf(0.0058, 0.005), 0.008]), 0.0035);
const lip = mf(0.0036, 0.0046);
P('head', hot, cone(on(0.004, 1.6405, -0.0008), on(0.0225, 1.6365, -0.0006), lip, 0.0018), 0.002); // lips
P('head', hot, cone(on(0, 1.6305, -0.0008), on(0.0185, 1.634, -0.0006), lip * 1.2, 0.002), 0.002);
P('head', dark, cone(on(0, 1.6362, -0.0012), on(0.0235, 1.6364, -0.0004), 0.0014, 0.0011), 0.0004); // mouth line
// Hair reads cold on a thermal camera. It ends at a line forehead to ear and a line ear to nape.
const behind = (f, planes) => (p) => planes.reduce((x, [a, n]) => { const y = dot(sub(a, p), norm(n)), k = 0.004, h = Math.max(k - Math.abs(x - y), 0) / k; return Math.max(x, y) + h * h * k * 0.25; }, f(p));
const hairline = [[[0, mf(1.764, 1.762), 0.066], [mf(-0.12, -0.35), 0.62, -0.78]], [[0, 1.688, 0.008], [0, 0.88, -0.46]]];
if (FEMALE) {
  P('head', dark, behind(ell([0, 1.726, -0.018], [0.0785, 0.0835, 0.0955]), hairline), 0.0015, 1, 3);
  P('head', dark, ell([0, 1.752, -0.121], [0.03, 0.031, 0.027]), 0.006, 1, 3); // bun
} else {
  P('head', dark, behind(ell([0, 1.728, -0.016], [0.0765, 0.0835, 0.0945]), hairline), 0.0015, 1, 3);
  P('head', dark, behind(ell([0, 1.79, 0.018], [0.05, 0.021, 0.056], tilt(-10, 'x')), hairline), 0.012, 1, 3);
}
P('head', cool, ell([0.0745, 1.684, -0.012], [0.0105, mf(0.029, 0.0255), 0.0175], [[0.92, 0, 0.39], [0, 0.98, -0.17], [-0.39, 0.17, 0.92]]), 0.005, 1, 4); // ear
Cut(ell([0.086, 1.688, -0.003], [0.005, 0.015, 0.0085]), 0.004);
// arm
P('upperArm', { shoulders: 1 }, ell(arm(0.05, 0.022, 0), [0.09, mf(0.055, 0.045), mf(0.053, 0.044)], armAx), 0.022);
P('upperArm', { shoulders: 1 }, ell(arm(0.048, 0.0, 0.034), [0.078, mf(0.036, 0.029), mf(0.034, 0.028)], armAx), 0.013);
P('upperArm', { shoulders: 1 }, ell(arm(0.045, 0.004, -0.034), [0.075, mf(0.036, 0.029), mf(0.032, 0.027)], armAx), 0.013);
P('upperArm', { arms: 1 }, cone(arm(0.03), arm(0.285), mf(0.04, 0.033), mf(0.032, 0.027)), 0.022);
P('upperArm', { arms: 1 }, ell(arm(0.178, -0.002, 0.024), [0.09, mf(0.041, 0.031), mf(0.041, 0.032)], armAx), 0.012);
P('upperArm', { arms: 1 }, ell(arm(0.15, -0.012, -0.027), [0.1, mf(0.036, 0.029), mf(0.04, 0.031)], armAx), 0.012);
P('upperArm', { arms: 1 }, ell(arm(0.135, 0.022, -0.02), [0.08, mf(0.028, 0.022), mf(0.033, 0.026)], armAx), 0.012);
P('foreArm', { arms: 1 }, cone(arm(0.288, 0, -0.003), arm(0.54), mf(0.034, 0.028), mf(0.0225, 0.019)), 0.02);
P('foreArm', { arms: 1 }, ell(arm(0.35, 0.018, 0.01), [0.095, mf(0.03, 0.024), mf(0.033, 0.027)], armAx), 0.013);
P('foreArm', { arms: 1 }, ell(arm(0.362, -0.016, 0.002), [0.092, mf(0.028, 0.023), mf(0.034, 0.028)], armAx), 0.013);
P('hand', { neutral: 0.7, arms: 0.3 }, ell(arm(0.592, 0.006, 0), [0.05, 0.017, 0.041], armAx), 0.015);
for (const [f, r, t] of [[-0.031, 0.0135, 0.622], [-0.0105, 0.015, 0.63], [0.0105, 0.0155, 0.632], [0.0315, 0.015, 0.627]]) {
  P('hand', { neutral: 0.7, arms: 0.3 }, cone(arm(t, 0.004, f), arm(t + 0.004, -0.024, f), r, r * 0.95), 0.006);
  P('hand', { neutral: 0.7, arms: 0.3 }, cone(arm(t + 0.004, -0.024, f), arm(t - 0.034, -0.034, f), r * 0.95, r * 0.85), 0.006);
}
P('hand', { neutral: 0.7, arms: 0.3 }, cone(arm(0.57, -0.002, 0.036), arm(0.606, -0.03, 0.05), 0.0155, 0.0125), 0.012);
// leg
P('thigh', { legs: 1 }, cone([0.092, 0.9, -0.002], KNEE, 0.079, mf(0.046, 0.042)), 0.03);
P('thigh', { legs: 1 }, ell([0.105, 0.715, 0.043], [0.04, 0.17, mf(0.037, 0.031)], tilt(-2)), 0.013);
P('thigh', { legs: 1 }, ell([0.146, 0.69, 0.016], [mf(0.033, 0.028), 0.165, 0.045], tilt(3)), 0.013);
P('thigh', { legs: 1 }, ell([0.08, 0.59, 0.03], [mf(0.03, 0.025), 0.072, 0.03], tilt(-8)), 0.012);
P('thigh', { legs: 1 }, ell([0.063, 0.82, -0.008], [0.042, 0.115, 0.058], tilt(-8)), 0.024);
P('thigh', { legs: 1 }, ell([0.128, 0.7, -0.044], [0.032, 0.165, 0.036]), 0.013);
P('thigh', { legs: 1 }, ell([0.084, 0.705, -0.046], [0.031, 0.155, 0.036]), 0.013);
P('thigh', { legs: 0.8, neutral: 0.2 }, ell([0.116, 0.51, 0.04], [0.025, 0.033, 0.018]), 0.013);
P('shin', { legs: 1 }, cone(KNEE, ANKLE, mf(0.044, 0.04), mf(0.027, 0.024)), 0.022);
P('shin', { legs: 1 }, ell([0.096, 0.378, -0.035], [0.032, 0.095, mf(0.037, 0.033)], tilt(4)), 0.013);
P('shin', { legs: 1 }, ell([0.142, 0.39, -0.031], [mf(0.029, 0.026), 0.086, mf(0.034, 0.03)], tilt(-3)), 0.013);
P('shin', { legs: 1 }, ell([0.136, 0.355, 0.02], [0.022, 0.125, 0.023], tilt(3)), 0.014);
P('shin', { legs: 0.6, neutral: 0.4 }, cone([0.119, 0.32, -0.022], [0.125, 0.06, -0.044], 0.02, 0.0155), 0.03);
P('foot', { neutral: 1 }, ell([0.125, 0.036, -0.038], [0.031, 0.038, 0.036]), 0.02);
P('foot', { neutral: 1 }, cone([0.126, 0.07, 0.0], [0.143, 0.03, 0.115], 0.035, 0.022), 0.025);
P('foot', { neutral: 1 }, ell([0.146, 0.022, 0.125], [0.045, 0.021, 0.05], tilt(-8, 'y')), 0.018);
for (const [x, z, r] of [[0.124, 0.176, 0.016], [0.145, 0.178, 0.0125], [0.162, 0.168, 0.0115], [0.176, 0.154, 0.0105]]) P('foot', { neutral: 1 }, cone([x + 0.002, 0.02, z - 0.03], [x, 0.014, z], r, r * 0.95), 0.007);


// ---------- distance field
const grad = (p, e = 0.0012) => norm([field([p[0] + e, p[1], p[2]]) - field([p[0] - e, p[1], p[2]]), field([p[0], p[1] + e, p[2]]) - field([p[0], p[1] - e, p[2]]), field([p[0], p[1], p[2] + e]) - field([p[0], p[1], p[2] - e])]);

// ---------- surface nets on the +x half, then mirrored
const min = [-CELL * 2, -CELL * 1.5, -0.16], max = [0.68, 1.83, 0.22];
const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / CELL) + 1);
const at = (i, j, k) => i + n[0] * (j + n[1] * k);
const vals = new Float32Array(n[0] * n[1] * n[2]).fill(1);
const pos = (i, j, k) => [min[0] + i * CELL, min[1] + j * CELL, min[2] + k * CELL];
const B = 4; // coarse blocks first, only blocks near the surface are evaluated finely
for (let k = 0; k < n[2]; k += B) for (let j = 0; j < n[1]; j += B) for (let i = 0; i < n[0]; i += B) {
  const c = field(pos(i + B / 2, j + B / 2, k + B / 2)), fine = Math.abs(c) < CELL * B * 1.5;
  for (let z = k; z < Math.min(k + B, n[2]); z++) for (let y = j; y < Math.min(j + B, n[1]); y++) for (let x = i; x < Math.min(i + B, n[0]); x++) vals[at(x, y, z)] = fine ? field(pos(x, y, z)) : c;
}
const verts = [], tris = [], cellV = new Int32Array(vals.length).fill(-1);
for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
  let c = 0, sum = [0, 0, 0];
  const v = (x, y, z) => vals[at(i + x, j + y, k + z)];
  const edge = (a, b) => { const va = v(...a), vb = v(...b); if (va < 0 === vb < 0) return; const t = va / (va - vb); sum = add(sum, add(a, mul(sub(b, a), t))); c++; };
  for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { edge([0, a, b], [1, a, b]); edge([a, 0, b], [a, 1, b]); edge([a, b, 0], [a, b, 1]); }
  if (!c) continue;
  let p = add(min, mul(add([i, j, k], mul(sum, 1 / c)), CELL));
  // Pull the vertex onto the real surface so small forms stay crisp
  for (let s = 0; s < 3; s++) { const g = grad(p), d = field(p); p = sub(p, mul(g, Math.max(-CELL * 0.5, Math.min(CELL * 0.5, d)))); }
  cellV[at(i, j, k)] = verts.length; verts.push(p);
}
for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
  const s0 = vals[at(i, j, k)] < 0;
  const quad = (a, b, c, d, flip) => { if (Math.min(a, b, c, d) < 0) return; flip ? tris.push(a, c, b, a, d, c) : tris.push(a, b, c, a, c, d); };
  if (s0 !== vals[at(i + 1, j, k)] < 0) quad(cellV[at(i, j - 1, k - 1)], cellV[at(i, j, k - 1)], cellV[at(i, j, k)], cellV[at(i, j - 1, k)], !s0);
  if (s0 !== vals[at(i, j + 1, k)] < 0) quad(cellV[at(i - 1, j, k - 1)], cellV[at(i - 1, j, k)], cellV[at(i, j, k)], cellV[at(i, j, k - 1)], !s0);
  if (s0 !== vals[at(i, j, k + 1)] < 0) quad(cellV[at(i - 1, j - 1, k)], cellV[at(i, j - 1, k)], cellV[at(i, j, k)], cellV[at(i - 1, j, k)], !s0);
}
// Keep triangles on the +x side, weld the seam onto x = 0 and mirror
const map = new Map(), fp = [], ft = [], twin = [];
const use = (i) => { if (!map.has(i)) { const p = verts[i].slice(); if (p[0] < CELL * 0.75) p[0] = 0; map.set(i, fp.length); fp.push(p); } return map.get(i); };
for (let t = 0; t < tris.length; t += 3) {
  const v = [tris[t], tris[t + 1], tris[t + 2]];
  if (v.every((i) => verts[i][0] < CELL * 0.75)) continue;
  if (v.some((i) => verts[i][0] < -CELL * 0.5)) continue;
  ft.push(...v.map(use));
}
// Finer triangles where the face needs them: split marked edges, then pull the new points onto the surface
for (let pass = 0; pass < 3; pass++) {
  const wanted = (p) => p[1] > 1.585 && (pass === 0 ? p[2] > -0.04 : (p[2] > 0.035 && p[0] < 0.066 && p[1] < 1.77 && (pass === 1 || (p[1] > 1.622 && p[1] < 1.725 && p[0] < 0.052)))), mid = new Map(), out = [];
  const split = (a, b) => {
    const key = a < b ? `${a},${b}` : `${b},${a}`;
    if (mid.has(key)) return mid.get(key);
    let p = mul(add(fp[a], fp[b]), 0.5), id = -1;
    if (wanted(p)) {
      const seam = fp[a][0] === 0 && fp[b][0] === 0;
      for (let s = 0; s < 4; s++) { let g = grad(p, 0.0006); if (seam) g = norm([0, g[1], g[2]]); p = sub(p, mul(g, Math.max(-0.003, Math.min(0.003, field(p))))); if (seam) p[0] = 0; }
      if (p[0] < 0) p[0] = 0;
      id = fp.push(p) - 1;
    }
    mid.set(key, id); return id;
  };
  for (let t = 0; t < ft.length; t += 3) {
    let v = [ft[t], ft[t + 1], ft[t + 2]], m = [split(v[0], v[1]), split(v[1], v[2]), split(v[2], v[0])];
    const count = m.filter((x) => x >= 0).length;
    if (count === 0) { out.push(...v); continue; }
    if (count === 3) { out.push(v[0], m[0], m[2], m[0], v[1], m[1], m[2], m[1], v[2], m[0], m[1], m[2]); continue; }
    // Rotate so that the first edge is split, and with two split edges the third one is not
    while (count === 1 ? m[0] < 0 : m[2] >= 0) { v = [v[1], v[2], v[0]]; m = [m[1], m[2], m[0]]; }
    if (count === 1) out.push(v[0], m[0], v[2], m[0], v[1], v[2]);
    else out.push(v[0], m[0], v[2], m[0], m[1], v[2], m[0], v[1], m[1]);
  }
  ft.length = 0; for (const x of out) ft.push(x);
}
const half = fp.length;
for (let i = 0; i < half; i++) twin[i] = fp[i][0] === 0 ? i : fp.push([-fp[i][0], fp[i][1], fp[i][2]]) - 1;
for (let t = 0, e = ft.length; t < e; t += 3) ft.push(twin[ft[t]], twin[ft[t + 2]], twin[ft[t + 1]]);

// ---------- vertex data
const N = fp.length, normals = new Int8Array(N * 4), position = new Int16Array(N * 4), skinI = new Uint8Array(N * 4), skinW = new Uint8Array(N * 4), heatA = new Uint8Array(N * 4), heatB = new Uint8Array(N * 4);
const boneNames = [...new Set(parts.map((s) => s.bone).filter(Boolean))], paired = new Set(['clav', 'upperArm', 'foreArm', 'hand', 'thigh', 'shin', 'foot']);
fp.forEach((p, i) => {
  const face = p[1] > 1.6 && p[2] > 0.03, g = grad(p, face ? 0.0007 : 0.0012), q = [Math.abs(p[0]), p[1], p[2]], s = p[0] >= 0 ? 'L' : 'R';
  if (p[0] === 0) { g[0] = 0; const l = len(g) || 1; g[1] /= l; g[2] /= l; }
  position.set(p.map((x) => Math.round((x / 2) * 32767)), i * 4); normals.set(g.map((x) => Math.round(x * 127)), i * 4);
  const db = {}, w = {}; const gw = Object.fromEntries(GROUPS.map((x) => [x, 0])); let gs = 0;
  for (const part of parts) if (part.bone) {
    const d = Math.max(0, part.sdf(q)); db[part.bone] = Math.min(db[part.bone] ?? 9, d);
    const h = Math.exp(-d / (p[1] > 1.6 ? 0.0022 : 0.0095)) * part.over; gs += h; for (const k in part.groups) gw[k] += part.groups[k] * h;
  }
  const soft = { hips: 0.03, spine: 0.034, chest: 0.034, neck: 0.02, head: 0.014, upperArm: 0.02, foreArm: 0.015, hand: 0.011, thigh: 0.028, shin: 0.018, foot: 0.014 };
  for (const b of boneNames) w[paired.has(b) ? b + s : b] = Math.exp(-db[b] / soft[b]);
  // The clavicle carries the top of the shoulder so that raised arms keep their shape
  const cl = Math.max(0, 1 - len(sub(q, [0.13, 1.49, -0.015])) / 0.13); w['clav' + s] = cl * cl * 1.1;
  const top = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), ws = top.reduce((a, x) => a + x[1], 0);
  let rest = 255; top.forEach(([b, x], j) => { const v = j === 3 ? rest : Math.min(rest, Math.round((x / ws) * 255)); rest -= v; skinI[i * 4 + j] = boneIndex[b]; skinW[i * 4 + j] = v; });
  if (rest > 0) skinW[i * 4] += rest;
  let ao = 0; for (const e of face ? [0.005, 0.012, 0.03] : [0.012, 0.03, 0.06]) ao += Math.max(0, Math.min(1, field(add(p, mul(g, e))) / e)) / 3;
  GROUPS.forEach((k, j) => { (j < 4 ? heatA : heatB)[i * 4 + (j % 4)] = Math.round(Math.min(1, gw[k] / gs) * 255); });
  heatB[i * 4 + 3] = Math.round(ao * 255);
});

// ---------- file: uint32 header length, JSON header, then 4-byte aligned blocks
const index = N < 65536 ? new Uint16Array(ft) : new Uint32Array(ft);
const blocks = { position, normal: normals, skinIndex: skinI, skinWeight: skinW, heatA, heatB, index };
let offset = 0; const layout = {};
for (const [k, a] of Object.entries(blocks)) { layout[k] = { type: a.constructor.name, offset, length: a.length }; offset += Math.ceil(a.byteLength / 4) * 4; }
let head = JSON.stringify({ groups: GROUPS, bones, kind: KIND, arm: { dir: ARM, grip: 0.62 }, layout }); while ((head.length + 4) % 4) head += ' ';
const buf = Buffer.alloc(4 + head.length + offset); buf.writeUInt32LE(head.length, 0); buf.write(head, 4, 'latin1');
for (const [k, a] of Object.entries(blocks)) Buffer.from(a.buffer).copy(buf, 4 + head.length + layout[k].offset);
writeFileSync(OUT, buf);
console.log(`${KIND}: ${N} vertices, ${ft.length / 3} triangles, ${(buf.length / 1024).toFixed(0)} KB`);
