// The guided tour with Bell Buddy and the tips in the first training: order, places and words. See PLAN-3.md.

export type TourId = 'intro' | 'turn' | 'sets' | 'toPlan' | 'next' | 'unit' | 'move' | 'toProgress' | 'progress' | 'toHome' | 'settings' | 'finale';
export interface TourStep {
  id: TourId;
  route: '/' | '/plan' | '/progress';
  /** value of data-tour on the highlighted element, none for intro and finale */
  target?: string;
  /** 'tap': the user taps the target. 'next': the card has a button */
  go: 'tap' | 'next';
  text: string;
  /** where to go when the target does not turn up, default: the following step */
  missing?: TourId;
  /** closes an open sheet when leaving the step */
  closes?: boolean;
}

export const STEPS: TourStep[] = [
  { id: 'intro', route: '/', go: 'next', text: 'Schön, dass du da bist. Ich zeig dir kurz, wo hier alles steht. Dauert eine Minute.' },
  { id: 'turn', route: '/', target: 'turn', go: 'tap', text: 'Das bist du. Trainierst du einen Muskel, wird er warm. Noch ist alles kalt, völlig normal. Tipp mal hier, dann drehst du dich um.' },
  { id: 'sets', route: '/', target: 'sets', go: 'next', text: 'Hier zählst du mit: geschaffte und geplante Sätze dieser Woche. Ist die Zahl voll, glüht der Muskel.' },
  { id: 'toPlan', route: '/', target: 'tab-plan', go: 'tap', text: 'Jetzt zu deinem Plan. Tipp unten auf Plan.' },
  // Without a next training there is nothing to open, and the sheet steps would send us straight back
  { id: 'next', route: '/plan', target: 'next', go: 'tap', text: 'Das ist dein nächstes Training. Tipp drauf, dann siehst du, was drinsteckt.', missing: 'toProgress' },
  { id: 'unit', route: '/plan', target: 'unit', go: 'next', text: 'Übung, Sätze, Gewicht. Das Gewicht ist nur ein Vorschlag, du kannst es beim Training jederzeit ändern.', missing: 'next' },
  { id: 'move', route: '/plan', target: 'move', go: 'next', text: 'Keine Zeit an dem Tag? Hier schiebst du das Training. Und wenn du es mal vergisst, verfällt nichts.', missing: 'next', closes: true },
  { id: 'toProgress', route: '/plan', target: 'tab-progress', go: 'tap', text: 'Fehlt noch dein Fortschritt. Der ist gleich daneben.' },
  { id: 'progress', route: '/progress', target: 'progress', go: 'next', text: 'Noch leer, klar. Nach ein paar Trainings siehst du hier, wie du stärker wirst.' },
  { id: 'toHome', route: '/progress', target: 'tab-home', go: 'tap', text: 'Und wieder nach vorn. Tipp auf Körper.' },
  { id: 'settings', route: '/', target: 'settings', go: 'next', text: 'Hier stellst du Pausen und Ton ein und sicherst deine Daten. Die liegen nur auf diesem Gerät.' },
  { id: 'finale', route: '/', go: 'next', text: 'Den Rest zeige ich dir beim Training. Wollen wir gleich loslegen?' },
];

export const stepOf = (id: TourId) => STEPS.find((s) => s.id === id)!;
export const following = (id: TourId): TourId | null => STEPS[STEPS.findIndex((s) => s.id === id) + 1]?.id ?? null;
/** "3 von 10", only the steps between greeting and farewell count */
export const counter = (id: TourId) => `${STEPS.findIndex((s) => s.id === id)} von ${STEPS.length - 2}`;

export function tourText(step: TourStep, { hasSessions, round }: { hasSessions: boolean; round: boolean }): string {
  if (step.id === 'turn' && hasSessions) return 'Das bist du. Trainierst du einen Muskel, wird er warm. Tipp mal hier, dann drehst du dich um.';
  if (step.id === 'progress' && hasSessions) return 'Hier siehst du, wie du stärker wirst und wie viele Wochen du am Stück dabei bist.';
  if (step.id === 'unit' && round) return 'Das sind die Übungen einer Runde. Das Gewicht steht oben, es ist nur ein Vorschlag und lässt sich jederzeit ändern.';
  return step.text;
}

export const introTitle = (name: string) => (name ? `Hi, ${name}. Ich bin Bell Buddy.` : 'Hi. Ich bin Bell Buddy.');
export const finaleTitle = (name: string) => (name ? `Das war’s schon, ${name}.` : 'Das war’s schon.');

export type TipId = 'warmup' | 'info' | 'reps' | 'round' | 'rest' | 'weight';

export const TIPS: Record<TipId, { text: string; /** data-tour of what it is about */ target?: string }> = {
  warmup: { text: 'Erst mal warm werden. Mach einfach mit, ich zähle runter.' },
  info: { text: 'Neu für dich? Hier oben steht, wie die Übung geht. Schau lieber einmal nach, bevor du loslegst.', target: 'info' },
  reps: { text: 'Mach deinen Satz, dann stell hier ein, wie viele es waren. Ehrlich ist besser als viel.', target: 'reps' },
  round: { text: 'Alles nacheinander, erst dann Pause. Tipp auf eine Übung, dann zeige ich sie dir.', target: 'round' },
  rest: { text: 'Durchatmen. Danach geht es von allein weiter, oder du tippst auf Weiter.' },
  weight: { text: 'Zu leicht oder zu schwer? Tipp aufs Gewicht und nimm ein anderes.', target: 'weight' },
};
export const ALL_TIPS = Object.keys(TIPS) as TipId[];

export interface Situation { /** index of the warm-up move, null after the warm-up */ warmup: number | null; resting: boolean; sets: number; round: boolean; /** more than one weight to pick from */ choices: boolean }

/** The tip for this very moment. One whose moment has passed is not made up for. */
export function tipFor({ warmup, resting, sets, round, choices }: Situation, open: TipId[]): TipId | null {
  const has = (id: TipId) => (open.includes(id) ? id : null);
  if (warmup !== null) return warmup === 0 ? has('warmup') : null;
  if (resting) return has('rest');
  if (sets === 0) return has('info') ?? has(round ? 'round' : 'reps');
  // Not only the second set: with exercises in pairs that one often has no weight to choose
  return !round && choices ? has('weight') : null;
}
