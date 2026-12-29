import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import Dial from '../ui/Dial';
import { stage, useScene } from '../figure/scene';
import { useKeyboardInset } from '../ui/device';
import { useStore } from '../store/useStore';
import { PROGRAMS } from '../program/program';
import { WEEKDAYS, WEEKDAYS_SHORT } from '../logic/dates';
import type { Profile, Weekday } from '../logic/types';
import { num } from '../ui/format';
import ProgramChoices from '../ui/ProgramChoices';
import ImportBackup from '../ui/ImportBackup';

const BELLS = [4, 6, 8, 10, 12, 14, 16, 20, 24];
const DUMBBELLS = [5, 7.5, 10, 12.5, 15, 20, 25];
const EMPTY: Profile = { name: '', figure: 'male', program: 'aufbau', level: 'new', pushups: 10, pullups: 0, hasBar: true, kettlebells: [], dumbbells: [], trainingDays: [], sportDays: [], restShort: 30, restLong: 45, sound: true };

const toggle = <T extends number>(list: T[], value: T) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value].sort((a, b) => a - b));

const COUNTS = Array.from({ length: 100 }, (_, i) => i);

function Count({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return <div className="field"><Dial label={label} values={COUNTS} value={value} onChange={onChange} /></div>;
}

function Chips<T extends number>({ options, chosen, onChange, label }: { options: { value: T; text: string; name?: string }[]; chosen: T[]; onChange: (v: T[]) => void; label: string }) {
  return (
    <div className="chips" role="group" aria-label={label}>
      {options.map((o) => <button key={o.value} aria-pressed={chosen.includes(o.value)} aria-label={o.name} onClick={() => onChange(toggle(chosen, o.value))}>{o.text}</button>)}
    </div>
  );
}

export default function Setup() {
  const stored = useStore((s) => s.profile), save = useStore((s) => s.saveProfile), navigate = useNavigate();
  const beginTour = useStore((s) => s.beginTour);
  const [p, setP] = useState<Profile>(stored ?? EMPTY);
  const [at, setAt] = useState(0);
  const panel = useRef<HTMLElement>(null);
  useScene({ kind: 'cold' }, panel);
  // The figure behind follows the choice before it is saved
  useEffect(() => { stage.preview = p.figure; }, [p.figure]);
  useEffect(() => () => { stage.preview = null; }, []);

  const set = (patch: Partial<Profile>) => setP((old) => ({ ...old, ...patch }));
  const days = WEEKDAYS_SHORT.map((text, i) => ({ value: i as Weekday, text, name: WEEKDAYS[i] }));

  // Push-ups, pull-ups and dumbbells do not occur in the hip programmes
  const gentle = !!PROGRAMS[p.program].gentle;
  const questions: { title: string; text?: string; body: ReactNode; ok: boolean; button?: string }[] = [
    { title: 'Wie heißt du?', text: 'Der Name bleibt auf diesem Gerät.', ok: true, button: p.name.trim() ? undefined : 'Überspringen', body: (
      <input className="name-field" value={p.name} maxLength={20} onChange={(e) => set({ name: e.target.value })} aria-label="Dein Vorname" placeholder="Vorname" autoComplete="given-name" enterKeyHint="next"
        onKeyDown={(e) => { if (e.key === 'Enter') { e.currentTarget.blur(); setAt(1); } }} />) },
    { title: 'Welche Figur soll dir die Übungen zeigen?', ok: true, body: (
      <div className="chips" role="group" aria-label="Figur">
        <button aria-pressed={p.figure === 'male'} onClick={() => set({ figure: 'male' })}>Mann</button>
        <button aria-pressed={p.figure === 'female'} onClick={() => set({ figure: 'female' })}>Frau</button>
      </div>) },
    { title: 'Wie viel Erfahrung hast du?', ok: true, body: (
      <div className="chips choices" role="group" aria-label="Erfahrung">
        <button aria-pressed={p.level === 'new'} onClick={() => set({ level: 'new' })}>Neu dabei<small>Leichtere Gewichte zum Start</small></button>
        <button aria-pressed={p.level === 'experienced'} onClick={() => set({ level: 'experienced' })}>Mit Erfahrung<small>Du kennst Kettlebell-Übungen schon</small></button>
      </div>) },
    { title: 'Wie willst du trainieren?', ok: true, body: <ProgramChoices value={p.program} onChoose={(program) => set({ program })} /> },
    ...(gentle ? [] : [{ title: 'Wie viele Liegestütze schaffst du am Stück?', ok: true, body: <Count value={p.pushups} onChange={(pushups) => set({ pushups })} label="Liegestütze" /> },
    { title: 'Und Klimmzüge?', ok: true, body: (
      <>
        {p.hasBar && <Count value={p.pullups} onChange={(pullups) => set({ pullups })} label="Klimmzüge" />}
        <div className="chips"><button aria-pressed={!p.hasBar} onClick={() => set({ hasBar: !p.hasBar })}>Ich habe keine Stange</button></div>
      </>) }]),
    { title: 'Welche Kettlebells hast du?', text: 'Alle Gewichte, die bei dir stehen.', ok: p.kettlebells.length > 0,
      body: <Chips label="Kettlebells" options={BELLS.map((w) => ({ value: w, text: `${w} kg` }))} chosen={p.kettlebells} onChange={(kettlebells) => set({ kettlebells })} /> },
    ...(gentle ? [] : [{ title: 'Auch Kurzhanteln?', text: 'Gewicht je Hantel. Sie kommen erst zum Einsatz, wenn die Kettlebells zu leicht werden.', ok: true,
      body: <Chips label="Kurzhanteln" options={DUMBBELLS.map((w) => ({ value: w, text: `${num(w)} kg` }))} chosen={p.dumbbells} onChange={(dumbbells) => set({ dumbbells })} /> }]),
    { title: 'An welchen Tagen willst du trainieren?', text: PROGRAMS[p.program].advice, ok: p.trainingDays.length >= 2,
      body: <Chips label="Trainingstage" options={days} chosen={p.trainingDays} onChange={(trainingDays) => set({ trainingDays })} /> },
    { title: 'Machst du nebenbei anderen Sport?', text: 'Dann liegen die Beine möglichst nicht am Tag davor. Sonst einfach weiter.', ok: true,
      body: <Chips label="Tage mit anderem Sport" options={days} chosen={p.sportDays} onChange={(sportDays) => set({ sportDays })} /> },
  ];

  const q = questions[at], last = at === questions.length - 1;
  const keyboard = useKeyboardInset(at === 0);
  const next = () => {
    if (!last) return setAt(at + 1);
    // Only for someone new, not after changing the answers
    if (!stored) beginTour();
    save({ ...p, name: p.name.trim() });
    navigate('/plan', { replace: true, state: { welcome: stored ? 'changed' : 'new' } });
  };

  return (
    <main className="side">
      <section className="glass panel" ref={panel} key={at} style={keyboard ? { bottom: keyboard + 8, '--keyboard': `${keyboard}px` } as CSSProperties : undefined}>
        <p className="count">Frage {at + 1} von {questions.length}</p>
        <h1>{q.title}</h1>
        {q.text && <p>{q.text}</p>}
        {q.body}
        <button className="cta" onClick={next} disabled={!q.ok}>{q.button ?? (last ? 'Plan erstellen' : 'Weiter')}</button>
        {at > 0 ? <button className="plain" onClick={() => setAt(at - 1)}>Zurück</button>
          : stored ? <button className="plain" onClick={() => navigate(-1)}>Abbrechen</button>
          : <ImportBackup className="plain" label="Ich habe eine Sicherung" />}
      </section>
    </main>
  );
}
