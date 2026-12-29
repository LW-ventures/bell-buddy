// Movements as functions of a phase 0..1 (one repetition). Coordinates in metres, angles in degrees.
const mix = (a, b, t) => a + (b - a) * t;
const deg = Math.PI / 180;
/** Smooth 0 -> 1 -> 0 over one repetition; up and down can take different shares, hold keeps the top. */
export function rep(t, up = 0.42, hold = 0.08) {
  const e = (x) => x * x * (3 - 2 * x);
  if (t < up) return e(t / up);
  if (t < up + hold) return 1;
  return 1 - e((t - up - hold) / (1 - up - hold));
}

export const stand = (t = 0) => {
  const b = Math.sin(t * Math.PI * 2);
  return {
    chest: { pitch: -1.2 * b }, head: { pitch: 1.2 * b },
    feet: { L: { p: [0.16, 0.085, 0.01], yaw: 14, knee: [0.25, 0, 1] }, R: { p: [-0.16, 0.085, -0.02], yaw: 14, knee: [0.25 * -1, 0, 1] } },
    hands: { L: { p: [0.345, 0.865 + 0.003 * b, 0.05], elbow: [0.55, 0, -1] }, R: { p: [-0.35, 0.845 + 0.003 * b, 0.045], elbow: [-0.5, 0, -1], palm: [0, 0, 1] } },
    // The hole of the closed fist sits a little inside and above the point the arm reaches for
    bell: { p: [-0.322, 0.874 + 0.003 * b, 0.05], dir: [0, -1, 0], axis: [0, 0, 1] },
  };
};

/** Two-handed swing: hinge at the hips, arms stay long, bell floats to chest height. */
export const swing = (t) => {
  const u = rep(t, 0.4, 0.05), hinge = 1 - u;
  const pitch = 58 * hinge - 3 * u, a = mix(-28, 88, Math.pow(u, 1.15)) * deg;
  const hips = [0, mix(0.955, 0.86, hinge), mix(0.02, -0.2, hinge)];
  // Shoulder centre after the hinge, the hands travel on an arc around it
  const th = pitch * deg, reach = 0.5, sh = [0, hips[1] + Math.cos(th) * reach, hips[2] + Math.sin(th) * reach];
  const L = mix(0.6, 0.585, u), dir = [0, -Math.cos(a), Math.sin(a)];
  const grip = [0, sh[1] + dir[1] * L, sh[2] + dir[2] * L];
  return {
    hips: { p: hips, pitch }, chest: { pitch: 2 }, neck: { pitch: -18 * hinge }, head: { pitch: -16 * hinge },
    clav: { L: { forward: 14 }, R: { forward: 14 } },
    feet: { L: { p: [0.23, 0.085, 0], yaw: 16, knee: [0.32, 0, 1] }, R: { p: [-0.23, 0.085, 0], yaw: 16, knee: [-0.32, 0, 1] } },
    hands: { L: { p: [0.042, grip[1], grip[2]], elbow: [1, -0.4, 0], palm: [-1, 0, 0], along: dir }, R: { p: [-0.042, grip[1], grip[2]], elbow: [-1, -0.4, 0], palm: [1, 0, 0], along: dir } },
    bell: { p: grip, dir, axis: [1, 0, 0] },
  };
};

/** One-arm press: from the rack beside the shoulder straight up, the free arm hangs. */
export const press = (t) => {
  const u = rep(t, 0.42, 0.1), y = mix(1.4, 2.13, u);
  const p = [mix(-0.235, -0.215, u), y, mix(0.12, -0.005, u)];
  return {
    chest: { roll: 2 * u }, clav: { R: { up: 20 * u }, L: {} },
    feet: { L: { p: [0.15, 0.085, 0], yaw: 12, knee: [0.2, 0, 1] }, R: { p: [-0.15, 0.085, 0], yaw: 12, knee: [-0.2, 0, 1] } },
    hands: { L: { p: [0.36, 0.875, 0.04], elbow: [0.6, 0, -1] }, R: { p, elbow: [mix(-0.35, -0.6, u), mix(-1, -0.2, u), mix(0.25, 0.8, u)], palm: [mix(-0.7, -1, u), 0, mix(0.7, 0.2, u)], along: [0, 1, 0] } },
    bell: { p, dir: [mix(-0.55, -0.15, u), -0.62, mix(-0.35, -0.8, u)], axis: [mix(-0.7, -1, u), 0, mix(0.7, 0.2, u)] },
  };
};

/** Push-up with raised feet. The body is one straight line from ankle to shoulder. t = 0 is the top. */
export const pushup = (t, box = 0.34) => {
  const u = rep(t, 0.45, 0.04), ankle = [box + 0.15, -1.36];
  const sy = mix(0.665, 0.27, u), phi = Math.asin((sy - ankle[0]) / 1.375);
  const hip = [0, ankle[0] + Math.sin(phi) * 0.875, ankle[1] + Math.cos(phi) * 0.875];
  const pitch = 90 - phi / deg;
  const foot = (m) => ({ p: [0.085 * m, ankle[0], ankle[1]], pitch: 76, yaw: 0, knee: [0.05 * m, -1, 0] });
  const hand = (m) => ({ p: [0.3 * m, 0.065, 0.015], elbow: [0.75 * m, 0.2, -0.75], palm: [0.35 * m, 0, 1], along: [0, -1, 0] });
  return {
    hips: { p: hip, pitch }, neck: { pitch: -10 }, head: { pitch: -8 }, clav: { L: { forward: 12 * (1 - u) }, R: { forward: 12 * (1 - u) } },
    feet: { L: foot(1), R: foot(-1) }, hands: { L: hand(1), R: hand(-1) },
    props: box ? [{ type: 'box', p: [0, box / 2, -1.38], size: [0.52, box, 0.4] }] : [],
  };
};

/** Pull-up from a long hang until the chin clears the bar. */
export const pullup = (t) => {
  const u = rep(t, 0.42, 0.08), bar = 2.28, sy = mix(1.62, 2.105, u), z = mix(0, -0.13, u);
  const foot = (m) => ({ p: [0.075 * m, sy - 1.34, z - 0.2 - 0.06 * u], pitch: 42, yaw: 4, knee: [0.1 * m, 0, 1] });
  const hand = (m) => ({ p: [0.31 * m, bar, 0], elbow: [0.8 * m, -0.6, mix(0.5, -0.15, u)], palm: [m, 0, 0], along: [0, 1, 0] });
  return {
    hips: { p: [0, sy - 0.5, z - 0.02], pitch: mix(2, -10, u) }, chest: { pitch: -4 * u }, neck: { pitch: 4 }, head: { pitch: -6 * u },
    clav: { L: { up: mix(26, 6, u) }, R: { up: mix(26, 6, u) } }, feet: { L: foot(1), R: foot(-1) }, hands: { L: hand(1), R: hand(-1) },
    props: [{ type: 'bar', p: [0, bar, 0], size: [1.2, 0.034, 0] }],
  };
};

/** One-arm row, the other hand rests on a chair. */
export const row = (t) => {
  const u = rep(t, 0.4, 0.1), bar = [mix(-0.2, -0.235, u), mix(0.45, 0.84, u), mix(0.28, 0.0, u)];
  return {
    hips: { p: [0, 0.87, -0.22], pitch: 66 }, chest: { yaw: -5 * u }, neck: { pitch: -16 }, head: { pitch: -10 }, clav: { L: {}, R: { forward: mix(12, -8, u) } },
    feet: { L: { p: [0.14, 0.085, 0.02], yaw: 6, knee: [0.15, 0, 1] }, R: { p: [-0.15, 0.085, -0.22], yaw: 10, knee: [-0.15, 0, 1] } },
    hands: { L: { p: [0.17, 0.545, 0.44], elbow: [1, 0, -0.5], palm: [0.3, 0, 1], along: [0, -1, 0] }, R: { p: bar, elbow: [-0.25, 0.6, -1], palm: [0, 0, 1] } },
    bell: { p: bar, dir: [0, -1, 0], axis: [0, 0, 1] },
    props: [{ type: 'box', p: [0.18, 0.24, 0.5], size: [0.42, 0.48, 0.4] }],
  };
};

const base = (w = 0.14) => ({ L: { p: [w, 0.085, 0], yaw: 12, knee: [0.2, 0, 1] }, R: { p: [-w, 0.085, 0], yaw: 12, knee: [-0.2, 0, 1] } });
const hang = (m, y = 0.865) => ({ p: [0.34 * m, y, 0.05], elbow: [0.5 * m, 0, -1] });

/** Lateral raise, one side at a time (only one bell per weight). */
export const lateral = (t) => {
  const u = rep(t, 0.4, 0.06), a = mix(12, 84, u) * deg, p = [-0.2 - Math.sin(a) * 0.6, 1.46 - Math.cos(a) * 0.6, 0.06];
  return {
    chest: { roll: -2 * u }, clav: { L: {}, R: { up: 6 * u } }, feet: base(), hands: { L: hang(1), R: { p, elbow: [-0.1, 0.25, -1], palm: [0, 0, 1] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1], size: 0.088 },
  };
};

/** Curl: the elbow stays beside the ribs. */
export const curl = (t) => {
  const u = rep(t, 0.42, 0.08), a = mix(6, 138, u) * deg, p = [-0.225, 1.182 - Math.cos(a) * 0.332, 0.015 + Math.sin(a) * 0.332];
  return {
    chest: { pitch: -2 * u }, feet: base(), hands: { L: hang(1), R: { p, elbow: [-0.15, -0.2, -1], palm: [1, 0, 0] } },
    bell: { p, dir: [0, -1, 0.05], axis: [1, 0, 0] },
  };
};

/** Overhead triceps extension with both hands on one bell. */
export const triceps = (t) => {
  const u = rep(t, 0.42, 0.08), a = mix(118, 10, u) * deg, y = 1.735 + Math.cos(a) * 0.33, z = 0.07 - Math.sin(a) * 0.33;
  const hand = (m) => ({ p: [0.042 * m, y, z], elbow: [0.45 * m, 0.3, 1], palm: [-m, 0, 0] });
  return {
    chest: { pitch: -3 }, neck: { pitch: 6 }, clav: { L: { up: 20 }, R: { up: 20 } }, feet: base(), hands: { L: hand(1), R: hand(-1) },
    bell: { p: [0, y, z], dir: [0, -1, mix(-0.1, -0.75, u)], axis: [1, 0, 0], size: 0.095 },
  };
};

/** Bulgarian split squat, rear foot on a chair, bell in the hand of the rear side. t = 0 is the top. */
export const splitsquat = (t) => {
  const u = rep(t, 0.48, 0.06), y = mix(0.85, 0.57, u), z = mix(-0.06, -0.1, u), pitch = mix(8, 18, u) * deg;
  const sh = [y + Math.cos(pitch) * 0.5, z + Math.sin(pitch) * 0.5], p = [-0.27, sh[0] - 0.6, sh[1] + 0.02];
  return {
    hips: { p: [0, y, z], pitch: pitch / deg }, neck: { pitch: -8 },
    feet: { L: { p: [0.1, 0.085, 0.27], yaw: 4, knee: [0.05, 0, 1] }, R: { p: [-0.1, 0.485, -0.6], yaw: 0, pitch: 138, knee: [0, -1, 0.5] } },
    hands: { L: { p: [0.3, sh[0] - 0.59, sh[1] + 0.03], elbow: [0.5, 0, -1] }, R: { p, elbow: [-0.4, 0, -1], palm: [0, 0, 1] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1] },
    props: [{ type: 'box', p: [0, 0.2, -0.76], size: [0.52, 0.4, 0.4] }],
  };
};

/** Single-leg deadlift: trunk and free leg tip as one line. t = 0 is standing. */
export const deadlift = (t) => {
  const u = rep(t, 0.48, 0.06), pitch = mix(2, 74, u), a = mix(6, 80, u) * deg, hips = [0.045, mix(0.95, 0.885, u), mix(0, -0.13, u)];
  const sh = [hips[1] + Math.cos(pitch * deg) * 0.5, hips[2] + Math.sin(pitch * deg) * 0.5], p = [-0.17, sh[0] - 0.6, sh[1] + 0.03];
  return {
    hips: { p: hips, pitch }, neck: { pitch: -14 * u }, head: { pitch: -10 * u },
    feet: { L: { p: [0.085, 0.085, 0], yaw: 4, knee: [0.05, 0, 1] }, R: { p: [-0.06, hips[1] - 0.02 - Math.cos(a) * 0.84, hips[2] - Math.sin(a) * 0.84], yaw: 0, pitch: a / deg, knee: [0, -Math.sin(a), Math.cos(a)] } },
    hands: { L: { p: [mix(0.3, 0.42, u), sh[0] - 0.55, sh[1]], elbow: [0.6, 0.3, -1] }, R: { p, elbow: [-0.6, 0, -0.6], palm: [0, 0, 1] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1] },
  };
};

/** High plank, one hand drags the bell under the body from one side to the other. */
export const pullthrough = (t) => {
  const u = rep(t, 0.45, 0.05), ankle = [0.14, -1.3], sy = 0.63, phi = Math.asin((sy - ankle[0]) / 1.375);
  const p = [mix(0.2, -0.4, u), 0.255, -0.2], foot = (m) => ({ p: [0.21 * m, ankle[0], ankle[1]], pitch: 62, yaw: 0, knee: [0.05 * m, -1, 0] });
  return {
    hips: { p: [0, ankle[0] + Math.sin(phi) * 0.875, ankle[1] + Math.cos(phi) * 0.875], pitch: 90 - phi / deg }, neck: { pitch: -8 }, clav: { L: { forward: 10 }, R: { forward: 12 * (1 - u) } },
    feet: { L: foot(1), R: foot(-1) },
    hands: { L: { p: [0.2, 0.065, 0.02], elbow: [0.6, 0.2, -0.8], palm: [0.3, 0, 1], along: [0, -1, 0] }, R: { p, elbow: [-0.7, 0.4, -0.5], palm: [0, 0, 1] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1], size: 0.096 },
  };
};

/** Warm-up: squat without weight, slow hinge without weight, push-up on the floor. */
export const squat = (t) => {
  const u = rep(t, 0.48, 0.06), y = mix(0.94, 0.53, u), z = mix(0, -0.2, u), pitch = mix(0, 34, u) * deg;
  const hand = (m) => ({ p: [0.17 * m, mix(0.98, y + 0.58, u), mix(0.35, z + 0.86, u)], elbow: [0.8 * m, -0.6, 0], palm: [0, 1, 0] });
  return { hips: { p: [0, y, z], pitch: pitch / deg }, neck: { pitch: -10 * u }, feet: { L: { p: [0.17, 0.085, 0], yaw: 20, knee: [0.4, 0, 1] }, R: { p: [-0.17, 0.085, 0], yaw: 20, knee: [-0.4, 0, 1] } }, hands: { L: hand(1), R: hand(-1) } };
};
export const hinge = (t) => ({ ...swing(t), bell: undefined });
export const floorpushup = (t) => pushup(t, 0);

// Movements of the second programme and of the holiday units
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

// Movements of the round and of the hip programme. One-legged ones stand on the left leg.
const lerp3 = (a, b, u) => a.map((v, i) => mix(v, b[i], u));
const standing = { p: [0.1, 0.085, 0], yaw: 4, knee: [0.05, 0, 1] };

/** Clean: from between the legs close to the body into the rack. Ends where the press begins. */
export const clean = (t) => {
  const u = rep(t, 0.4, 0.12), hinge = Math.pow(1 - u, 1.4), pitch = 54 * hinge, y = mix(0.955, 0.84, hinge);
  const a = lerp3([-0.06, 0.6, 0.02], [-0.3, 0.98, 0.42], u), b = lerp3([-0.3, 0.98, 0.42], [-0.235, 1.4, 0.12], u), p = lerp3(a, b, u);
  return {
    hips: { p: [0, y, -0.2 * hinge], pitch }, neck: { pitch: -16 * hinge }, head: { pitch: -12 * hinge }, clav: { L: {}, R: { forward: 12 * hinge } },
    feet: both((m) => ({ p: [0.22 * m, 0.085, 0], yaw: 14, knee: [0.32 * m, 0, 1] })),
    hands: { L: { p: [mix(0.36, 0.42, hinge), mix(0.875, 0.72, hinge), mix(0.04, 0.0, hinge)], elbow: [0.6, 0, -1] }, R: { p, elbow: [-0.35, mix(-0.4, -1, u), mix(-0.8, 0.1, u)], palm: lerp3([-1, 0, 0.1], [-0.7, 0, 0.7], u) } },
    bell: { p, dir: lerp3([0, -0.8, -0.5], [-0.55, -0.62, -0.35], u), axis: lerp3([-1, 0, 0.1], [-0.7, 0, 0.7], u) },
  };
};

/** Pullover on the floor: long arms from above the chest to behind the head. */
export const pullover = (t) => {
  const u = rep(t, 0.45, 0.06), a = mix(-6, 72, u) * deg, r = mix(0.57, 0.59, u), p = [0, 0.15 + Math.cos(a) * r, -0.47 - Math.sin(a) * r];
  return {
    hips: { p: [0, 0.12, 0], pitch: -90 }, neck: { pitch: 6 }, clav: both(() => ({ up: 24 * u })), feet: supineFeet(0.44),
    hands: both((m) => ({ p: [0.045 * m, p[1], p[2]], elbow: [m, mix(-0.2, 0.6, u), mix(0.6, 0.2, u)], palm: [-m, 0, 0] })),
    bell: { p, dir: [0, Math.cos(a), -Math.sin(a)], axis: [1, 0, 0], size: 0.095 },
  };
};

/** Halo: one tight circle around the head, the bell upside down. */
export const halo = (t) => {
  const a = t * 2 * Math.PI, back = (1 - Math.cos(a)) / 2, p = [-Math.sin(a) * 0.25, mix(1.42, 1.62, Math.sqrt(back)), 0.03 + Math.cos(a) * 0.27];
  return {
    chest: { pitch: -3 * back }, neck: { pitch: 5 * back }, clav: both(() => ({ up: 16 * back })), feet: base(),
    hands: both((m) => ({ p: [p[0] + 0.045 * m, p[1], p[2]], elbow: [mix(0.7, 0.6, back) * m, mix(-1, 0.4, back), mix(0.2, 0.7, back)], palm: [-m, 0, 0], along: [0, 1, 0] })),
    bell: { p, dir: [0, 1, 0], axis: [1, 0, 0], size: 0.086 },
  };
};

/** Standing sideways on a step, the free side of the pelvis sinks and rises. */
export const hiphike = (t) => {
  const u = rep(t, 0.45, 0.1), step = 0.17, roll = mix(16, -12, u), r = roll * deg, x = 0.03, y = 0.95 + step - Math.sin(r) * 0.1;
  return {
    hips: { p: [x, y, 0], roll }, spine: { roll: -roll * 0.6 }, chest: { roll: -roll * 0.4 },
    feet: { L: { p: [0.12, 0.085 + step, 0], yaw: 4, knee: [0.05, 0, 1] }, R: { p: [x - 0.1, y - Math.sin(r) * 0.1 - 0.835, 0.02], yaw: 4, pitch: 8, knee: [-0.05, 0, 1] } },
    hands: { L: { p: [0.2, y + 0.07, 0.07], elbow: [1, 0, -0.5] }, R: { p: [-0.33, 0.865 + step, 0.04], elbow: [-0.5, 0, -1], palm: [0, 0, 1] } },
    bell: { p: [-0.33, 0.865 + step, 0.04], dir: [0, -1, 0], axis: [0, 0, 1], size: 0.088 },
    props: [{ type: 'box', p: [0.2, step / 2, 0], size: [0.36, step, 0.42] }],
  };
};

/** Lying on the right side, the long upper leg rises. */
export const sideraise = (t) => {
  const u = rep(t, 0.45, 0.12), a = mix(0, 34, u) * deg;
  return {
    hips: { p: [0, 0.18, 0], roll: 86 }, spine: { roll: -3 }, chest: { roll: -4 }, neck: { roll: -4 }, clav: { L: {}, R: { up: 30 } },
    feet: { L: { p: [0.84 * Math.cos(a), 0.27 + 0.84 * Math.sin(a), -0.03], roll: 86 + a / deg, yaw: 0, knee: [0, 0, 1] }, R: { p: [0.5, 0.075, -0.2], roll: 88, yaw: 0, pitch: 40, knee: [0.6, 0, 1] } },
    hands: { L: { p: [-0.3, 0.07, 0.34], elbow: [0.4, 0.8, 0.2] }, R: { p: [-0.92, 0.08, 0.14], elbow: [-0.4, 0, 1] } },
  };
};

/** Side plank on the right forearm: the hips sink towards the floor and rise into one line. */
const side = (t, knees) => {
  const u = rep(t, 0.42, 0.14), sh = [-0.5, 0.5], len = knees ? 0.95 : 1.36, low = knees ? 0.09 : 0.13, phi = Math.asin((sh[1] - low) / len);
  const straight = sh[1] - Math.sin(phi) * 0.5, y = mix(knees ? 0.17 : 0.2, straight + (knees ? 0.03 : 0), u), c = (sh[1] - y) / 0.5, roll = Math.acos(c) / deg, x = sh[0] + Math.sqrt(1 - c * c) * 0.5;
  const end = sh[0] + Math.cos(phi) * len;
  const foot = (m) => (knees ? { p: [end - 0.02, 0.075 + (m > 0 ? 0.15 : 0), -0.4], roll: 84, yaw: 0, pitch: 60, knee: [1, m > 0 ? 0.1 : -0.1, 0.5] }
    : { p: [end, 0.06 + (m > 0 ? 0.13 : 0), m > 0 ? 0.03 : -0.03], roll: 78, yaw: 0, knee: [0, 0, 1] });
  return {
    hips: { p: [x, y, 0], roll }, neck: { roll: 4 }, clav: { L: {}, R: { up: -4 } }, feet: { L: foot(1), R: foot(-1) },
    hands: { L: { p: [x - 0.03, y + 0.2, 0.06], elbow: [-0.6, 1, -0.4] }, R: { p: [sh[0] - 0.02, 0.055, 0.29], elbow: [0, -1, -0.5] } },
  };
};
export const sideplank = (t) => side(t, false);
export const kneeplank = (t) => side(t, true);

/** Step-up to the side: only the leg on the step works. t = 0 is the bottom. */
export const stepup = (t) => {
  const u = rep(t, 0.45, 0.1), step = 0.22, y = mix(0.93, 0.95 + step, u), z = mix(-0.07, 0, u), x = mix(0.0, 0.05, u), pitch = mix(16, 1, u);
  const sh = [y + Math.cos(pitch * deg) * 0.5, z + Math.sin(pitch * deg) * 0.5], p = [x - 0.33, sh[0] - 0.59, sh[1] + 0.04];
  return {
    hips: { p: [x, y, z], pitch }, neck: { pitch: mix(-8, 0, u) },
    feet: { L: { p: [0.13, 0.085 + step, 0], yaw: 4, knee: [0.08, 0, 1] }, R: { p: [mix(-0.16, -0.08, u), mix(0.085, 0.26, u), mix(-0.02, 0.01, u)], yaw: 6, pitch: 12 * u, knee: [-0.05, 0, 1] } },
    hands: { L: { p: [x + 0.31, sh[0] - 0.56, sh[1] + 0.06], elbow: [0.5, 0, -1] }, R: { p, elbow: [-0.5, 0, -1], palm: [0, 0, 1] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1], size: 0.088 },
    props: [{ type: 'box', p: [0.2, step / 2, 0.02], size: [0.36, step, 0.46] }],
  };
};

/** Standing march: the knee on the side of the bell rises to hip height. */
export const march = (t) => {
  const u = rep(t, 0.42, 0.16), p = [-0.35, 0.872, 0.05];
  return {
    hips: { p: [0.03 * u, 0.955, 0] },
    feet: { L: standing, R: { p: lerp3([-0.12, 0.085, 0], [-0.1, 0.56, 0.36], u), yaw: 4, pitch: 10 * u, knee: [-0.05, 0.3 * u, 1] } },
    hands: { L: hang(1), R: { p, elbow: [-0.5, 0, -1], palm: [0, 0, 1] } },
    bell: { p, dir: [0, -1, 0], axis: [0, 0, 1], size: 0.092 },
  };
};

/** Bridge on one foot, the other leg stays long. */
export const slbridge = (t) => {
  const k = bridge(t), y = k.hips.p[1], z = k.hips.p[2], a = mix(18, 27, (y - 0.115) / 0.305) * deg;
  return { ...k, feet: { L: supineFeet(0.38).L, R: { p: [-0.1, y + 0.04 + Math.sin(a) * 0.92, z + Math.cos(a) * 0.92], pitch: -80 - a / deg, yaw: 0, knee: [0, 1, 0] } } };
};

/** On hands and knees, the right arm and the left leg reach out. */
export const birddog = (t) => {
  const u = rep(t, 0.42, 0.18), y = 0.52, z = -0.42;
  return {
    hips: { p: [0, y, z], pitch: 79 }, neck: { pitch: -10 }, clav: { L: {}, R: { up: 22 * u } },
    feet: { L: { p: lerp3([0.11, 0.075, z - 0.4], [0.1, y - 0.02, z - 0.98], u), pitch: mix(160, 105, u), yaw: 0, knee: [0, -1, mix(0.4, 0, u)] }, R: { p: [-0.11, 0.075, z - 0.4], pitch: 160, yaw: 0, knee: [0, -1, 0.4] } },
    hands: { L: { p: [0.19, 0.065, 0.1], elbow: [0.6, 0, -1], palm: [0.3, 0, 1], along: [0, -1, 0] }, R: { p: lerp3([-0.19, 0.065, 0.1], [-0.2, 0.62, 0.68], u), elbow: [-0.6, -0.2, mix(-1, 0, u)], ...(u < 0.15 ? { palm: [-0.3, 0, 1], along: [0, -1, 0] } : {}) } },
  };
};

/** Same movement for the other side. */
export function mirror(k) {
  const fx = (v) => v && [-v[0], v[1], v[2]], turn = (e) => e && { ...e, yaw: -(e.yaw ?? 0), roll: -(e.roll ?? 0) };
  const swap = (o, f) => o && { L: f(o.R), R: f(o.L) };
  return {
    ...k, hips: k.hips && { ...turn(k.hips), p: fx(k.hips.p) }, spine: turn(k.spine), chest: turn(k.chest), neck: turn(k.neck), head: turn(k.head),
    clav: swap(k.clav, (x) => x), feet: swap(k.feet, (x) => ({ ...x, p: fx(x.p), knee: fx(x.knee), roll: -(x.roll ?? 0) })),
    hands: swap(k.hands, (x) => ({ ...x, p: fx(x.p), elbow: fx(x.elbow), palm: fx(x.palm), along: fx(x.along) })),
    bell: k.bell && { ...k.bell, p: fx(k.bell.p), dir: fx(k.bell.dir), axis: fx(k.bell.axis) }, props: k.props?.map((o) => ({ ...o, p: fx(o.p) })),
  };
}

/**
 * Framing per movement for fitCamera: at = centre of the movement [x, y, z], size = [width, height] in metres seen from yaw (degrees).
 * seconds = one repetition. For the other side negate at[0] and yaw.
 */
export const meta = {
  stand: { at: [0, 0.92, 0], size: [0.95, 1.9], yaw: 0, seconds: 5 },
  swing: { at: [0, 0.9, 0.3], size: [1.3, 1.85], yaw: 48, seconds: 1.9 },
  press: { at: [-0.05, 1.14, 0], size: [0.95, 2.35], yaw: -24, seconds: 3.4 },
  pushup: { at: [0, 0.45, -0.6], size: [1.55, 1], yaw: 42, seconds: 3 },
  pullup: { at: [0, 1.32, -0.05], size: [1.05, 2.2], yaw: 150, seconds: 3.4 },
  row: { at: [0, 0.68, 0.1], size: [1.45, 1.55], yaw: -78, seconds: 3 },
  lateral: { at: [-0.22, 0.92, 0], size: [1.35, 1.9], yaw: -12, seconds: 3.2 },
  curl: { at: [0, 0.92, 0.05], size: [0.95, 1.9], yaw: -42, seconds: 3.2 },
  triceps: { at: [0, 1.08, 0], size: [0.95, 2.25], yaw: -62, seconds: 3.2 },
  splitsquat: { at: [0, 0.83, -0.18], size: [1.3, 1.85], yaw: 48, seconds: 3.4 },
  deadlift: { at: [0, 0.92, -0.2], size: [1.6, 1.95], yaw: -58, seconds: 3.6 },
  pullthrough: { at: [0, 0.38, -0.55], size: [1.5, 0.95], yaw: -38, seconds: 3.6 },
  squat: { at: [0, 0.9, 0.1], size: [1.15, 1.85], yaw: 42, seconds: 3.2 },
  hinge: { at: [0, 0.9, 0.3], size: [1.2, 1.85], yaw: 48, seconds: 4 },
  floorpushup: { at: [0, 0.36, -0.6], size: [1.55, 0.9], yaw: 42, seconds: 3 },
  goblet: { at: [0, 0.9, 0.05], size: [1.15, 1.85], yaw: 42, seconds: 3.4 },
  floorpress: { at: [-0.05, 0.42, -0.15], size: [1.75, 1.05], yaw: -62, seconds: 3.2 },
  rearfly: { at: [-0.12, 0.68, 0.1], size: [1.5, 1.55], yaw: -40, seconds: 3.2 },
  lunge: { at: [0, 0.85, -0.1], size: [1.2, 1.8], yaw: 52, seconds: 3.2 },
  pike: { at: [0, 0.48, -0.35], size: [1.6, 1.15], yaw: 62, seconds: 3.2 },
  bridge: { at: [0, 0.32, -0.15], size: [1.75, 0.95], yaw: 68, seconds: 3.2 },
  prone: { at: [0, 0.2, 0.05], size: [2.05, 0.8], yaw: 52, seconds: 3.6 },
  taps: { at: [0, 0.45, -0.5], size: [1.6, 1.2], yaw: 38, seconds: 2.6 },
  dips: { at: [0, 0.6, 0.1], size: [1.45, 1.5], yaw: 58, seconds: 3 },
  clean: { at: [0, 0.9, 0.1], size: [1.25, 1.85], yaw: -42, seconds: 2.6 },
  pullover: { at: [0, 0.42, -0.3], size: [1.9, 1.05], yaw: 64, seconds: 3.4 },
  halo: { at: [0, 1.02, 0], size: [0.95, 2.1], yaw: -20, seconds: 3.6 },
  hiphike: { at: [0, 1, 0], size: [1.05, 2.05], yaw: 14, seconds: 3.4 },
  sideraise: { at: [-0.05, 0.36, 0], size: [2, 0.95], yaw: 14, seconds: 3.2 },
  kneeplank: { at: [-0.15, 0.34, 0], size: [1.7, 0.95], yaw: 14, seconds: 3.4 },
  sideplank: { at: [0, 0.34, 0], size: [2, 0.95], yaw: 14, seconds: 3.4 },
  stepup: { at: [0, 1, 0], size: [1.1, 2.05], yaw: 30, seconds: 3.4 },
  march: { at: [0, 0.92, 0.05], size: [1, 1.9], yaw: -36, seconds: 3.6 },
  slbridge: { at: [0, 0.44, 0.05], size: [1.95, 1.2], yaw: -66, seconds: 3.4 },
  birddog: { at: [0, 0.42, -0.25], size: [2.05, 1], yaw: -62, seconds: 4 },
};
