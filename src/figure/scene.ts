/** What the single figure behind all screens currently shows. Screens describe it, FigureStage draws it. */
import { useLayoutEffect, type RefObject } from 'react';
import type { Act } from './buddy-act';

export type Heat = Record<'shoulders' | 'chest' | 'back' | 'arms' | 'core' | 'hips' | 'legs' | 'neutral', number>;
export type MoveId = 'swing' | 'press' | 'pushup' | 'pullup' | 'row' | 'lateral' | 'curl' | 'triceps' | 'splitsquat' | 'deadlift' | 'pullthrough' | 'squat' | 'hinge' | 'floorpushup'
  | 'goblet' | 'floorpress' | 'rearfly' | 'lunge' | 'pike' | 'bridge' | 'prone' | 'taps' | 'dips'
  | 'clean' | 'pullover' | 'halo' | 'hiphike' | 'sideraise' | 'kneeplank' | 'sideplank' | 'stepup' | 'march' | 'slbridge' | 'birddog';

export type Scene =
  | { kind: 'body'; heat: Heat; turn: number; buddy?: Act }
  | { kind: 'rest'; heat: Heat; buddy?: Act }
  | { kind: 'exercise'; move: MoveId; heat: Heat; paused: boolean; bell: boolean; /** reduced motion: fixed phase */ hold?: number }
  | { kind: 'done'; from: Heat; to: Heat; buddy?: Act }
  | { kind: 'cold' }
  | { kind: 'still'; heat: Heat };

export const COLD: Heat = { shoulders: 0, chest: 0, back: 0, arms: 0, core: 0, hips: 0, legs: 0, neutral: 0.5 };

export type FigureKind = 'male' | 'female';

/** preview wins over the profile while the setup is still choosing */
export const stage: { scene: Scene; panel: HTMLElement | null; preview: FigureKind | null; /** where Bell Buddy stands in a card, see portrait.ts */ portrait: HTMLCanvasElement | null; /** the card of a tip or of the tour, with or without him */ card: HTMLElement | null } = { scene: { kind: 'cold' }, panel: null, preview: null, portrait: null, card: null };

export function useScene(scene: Scene, panel?: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    stage.scene = scene;
    stage.panel = panel?.current ?? null;
  });
}
