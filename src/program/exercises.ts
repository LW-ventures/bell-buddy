import type { MoveId } from '../figure/scene';

export type MuscleGroup = 'shoulders' | 'chest' | 'back' | 'arms' | 'core' | 'legs';
export type ExerciseId = 'pullup' | 'pushup' | 'press' | 'lateral' | 'splitsquat' | 'pullthrough' | 'deadlift' | 'swing' | 'row' | 'curl' | 'triceps' | 'goblet' | 'floorpress' | 'rearfly' | 'pike' | 'prone' | 'taps' | 'lunge' | 'bridge' | 'dips';

export const MUSCLES: Record<MuscleGroup, string> = { shoulders: 'Schultern', chest: 'Brust', back: 'Rücken', arms: 'Arme', core: 'Rumpf', legs: 'Beine' };

/** One rung of difficulty that does not change the weight. */
export interface Variant { lo: number; hi: number; move: MoveId; /** shown on the training screen */ hint?: string }

export interface Exercise {
  id: ExerciseId;
  name: string;
  /** the one group the sets count towards */
  muscle: MuscleGroup;
  /** groups that light up on the figure */
  warm: MuscleGroup[];
  perSide: boolean;
  /** 'weight' needs a weight, 'optional' starts without one, 'body' never takes one */
  load: 'weight' | 'optional' | 'body';
  /** may continue with a heavier dumbbell once the kettlebells run out */
  dumbbell: boolean;
  /** start weight in kg, null = no weight */
  start?: { new: number | null; experienced: number };
  variants: Variant[];
  how: string[];
  mistake: string;
}

const tempo = (lo: number, hi: number, move: MoveId, hint: string): Variant[] => [{ lo, hi, move }, { lo, hi, move, hint }];
const slow = '3 Sekunden ablassen';
const slowPause = '3 Sekunden ablassen, unten 1 Sekunde halten';

export const EXERCISES: Record<ExerciseId, Exercise> = {
  pullup: {
    id: 'pullup', name: 'Klimmzüge', muscle: 'back', warm: ['back', 'arms'], perSide: false, load: 'body', dumbbell: false,
    variants: [
      { lo: 3, hi: 6, move: 'pullup', hint: 'Hochspringen oder vom Stuhl aus, langsam ablassen' },
      { lo: 5, hi: 10, move: 'pullup' },
      { lo: 5, hi: 10, move: 'pullup', hint: slow },
    ],
    how: ['Greif die Stange etwas breiter als schulterbreit, die Handflächen zeigen von dir weg.', 'Zieh zuerst die Schultern nach unten, dann die Ellenbogen Richtung Hüfte, bis das Kinn über der Stange ist.', 'Lass dich kontrolliert ab, bis die Arme fast gestreckt sind.'],
    mistake: 'Schwung aus den Beinen holen oder unten die Schultern zu den Ohren sacken lassen.',
  },
  pushup: {
    id: 'pushup', name: 'Liegestütze', muscle: 'chest', warm: ['chest', 'arms', 'shoulders'], perSide: false, load: 'body', dumbbell: false,
    variants: [
      { lo: 10, hi: 20, move: 'floorpushup', hint: 'Am Boden' },
      { lo: 10, hi: 20, move: 'pushup', hint: 'Füße auf einem Stuhl' },
      { lo: 10, hi: 20, move: 'pushup', hint: `Füße auf einem Stuhl, ${slowPause}` },
    ],
    how: ['Hände etwas breiter als die Schultern, Finger nach vorn.', 'Spann Bauch und Po an, der Körper bleibt eine gerade Linie.', 'Senk die Brust bis knapp über den Boden, die Ellenbogen zeigen schräg nach hinten, dann drück dich hoch.'],
    mistake: 'Die Hüfte durchhängen lassen oder die Ellenbogen weit nach außen spreizen.',
  },
  press: {
    id: 'press', name: 'Press einarmig', muscle: 'shoulders', warm: ['shoulders', 'arms'], perSide: true, load: 'weight', dumbbell: true,
    start: { new: 6, experienced: 10 }, variants: tempo(8, 15, 'press', slowPause),
    how: ['Die Kettlebell liegt am Unterarm, das Gewicht sitzt nah an der Schulter.', 'Spann Po und Bauch an und drück gerade nach oben, der Oberarm endet neben dem Ohr.', 'Lass sie auf demselben Weg zurück zur Schulter sinken.'],
    mistake: 'Ins Hohlkreuz fallen oder mit den Beinen mitschieben.',
  },
  lateral: {
    id: 'lateral', name: 'Seitheben', muscle: 'shoulders', warm: ['shoulders'], perSide: true, load: 'weight', dumbbell: false,
    start: { new: 4, experienced: 6 }, variants: tempo(12, 20, 'lateral', 'Oben 2 Sekunden halten'),
    how: ['Steh aufrecht, die Kettlebell hängt seitlich neben dem Bein.', 'Heb den Arm mit leicht gebeugtem Ellenbogen seitlich bis auf Schulterhöhe.', 'Lass ihn langsam sinken, ohne unten auszuruhen.'],
    mistake: 'Schwung holen, den Oberkörper zur Seite kippen oder höher als die Schulter heben.',
  },
  splitsquat: {
    id: 'splitsquat', name: 'Bulgarian Split Squat', muscle: 'legs', warm: ['legs'], perSide: true, load: 'optional', dumbbell: true,
    start: { new: null, experienced: 6 }, variants: tempo(8, 15, 'splitsquat', slowPause),
    how: ['Stell den hinteren Fuß mit dem Spann auf einen Stuhl, der vordere Fuß steht weit genug davor.', 'Beug das vordere Knie und lass die Hüfte gerade nach unten sinken, der Oberkörper neigt sich leicht vor.', 'Drück dich über den ganzen vorderen Fuß wieder hoch.'],
    mistake: 'Zu nah am Stuhl stehen, sodass die Ferse abhebt, oder das Knie nach innen fallen lassen.',
  },
  pullthrough: {
    id: 'pullthrough', name: 'Plank mit Durch\u00ADziehen', muscle: 'core', warm: ['core', 'shoulders'], perSide: false, load: 'weight', dumbbell: false,
    start: { new: 4, experienced: 6 }, variants: tempo(8, 12, 'pullthrough', 'Füße enger zusammen'),
    how: ['Geh in den hohen Unterarmstütz auf den Händen, die Füße etwa hüftbreit, die Kettlebell liegt neben einer Hand.', 'Greif mit der anderen Hand unter dem Körper durch und zieh die Kettlebell auf die andere Seite.', 'Die Hüfte bleibt ruhig, dann wechsel die Hand. Jeder Zug zählt als eine Wiederholung.'],
    mistake: 'Die Hüfte mitdrehen oder den Po nach oben strecken.',
  },
  deadlift: {
    id: 'deadlift', name: 'Einbeiniges Kreuz\u00ADheben', muscle: 'legs', warm: ['legs', 'back'], perSide: true, load: 'weight', dumbbell: true,
    start: { new: 10, experienced: 10 }, variants: tempo(8, 15, 'deadlift', slow),
    how: ['Steh auf einem Bein, die Kettlebell in der gegenüberliegenden Hand, das Standknie leicht gebeugt.', 'Kipp den Oberkörper aus der Hüfte nach vorn, das freie Bein geht gestreckt nach hinten, der Rücken bleibt gerade.', 'Sobald du die Dehnung hinten im Oberschenkel spürst, schieb die Hüfte nach vorn und richte dich auf.'],
    mistake: 'Den Rücken rund machen oder die Hüfte aufdrehen. Halte dich anfangs mit der freien Hand an der Wand fest.',
  },
  swing: {
    id: 'swing', name: 'Swing', muscle: 'legs', warm: ['legs', 'back', 'core'], perSide: false, load: 'weight', dumbbell: false,
    start: { new: 10, experienced: 10 }, variants: [{ lo: 15, hi: 20, move: 'swing' }, { lo: 15, hi: 20, move: 'swing', hint: 'Einarmig, abwechselnd' }],
    how: ['Stell die Kettlebell etwas vor dich, greif sie mit beiden Händen, Rücken gerade, Hüfte nach hinten.', 'Zieh sie zwischen die Beine und stoß die Hüfte kraftvoll nach vorn. Die Arme führen nur, sie heben nicht.', 'Die Kettlebell fliegt bis auf Brusthöhe, dann lass sie zurückfallen und geh wieder aus der Hüfte mit.'],
    mistake: 'In die Knie gehen wie bei einer Kniebeuge, den Rücken rund machen oder die Kugel mit den Schultern hochheben.',
  },
  row: {
    id: 'row', name: 'Rudern einarmig', muscle: 'back', warm: ['back', 'arms'], perSide: true, load: 'weight', dumbbell: true,
    start: { new: 10, experienced: 10 }, variants: tempo(10, 20, 'row', slow),
    how: ['Stütz dich mit einer Hand auf einen Stuhl, der Rücken ist gerade und fast waagerecht.', 'Zieh die Kettlebell Richtung Hüfte, der Ellenbogen streift den Körper.', 'Lass sie ganz ab, bis das Schulterblatt nach vorn gleiten kann.'],
    mistake: 'Den Oberkörper mitdrehen, um Schwung zu holen.',
  },
  curl: {
    id: 'curl', name: 'Bizeps-Curls', muscle: 'arms', warm: ['arms'], perSide: true, load: 'weight', dumbbell: true,
    start: { new: 6, experienced: 10 }, variants: tempo(8, 15, 'curl', slow),
    how: ['Steh aufrecht, der Ellenbogen bleibt an der Seite.', 'Heb das Gewicht, ohne mit dem Rücken nachzuhelfen.', 'Lass es langsam ganz ab.'],
    mistake: 'Den Ellenbogen nach vorn schieben oder mit dem Körper schwingen.',
  },
  triceps: {
    id: 'triceps', name: 'Trizeps\u00ADstrecken über Kopf', muscle: 'arms', warm: ['arms'], perSide: false, load: 'weight', dumbbell: false,
    start: { new: 6, experienced: 10 }, variants: tempo(10, 15, 'triceps', slow),
    how: ['Halte die Kettlebell mit beiden Händen am Griff über dem Kopf, die Kugel zeigt nach unten.', 'Beug nur die Ellenbogen und senk sie hinter den Kopf, die Oberarme bleiben neben den Ohren.', 'Streck die Arme wieder ganz durch.'],
    mistake: 'Die Ellenbogen weit ausstellen oder ins Hohlkreuz fallen.',
  },
  goblet: {
    id: 'goblet', name: 'Goblet Squat', muscle: 'legs', warm: ['legs', 'core'], perSide: false, load: 'weight', dumbbell: true,
    start: { new: 10, experienced: 10 }, variants: tempo(10, 20, 'goblet', slowPause),
    how: ['Halte die Kettlebell mit beiden Händen seitlich am Griff dicht vor der Brust, Füße etwas breiter als die Hüfte.', 'Setz dich zwischen die Fersen, die Knie folgen den Zehen, der Oberkörper bleibt aufrecht.', 'Drück dich über den ganzen Fuß wieder hoch.'],
    mistake: 'Die Fersen abheben oder die Knie nach innen fallen lassen.',
  },
  floorpress: {
    id: 'floorpress', name: 'Floor Press einarmig', muscle: 'chest', warm: ['chest', 'arms', 'shoulders'], perSide: true, load: 'weight', dumbbell: true,
    start: { new: 6, experienced: 10 }, variants: tempo(8, 15, 'floorpress', slowPause),
    how: ['Leg dich auf den Rücken, Knie aufgestellt, die Kettlebell liegt am Unterarm. Nimm sie mit beiden Händen auf.', 'Drück gerade nach oben, bis der Arm gestreckt ist, das Handgelenk bleibt gerade.', 'Lass ab, bis der Oberarm den Boden leicht berührt, der Ellenbogen etwa 45 Grad vom Körper.'],
    mistake: 'Den Ellenbogen auf den Boden fallen lassen oder das Handgelenk abknicken.',
  },
  rearfly: {
    id: 'rearfly', name: 'Reverse Fly einarmig', muscle: 'shoulders', warm: ['shoulders', 'back'], perSide: true, load: 'weight', dumbbell: false,
    start: { new: 4, experienced: 4 }, variants: tempo(12, 20, 'rearfly', 'Oben 2 Sekunden halten'),
    how: ['Stütz dich mit einer Hand auf einen Stuhl, der Rücken ist gerade und fast waagerecht.', 'Heb den fast gestreckten Arm zur Seite, bis er auf Höhe des Rückens ist.', 'Lass ihn langsam sinken.'],
    mistake: 'Den Oberkörper aufdrehen oder den Ellenbogen stark beugen, dann wird es ein Rudern.',
  },
  pike: {
    id: 'pike', name: 'Pike-Liegestütze', muscle: 'shoulders', warm: ['shoulders', 'arms'], perSide: false, load: 'body', dumbbell: false, variants: tempo(6, 12, 'pike', slow),
    how: ['Geh in den Liegestütz und lauf mit den Füßen nach vorn, bis die Hüfte hoch über den Schultern steht.', 'Beug die Ellenbogen und senk den Kopf schräg nach vorn Richtung Boden.', 'Drück dich zurück, die Hüfte bleibt oben.'],
    mistake: 'Die Hüfte sinken lassen, dann wird es ein normaler Liegestütz.',
  },
  prone: {
    id: 'prone', name: 'Zug in Bauchlage', muscle: 'back', warm: ['back', 'shoulders'], perSide: false, load: 'body', dumbbell: false, variants: tempo(10, 20, 'prone', 'Hinten 2 Sekunden halten'),
    how: ['Leg dich auf den Bauch, Arme nach vorn gestreckt, Brust leicht angehoben, Blick zum Boden.', 'Zieh die Ellenbogen Richtung Hüfte und die Schulterblätter zusammen.', 'Streck die Arme wieder nach vorn, ohne sie abzulegen.'],
    mistake: 'Den Kopf in den Nacken legen oder mit Schwung hochkommen.',
  },
  taps: {
    id: 'taps', name: 'Plank mit Schulter\u00ADtippen', muscle: 'core', warm: ['core', 'shoulders'], perSide: false, load: 'body', dumbbell: false, variants: tempo(16, 30, 'taps', 'Füße enger zusammen'),
    how: ['Hoher Stütz auf den Händen, Füße etwas breiter als die Hüfte.', 'Tipp mit einer Hand auf die andere Schulter, dann wechsel.', 'Jedes Tippen zählt als eine Wiederholung.'],
    mistake: 'Die Hüfte von Seite zu Seite kippen.',
  },
  lunge: {
    id: 'lunge', name: 'Split Squat am Boden', muscle: 'legs', warm: ['legs'], perSide: true, load: 'body', dumbbell: false, variants: tempo(12, 20, 'lunge', slowPause),
    how: ['Mach einen großen Schritt nach vorn, beide Füße bleiben stehen.', 'Senk das hintere Knie gerade nach unten bis knapp über den Boden.', 'Drück dich über den vorderen Fuß hoch.'],
    mistake: 'Zu kurz stehen, sodass die vordere Ferse abhebt.',
  },
  bridge: {
    id: 'bridge', name: 'Glute Bridge', muscle: 'legs', warm: ['legs', 'core'], perSide: false, load: 'body', dumbbell: false, variants: tempo(15, 25, 'bridge', 'Oben 3 Sekunden halten'),
    how: ['Rückenlage, Füße nah am Po aufgestellt, Arme neben dem Körper.', 'Drück die Fersen in den Boden und heb die Hüfte, bis Schultern, Hüfte und Knie eine Linie bilden.', 'Oben kurz den Po anspannen, dann langsam ablassen.'],
    mistake: 'Ins Hohlkreuz drücken statt aus dem Po zu arbeiten.',
  },
  dips: {
    id: 'dips', name: 'Dips am Stuhl', muscle: 'arms', warm: ['arms', 'chest'], perSide: false, load: 'body', dumbbell: false, variants: tempo(8, 15, 'dips', slow),
    how: ['Stütz dich hinter dir auf eine feste Stuhlkante oder Bank, die nicht wegrutscht.', 'Beug die Ellenbogen nach hinten und senk den Po, bis die Oberarme fast waagerecht sind.', 'Drück dich hoch, die Schultern bleiben unten.'],
    mistake: 'Zu tief gehen oder die Schultern zu den Ohren ziehen. Bei Schulterschmerzen auslassen.',
  },
};

export interface Warmup { move: MoveId; name: string; hint: string }

export const WARMUP: Warmup[] = [
  { move: 'squat', name: 'Kniebeugen', hint: 'Ohne Gewicht, locker und gleichmäßig' },
  { move: 'hinge', name: 'Hüftbeugen', hint: 'Ohne Gewicht, wie beim Swing aus der Hüfte' },
  { move: 'floorpushup', name: 'Liegestütze', hint: 'Ein paar ruhige, auf den Knien geht auch' },
];
export const WARMUP_COUNT = WARMUP.length;
