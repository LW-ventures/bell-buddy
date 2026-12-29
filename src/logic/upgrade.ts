// Brings stored data and backup files to the current version. Pure, so both use the same rules.
import { EXERCISES } from '../program/exercises';
import { startState } from './progression';
import type { States } from './session';
import type { Profile } from './types';

export const VERSION = 2;

/** Adds what version 2 introduced. Data that is already current passes through. */
export function upgrade<T extends { profile?: unknown }>(data: T, version: number): T {
  if (version >= VERSION) return data;
  const profile = data.profile ? { name: '', figure: 'male', program: 'aufbau', ...(data.profile as object) } : data.profile;
  return { ...data, profile, moves: {}, trips: [] };
}

/** Every exercise needs a state, also one that was added to the app after the setup. */
export function fillStates(states: States, profile: Profile): States {
  const missing = Object.values(EXERCISES).filter((ex) => !states[ex.id]);
  return missing.length ? { ...states, ...Object.fromEntries(missing.map((ex) => [ex.id, startState(ex, profile)])) } : states;
}
