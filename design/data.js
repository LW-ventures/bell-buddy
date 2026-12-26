// Sample data for the design preview only
export const week = { unitsDone: 2, units: 3, setsDone: 24, sets: 36, minDone: 41, min: 60, kg: '1.940', streak: 4 };
export const muscles = [['Rücken', 3, 6], ['Brust', 3, 6], ['Arme', 0, 6], ['Schultern', 6, 6], ['Beine', 9, 9], ['Rumpf', 3, 3]];
// 12 weeks x 7 days, 1 = trained (Di, Do, Sa)
export const history = Array.from({ length: 12 }, (_, w) =>
  Array.from({ length: 7 }, (_, d) => (w > 6 && [1, 3, 5].includes(d) && !(w === 11 && d === 5))));
export const exercises = {
  row: { name: 'Rudern einarmig', load: '10 kg', side: 'je Seite', lo: 10, hi: 20, reps: 14, muscle: 'Oberer Rücken, Bizeps',
    how: ['Stütz dich mit einer Hand auf Stuhl oder Bank ab, der Rücken bleibt gerade.', 'Zieh die Kettlebell zur Hüfte, nicht zur Schulter.', 'Lass sie in zwei bis drei Sekunden wieder ab.'],
    err: 'Den Oberkörper mitdrehen, um Schwung zu holen.' },
  push: { name: 'Liegestütze, Füße erhöht', load: 'Körpergewicht', side: '', lo: 10, hi: 20, reps: 15, muscle: 'Obere Brust, Trizeps',
    how: ['Stell die Füße auf einen Stuhl, die Hände etwas breiter als die Schultern.', 'Spann Bauch und Po an, der Körper bildet eine Linie.', 'Senk die Brust langsam ab und drück dich kräftig hoch.'],
    err: 'Die Hüfte durchhängen lassen.' },
  curl: { name: 'Bizeps-Curls', load: '10 kg', side: 'je Seite', lo: 8, hi: 15, reps: 11, muscle: 'Bizeps',
    how: ['Steh aufrecht, der Ellenbogen bleibt am Körper.', 'Heb das Gewicht, ohne mit dem Rücken zu schwingen.', 'Lass es langsam ganz ab.'],
    err: 'Den Ellenbogen nach vorn schieben.' },
  tri: { name: 'Trizepsstrecken über Kopf', load: '10 kg', side: '', lo: 10, hi: 15, reps: 12, muscle: 'Trizeps',
    how: ['Halte die Kettlebell mit beiden Händen am Griff über dem Kopf.', 'Beug nur die Ellenbogen und senk sie hinter den Kopf.', 'Streck die Arme wieder ganz durch.'],
    err: 'Ins Hohlkreuz fallen.' },
};
export const sets = [['row', 'push'], ['curl', 'tri']].flatMap((p) => [1, 2, 3].flatMap((n) => p.map((id) => ({ id, n }))));
export const about = {
  a: ['Triebwerk', 'Dunkles Titan, technische Schrift, Bernstein als Glut. Der Ring ist eine Turbine: Jeder Satz der Woche ist eine Schaufel und glüht, sobald er erledigt ist.', 'Am nächsten an deiner Beschreibung.'],
  b: ['Sichtbeton', 'Hell und architektonisch, mit Ultramarin wie Markierungen auf der Baustelle. Die Löcher in der Betonplatte sind dein Kalender und füllen sich mit jedem Training.', 'Die bewusste Abweichung: hell statt dunkel, dafür auch bei Sonne gut lesbar.'],
  c: ['Rücklicht', 'Nachtfahrt im Sportwagen: unscharfe Lichtspuren, Glasflächen darüber und eine durchgehende rote Leuchtleiste als Fortschritt.', 'Am edelsten, braucht aber wegen der Unschärfe die meiste Handyleistung.'],
};
