import { EXERCISES, type ExerciseId } from '../program/exercises';
import { advance, type Change } from './progression';
import { steps, type Step } from './plan';
import { UNITS } from '../program/program';
import type { ActiveSession, ExerciseState, Feeling, Profile, Session, SetLog } from './types';

export type States = Partial<Record<ExerciseId, ExerciseState>>;

/** The steps still to do, in order: everything planned minus what is done and what was left out. */
export function remaining(planned: Step[], sets: SetLog[], skipped: ExerciseId[] = []): Step[] {
  const done = new Map<ExerciseId, number>();
  for (const s of sets) done.set(s.exercise, (done.get(s.exercise) ?? 0) + 1);
  return planned.filter((p) => p.set > (done.get(p.exercise) ?? 0) && !skipped.includes(p.exercise));
}

/** Turns the running session into a finished one and moves every trained exercise forward. */
export function finishSession(active: ActiveSession, profile: Profile, states: States, feeling: Feeling, now: Date, id: string) {
  const planned = steps(active.unit, active.week, profile);
  const session: Session = {
    id, unit: active.unit, week: active.week, startedAt: active.startedAt, endedAt: now.toISOString(),
    sets: active.sets, counted: active.sets.length * 2 >= planned.length, feeling,
  };
  const next: States = { ...states }, changes: Partial<Record<ExerciseId, Change>> = {};
  // A round has its own weight and repetitions, see nextRound
  if (UNITS[active.unit].round) return { session, states: next, changes };
  for (const exercise of new Set(active.sets.map((s) => s.exercise))) {
    const logs = active.sets.filter((s) => s.exercise === exercise), last = logs[logs.length - 1], current = states[exercise];
    if (!current) continue;
    // What was actually lifted is the base for the next step, not what had been suggested
    const used: ExerciseState = { ...current, weight: last.weight, tool: last.tool, variant: last.variant };
    const wanted = planned.filter((p) => p.exercise === exercise).length;
    // A light week has fewer sets and must not push the weights up
    const result = advance(used, EXERCISES[exercise], profile, logs.map((l) => l.reps), Math.max(wanted, UNITS[active.unit].sets), feeling);
    next[exercise] = result.state;
    changes[exercise] = result.change;
  }
  return { session, states: next, changes };
}
