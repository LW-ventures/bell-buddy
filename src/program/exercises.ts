import type { MoveId } from '../figure/scene';

export type MuscleGroup = 'shoulders' | 'chest' | 'back' | 'arms' | 'core' | 'hips' | 'legs';
export type ExerciseId = 'pullup' | 'pushup' | 'press' | 'lateral' | 'splitsquat' | 'pullthrough' | 'deadlift' | 'swing' | 'row' | 'curl' | 'triceps' | 'goblet' | 'floorpress' | 'rearfly' | 'pike' | 'prone' | 'taps' | 'lunge' | 'bridge' | 'dips'
  | 'clean' | 'pullover' | 'halo' | 'hiphike' | 'sideraise' | 'sideplank' | 'stepup' | 'march' | 'slbridge' | 'birddog';

export const MUSCLES: Record<MuscleGroup, string> = { shoulders: 'Schultern', chest: 'Brust', back: 'Rücken', arms: 'Arme', core: 'Rumpf', hips: 'Hüfte', legs: 'Beine' };

/** One rung of difficulty that does not change the weight. */
export interface Variant { lo: number; hi: number; move: MoveId; /** shown on the training screen */ hint?: string }

export interface Exercise {
  id: ExerciseId;
  name: string;
  /** for narrow lists */
  short?: string;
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
  start?: { new: number | null; experienced: number | null };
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
    id: 'deadlift', name: 'Einbeiniges Kreuz\u00ADheben', muscle: 'legs', warm: ['legs', 'back', 'hips'], perSide: true, load: 'weight', dumbbell: true,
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
    id: 'row', name: 'Rudern einarmig', short: 'Rudern', muscle: 'back', warm: ['back', 'arms'], perSide: true, load: 'weight', dumbbell: true,
    start: { new: 10, experienced: 10 }, variants: tempo(10, 20, 'row', slow),
    how: ['Stütz dich mit einer Hand auf einen Stuhl, der Rücken ist gerade und fast waagerecht.', 'Zieh die Kettlebell Richtung Hüfte, der Ellenbogen streift den Körper.', 'Lass sie ganz ab, bis das Schulterblatt nach vorn gleiten kann.'],
    mistake: 'Den Oberkörper mitdrehen, um Schwung zu holen.',
  },
  curl: {
    id: 'curl', name: 'Bizeps-Curls', short: 'Curls', muscle: 'arms', warm: ['arms'], perSide: true, load: 'weight', dumbbell: true,
    start: { new: 6, experienced: 10 }, variants: tempo(8, 15, 'curl', slow),
    how: ['Steh aufrecht, der Ellenbogen bleibt an der Seite.', 'Heb das Gewicht, ohne mit dem Rücken nachzuhelfen.', 'Lass es langsam ganz ab.'],
    mistake: 'Den Ellenbogen nach vorn schieben oder mit dem Körper schwingen.',
  },
  triceps: {
    id: 'triceps', name: 'Trizeps\u00ADstrecken über Kopf', short: 'Trizeps', muscle: 'arms', warm: ['arms'], perSide: false, load: 'weight', dumbbell: false,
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
  clean: {
    id: 'clean', name: 'Clean', muscle: 'legs', warm: ['legs', 'back', 'arms'], perSide: true, load: 'weight', dumbbell: false,
    start: { new: 6, experienced: 10 }, variants: tempo(5, 10, 'clean', slow),
    how: ['Beug dich aus der Hüfte und schwing die Kettlebell mit einer Hand zwischen die Beine.', 'Streck die Hüfte kräftig und führ die Kugel nah am Körper hoch, der Ellenbogen bleibt an der Seite.', 'Dreh die Hand um die Kugel herum, bis sie weich am Unterarm vor der Schulter liegt.'],
    mistake: 'Die Kugel im Bogen hochreißen, sodass sie auf den Unterarm schlägt.',
  },
  pullover: {
    id: 'pullover', name: 'Pullover', muscle: 'back', warm: ['back', 'chest', 'arms'], perSide: false, load: 'weight', dumbbell: false,
    start: { new: 6, experienced: 10 }, variants: tempo(8, 15, 'pullover', slow),
    how: ['Leg dich auf den Rücken, Füße aufgestellt, und halte die Kettlebell mit beiden Händen über der Brust.', 'Führ sie mit leicht gebeugten Armen hinter den Kopf, so weit der untere Rücken am Boden bleibt.', 'Zieh sie auf demselben Weg zurück über die Brust.'],
    mistake: 'Ins Hohlkreuz gehen, um weiter nach hinten zu kommen.',
  },
  halo: {
    id: 'halo', name: 'Halo', muscle: 'shoulders', warm: ['shoulders', 'core', 'arms'], perSide: false, load: 'weight', dumbbell: false,
    start: { new: 4, experienced: 6 }, variants: tempo(8, 14, 'halo', 'Ganz langsam, 4 Sekunden je Kreis'),
    how: ['Halte die Kettlebell mit beiden Händen seitlich am Griff vor der Brust, die Kugel zeigt nach oben.', 'Führ sie eng einmal um den Kopf, Bauch und Po bleiben fest.', 'Wechsel nach jedem Kreis die Richtung. Jeder Kreis zählt.'],
    mistake: 'Den Kopf wegducken oder ins Hohlkreuz ausweichen.',
  },
  hiphike: {
    id: 'hiphike', name: 'Becken heben', muscle: 'hips', warm: ['hips'], perSide: true, load: 'optional', dumbbell: false,
    start: { new: null, experienced: null }, variants: tempo(10, 15, 'hiphike', 'Oben 3 Sekunden halten'),
    how: ['Stell dich mit einem Bein seitlich auf die unterste Treppenstufe und halte dich leicht am Geländer fest.', 'Lass das freie Bein sinken, sodass das Becken auf dieser Seite absinkt. Das Standbein bleibt gestreckt.', 'Zieh das Becken über die Kraft der Standhüfte wieder hoch, bis die freie Seite etwas höher steht.'],
    mistake: 'Das Standknie beugen, dann arbeitet der Oberschenkel statt der Hüfte.',
  },
  sideraise: {
    id: 'sideraise', name: 'Bein heben in Seitlage', muscle: 'hips', warm: ['hips'], perSide: true, load: 'body', dumbbell: false, variants: tempo(12, 20, 'sideraise', 'Oben 3 Sekunden halten'),
    how: ['Leg dich auf die Seite, das untere Bein ist angewinkelt, das obere gestreckt in einer Linie mit dem Körper.', 'Heb das obere Bein etwa 30 bis 40 Grad, die Zehen zeigen nach vorn oder leicht zum Boden.', 'Senk es langsam, ohne es abzulegen.'],
    mistake: 'Die Hüfte nach hinten kippen oder das Bein nach vorn wandern lassen.',
  },
  sideplank: {
    id: 'sideplank', name: 'Seitstütz mit Hüftheben', muscle: 'core', warm: ['core', 'hips'], perSide: true, load: 'body', dumbbell: false,
    variants: [
      { lo: 8, hi: 15, move: 'kneeplank', hint: 'Auf den Knien' },
      { lo: 8, hi: 15, move: 'sideplank', hint: 'Beine gestreckt' },
      { lo: 8, hi: 15, move: 'sideplank', hint: 'Beine gestreckt, oben 3 Sekunden halten' },
    ],
    how: ['Stütz dich seitlich auf den Unterarm, der Ellenbogen steht genau unter der Schulter.', 'Heb die Hüfte, bis der Körper eine gerade Linie bildet.', 'Senk sie langsam bis knapp über den Boden.'],
    mistake: 'In die Schulter sinken oder die Hüfte nach hinten schieben.',
  },
  stepup: {
    id: 'stepup', name: 'Seitlicher Step-up', muscle: 'hips', warm: ['hips', 'legs'], perSide: true, load: 'optional', dumbbell: false,
    start: { new: null, experienced: null }, variants: tempo(8, 15, 'stepup', slow),
    how: ['Stell dich seitlich neben eine Stufe, der nahe Fuß steht ganz darauf.', 'Drück dich nur mit diesem Bein hoch, das Becken bleibt waagerecht.', 'Senk dich langsam, bis die andere Ferse den Boden antippt.'],
    mistake: 'Sich mit dem unteren Fuß abstoßen oder das Knie nach innen fallen lassen.',
  },
  march: {
    id: 'march', name: 'Marsch mit Kettlebell', muscle: 'hips', warm: ['hips', 'core'], perSide: true, load: 'weight', dumbbell: false,
    start: { new: 4, experienced: 6 }, variants: tempo(8, 15, 'march', 'Oben 3 Sekunden halten'),
    how: ['Steh aufrecht, die Kettlebell hängt in einer Hand neben dem Bein.', 'Heb langsam das Knie auf der Seite der Kettlebell bis auf Hüfthöhe. Das andere Bein hält dich.', 'Stell den Fuß leise ab. Nach allen Wiederholungen wechselst du die Seite.'],
    mistake: 'Das Becken zur Seite absinken lassen oder sich vom Gewicht wegneigen.',
  },
  slbridge: {
    id: 'slbridge', name: 'Einbeinige Brücke', muscle: 'hips', warm: ['hips', 'legs', 'core'], perSide: true, load: 'body', dumbbell: false, variants: tempo(8, 15, 'slbridge', 'Oben 3 Sekunden halten'),
    how: ['Rückenlage, ein Fuß steht nah am Po, das andere Bein ist gestreckt in der Luft.', 'Drück die Ferse in den Boden und heb die Hüfte, bis Schulter, Hüfte und Knie eine Linie bilden.', 'Beide Beckenseiten bleiben gleich hoch, dann langsam ablassen.'],
    mistake: 'Das Becken zur freien Seite abkippen lassen. Wird es zu schwer, stell beide Füße auf.',
  },
  birddog: {
    id: 'birddog', name: 'Vierfüßler, Arm und Bein', muscle: 'core', warm: ['core', 'hips', 'back'], perSide: true, load: 'body', dumbbell: false, variants: tempo(8, 12, 'birddog', 'Gestreckt 5 Sekunden halten'),
    how: ['Knie dich auf Hände und Knie, der Rücken ist gerade.', 'Streck langsam einen Arm nach vorn und das gegenüberliegende Bein nach hinten.', 'Halte kurz, das Becken bleibt waagerecht, dann zurück.'],
    mistake: 'Das Bein so hoch heben, dass du ins Hohlkreuz fällst.',
  },
};

export interface Warmup { move: MoveId; name: string; hint: string }

export const WARMUP: Warmup[] = [
  { move: 'squat', name: 'Kniebeugen', hint: 'Ohne Gewicht, locker und gleichmäßig' },
  { move: 'hinge', name: 'Hüftbeugen', hint: 'Ohne Gewicht, wie beim Swing aus der Hüfte' },
  { move: 'floorpushup', name: 'Liegestütze', hint: 'Ein paar ruhige, auf den Knien geht auch' },
];
export const WARMUP_COUNT = WARMUP.length;

/** The same number of movements, without push-ups. */
const GENTLE_WARMUP: Warmup[] = [WARMUP[0], WARMUP[1], { move: 'birddog', name: 'Vierfüßler', hint: 'Arm und Bein strecken, nach jedem Mal die Seite wechseln' }];
export const warmupFor = (gentle?: boolean) => (gentle ? GENTLE_WARMUP : WARMUP);

/** Does this exercise light up the group? The hips glow along with the legs. */
export const warms = (ex: Exercise, group: MuscleGroup) => ex.warm.includes(group) || (group === 'hips' && ex.warm.includes('legs'));
