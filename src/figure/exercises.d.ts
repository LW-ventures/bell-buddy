import type { Meta, Pose } from './figure.js';

type Move = (phase: number) => Pose;
export const stand: Move, swing: Move, press: Move, pushup: Move, pullup: Move, row: Move, lateral: Move, curl: Move,
  triceps: Move, splitsquat: Move, deadlift: Move, pullthrough: Move, squat: Move, hinge: Move, floorpushup: Move,
  goblet: Move, floorpress: Move, rearfly: Move, lunge: Move, pike: Move, bridge: Move, prone: Move, taps: Move, dips: Move;
export function mirror(pose: Pose): Pose;
export const meta: Record<string, Meta & { seconds: number }>;
