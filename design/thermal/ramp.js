// CSS side of the heat ramp in figure/heat-material.js. t = sets done / sets planned.
const stops = [[0, [30, 13, 74]], [0.2, [66, 22, 138]], [0.4, [143, 24, 153]], [0.6, [240, 62, 58]], [0.8, [255, 163, 38]], [1, [255, 246, 204]]];
export function ramp(t) {
  const x = Math.min(1, Math.max(0, t));
  const i = Math.min(stops.length - 2, stops.findIndex((s, k) => k < stops.length - 1 && x <= stops[k + 1][0]));
  const [a, ca] = stops[i], [b, cb] = stops[i + 1], f = (x - a) / (b - a);
  return `rgb(${ca.map((c, k) => Math.round(c + (cb[k] - c) * f)).join(' ')})`;
}
