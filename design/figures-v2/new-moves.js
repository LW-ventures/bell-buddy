// Movements for the second programme (goblet, floorpress, rearfly) and for holidays without equipment.
// Same conventions as ../thermal/figure/exercises.js.
import { rep } from '../thermal/figure/exercises.js';
const mix = (a, b, t) => a + (b - a) * t;
const deg = Math.PI / 180;
const both = (f) => ({ L: f(1), R: f(-1) });

/** Goblet squat: the bell stays in front of the breastbone, both hands on the sides of the handle. */
export const goblet = (t) => {
  const u = rep(t, 0.48, 0.06), y = mix(0.94, 0.52, u), z = mix(0, -0.19, u), pitch = mix(0, 26, u) * deg;
  const g = [0, y + Math.cos(pitch) * 0.36 + 0.02, z + Math.sin(pitch) * 0.36 + mix(0.23, 0.25, u)];
  return {
    hips: { p: [0, y, z], pitch: pitch / deg }, neck: { pitch: -8 * u },
    feet: both((m) => ({ p: [0.19 * m, 0.085, 0], yaw: 22, knee: [0.45 * m, 0, 1] })),
    hands: both((m) => ({ p: [0.05 * m, g[1], g[2]], elbow: [0.5 * m, -1, 0], palm: [-m, 0, 0] })),
    bell: { p: g, dir: [0, -1, 0], axis: [1, 0, 0], size: 0.1 },
  };
};

const supineFeet = (z) => both((m) => ({ p: [0.16 * m, 0.085, z], yaw: 6, knee: [0.12 * m, 1, 0.3] }));

/** One-arm floor press: the upper arm touches the floor between repetitions. */
export const floorpress = (t) => {
  const u = rep(t, 0.42, 0.08), p = [mix(-0.4, -0.21, u), mix(0.4, 0.735, u), mix(-0.38, -0.47, u)];
  return {
    hips: { p: [0, 0.12, 0], pitch: -90 }, neck: { pitch: 6 }, feet: supineFeet(0.44),
    hands: { L: { p: [0.44, 0.06, -0.12], elbow: [1, 0.1, 0] }, R: { p, elbow: [-1, -0.7, 0.5], palm: [-0.5, 0, 0.85], along: [0, 1, 0] } },
    bell: { p, dir: [-0.8, -0.45, -0.4], axis: [-0.5, 0, 0.85] },
  };
};

/** Bent-over reverse fly, the other hand rests on a chair like in the row. */
export const rearfly = (t) => {
  const u = rep(t, 0.42, 0.08), a = mix(4, 80, u) * deg, p = [-0.19 - Math.sin(a) * 0.59, 1.06 - Math.cos(a) * 0.59, 0.25];
  return {
    hips: { p: [0, 0.87, -0.22], pitch: 66 }, neck: { pitch: -16 }, head: { pitch: -10 }, clav: { L: {}, R: { forward: mix(10, -10, u) } },
    feet: { L: { p: [0.14, 0.085, 0.02], yaw: 6, knee: [0.15, 0, 1] }, R: { p: [-0.15, 0.085, -0.22], yaw: 10, knee: [-0.15, 0, 1] } },
    hands: { L: { p: [0.17, 0.545, 0.44], elbow: [1, 0, -0.5], palm: [0.3, 0, 1], along: [0, -1, 0] }, R: { p, elbow: [-0.2, 1, -0.4], palm: [0, 0, 1] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1], size: 0.088 },
    props: [{ type: 'box', p: [0.18, 0.24, 0.5], size: [0.42, 0.48, 0.4] }],
  };
};

/** Split squat on the floor, no chair. */
export const lunge = (t) => {
  const u = rep(t, 0.48, 0.06), y = mix(0.86, 0.53, u), z = mix(-0.08, -0.12, u);
  return {
    hips: { p: [0, y, z], pitch: mix(3, 9, u) }, neck: { pitch: -4 },
    feet: { L: { p: [0.1, 0.085, 0.27], yaw: 4, knee: [0.05, 0, 1] }, R: { p: [-0.1, 0.17, -0.5], yaw: 0, pitch: mix(48, 62, u), knee: [0, -0.6, 1] } },
    hands: both((m) => ({ p: [0.2 * m, y + 0.06, z + 0.06], elbow: [m, 0, -0.5] })),
  };
};

/** Pike push-up: hips high, the head travels towards the floor in front of the hands. */
export const pike = (t) => {
  const u = rep(t, 0.45, 0.04);
  return {
    hips: { p: [0, mix(0.86, 0.75, u), mix(-0.5, -0.42, u)], pitch: mix(135, 141, u) }, neck: { pitch: 6 }, clav: both(() => ({ up: 16 })),
    feet: both((m) => ({ p: [0.1 * m, 0.14, -0.93], pitch: 58, yaw: 0, knee: [0.05 * m, 0, 1] })),
    hands: both((m) => ({ p: [0.29 * m, 0.065, 0.2], elbow: [0.8 * m, 0.1, -0.7], palm: [0.35 * m, 0, 1], along: [0, -1, 0] })),
  };
};

/** Glute bridge: shoulders and feet stay on the floor. */
export const bridge = (t) => {
  const u = rep(t, 0.4, 0.18), y = mix(0.115, 0.42, u), c = (0.115 - y) / 0.5, a = Math.acos(c) / deg, z = -0.5 + Math.sqrt(1 - c * c) * 0.5;
  return {
    hips: { p: [0, y, z], pitch: -a }, neck: { pitch: (a - 90) * 0.6 + 4 }, head: { pitch: (a - 90) * 0.4 }, feet: supineFeet(0.38),
    hands: both((m) => ({ p: [0.36 * m, 0.055, 0.02], elbow: [m, 0.1, 0] })),
  };
};

/** Face down, chest lifted: the arms pull from overhead to the ribs. */
export const prone = (t) => {
  const u = rep(t, 0.45, 0.14);
  return {
    hips: { p: [0, 0.115, 0], pitch: 90 }, spine: { pitch: -9 }, chest: { pitch: -9 }, neck: { pitch: -4 }, clav: both(() => ({ up: mix(18, 0, u) })),
    feet: both((m) => ({ p: [0.1 * m, 0.1, -0.85], pitch: 150, yaw: 0, knee: [0.05 * m, -1, 0] })),
    hands: both((m) => ({ p: [mix(0.25, 0.47, u) * m, mix(0.27, 0.25, u), mix(1.03, 0.6, u)], elbow: [mix(1, 0.5, u) * m, 0.1, mix(-0.3, -1, u)] })),
  };
};

/** High plank, one hand taps the other shoulder. */
export const taps = (t) => {
  const u = rep(t, 0.42, 0.1), ankle = [0.14, -1.3], sy = 0.63, phi = Math.asin((sy - ankle[0]) / 1.375);
  const foot = (m) => ({ p: [0.21 * m, ankle[0], ankle[1]], pitch: 62, yaw: 0, knee: [0.05 * m, -1, 0] });
  return {
    hips: { p: [0, ankle[0] + Math.sin(phi) * 0.875, ankle[1] + Math.cos(phi) * 0.875], pitch: 90 - phi / deg }, neck: { pitch: -8 }, clav: both(() => ({ forward: 10 })),
    feet: both(foot),
    hands: { L: { p: [0.17, 0.065, 0.02], elbow: [0.6, 0.2, -0.8], palm: [0.3, 0, 1], along: [0, -1, 0] },
      R: { p: [mix(-0.2, 0.1, u), 0.065 + 0.41 * u, mix(0.02, 0.09, u)], elbow: [-0.9, -0.2, mix(-0.6, 0.2, u)], ...(u < 0.2 ? { palm: [-0.3, 0, 1], along: [0, -1, 0] } : {}) } },
  };
};

/** Dips on a chair, knees bent. */
export const dips = (t) => {
  const u = rep(t, 0.48, 0.04), y = mix(0.5, 0.27, u);
  return {
    hips: { p: [0, y, 0.02], pitch: 3 }, clav: both(() => ({ up: mix(0, 12, u) })),
    feet: both((m) => ({ p: [0.12 * m, 0.085, 0.56], yaw: 6, knee: [0.08 * m, 1, 0.4] })),
    hands: both((m) => ({ p: [0.24 * m, 0.535, -0.16], elbow: [0.25 * m, 0, -1], palm: [m, 0, 0], along: [0, -1, 0] })),
    props: [{ type: 'box', p: [0, 0.235, -0.31], size: [0.66, 0.47, 0.4] }],
  };
};

export const meta = {
  goblet: { at: [0, 0.9, 0.05], size: [1.15, 1.85], yaw: 42, seconds: 3.4 },
  floorpress: { at: [-0.05, 0.42, -0.15], size: [1.75, 1.05], yaw: -62, seconds: 3.2 },
  rearfly: { at: [-0.12, 0.68, 0.1], size: [1.5, 1.55], yaw: -40, seconds: 3.2 },
  lunge: { at: [0, 0.85, -0.1], size: [1.2, 1.8], yaw: 52, seconds: 3.2 },
  pike: { at: [0, 0.48, -0.35], size: [1.6, 1.15], yaw: 62, seconds: 3.2 },
  bridge: { at: [0, 0.32, -0.15], size: [1.75, 0.95], yaw: 68, seconds: 3.2 },
  prone: { at: [0, 0.2, 0.05], size: [2.05, 0.8], yaw: 52, seconds: 3.6 },
  taps: { at: [0, 0.45, -0.5], size: [1.6, 1.2], yaw: 38, seconds: 2.6 },
  dips: { at: [0, 0.6, 0.1], size: [1.45, 1.5], yaw: 58, seconds: 3 },
};
