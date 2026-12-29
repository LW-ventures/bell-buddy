// The words on the start screen. Picked by the day, so they stay the same until tomorrow.

export type Situation = 'active' | 'paused' | 'weekFull' | 'doneToday' | 'first' | 'comeback' | 'holiday' | 'training' | 'rest';

const HELLOS: { until: number; words: string[] }[] = [
  { until: 5, words: ['Noch wach', 'Hey, Nachteule'] },
  { until: 11, words: ['Guten Morgen', 'Moin', 'Morgen'] },
  { until: 18, words: ['Hallo', 'Hey', 'Hi'] },
  { until: 24, words: ['Guten Abend', 'N’Abend', 'Hey'] },
];

const LINES: Record<Situation, string[]> = {
  active: ['Dein Training läuft noch.', 'Du warst noch nicht fertig.', 'Da wartet noch der Rest auf dich.'],
  paused: ['Genieß deine Pause.', 'Heute haben die Gewichte frei.', 'Nichts zu tun. Gut so.'],
  weekFull: ['Alles warm. Starke Woche.', 'Die Woche ist im Kasten.', 'Alles geschafft, alles warm.'],
  doneToday: ['Für heute reicht es.', 'Schon erledigt. Stark.', 'Heute hast du geliefert.'],
  first: ['Bereit für dein erstes Training?', 'Noch ist alles kalt. Ändern wir das?', 'Lust, die ersten Gewichte zu bewegen?'],
  comeback: ['Schön, dass du wieder da bist.', 'Lange nicht gesehen. Locker rein?', 'Zurück an die Gewichte?'],
  holiday: ['Auch im Urlaub stark?', 'Heute geht es ohne Geräte.', 'Kurz was tun, dann wieder Ferien.'],
  training: ['Bereit, ein paar Gewichte zu bewegen?', 'Heute ist Trainingstag.', 'Zeit, warm zu werden.'],
  rest: ['Heute kühlst du ab.', 'Ruhetag. Lass es dir gut gehen.', 'Heute wachsen die Muskeln von allein.'],
};

const dayNumber = (d: Date) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);

/** `extra` joins the choice, for a line that depends on the body, like the coldest muscle. */
export function greeting(situation: Situation, name: string, now: Date, extra?: string): { hello: string; line: string } {
  const day = dayNumber(now);
  const words = HELLOS.find((h) => now.getHours() < h.until)!.words;
  const word = words[day % words.length];
  const lines = extra ? [...LINES[situation], extra] : LINES[situation];
  const mark = word.startsWith('Noch') ? '?' : '.';
  return { hello: `${word}${name ? `, ${name}` : ''}${mark}`, line: lines[day % lines.length] };
}
