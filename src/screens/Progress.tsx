import { useEffect, useRef, useState } from 'react';
import { CaretRight } from '@phosphor-icons/react';
import Screen from '../ui/Screen';
import Sheet from '../ui/Sheet';
import Dial from '../ui/Dial';
import HoldButton from '../ui/HoldButton';
import ChartCard from '../ui/charts/ChartCard';
import Calendar from '../ui/charts/Calendar';
import Line, { type LinePoint } from '../ui/charts/Line';
import Columns from '../ui/charts/Columns';
import { dayLabel, kg, num } from '../ui/format';
import { ramp } from '../figure/ramp';
import { useStore } from '../store/useStore';
import { useCtx } from '../ui/useCtx';
import { EXERCISES, MUSCLES, type ExerciseId } from '../program/exercises';
import { UNITS } from '../program/program';
import { dayKey } from '../logic/dates';
import { best, calendar, shownGroups, movedKg, series, trainingMinutes, weeklyVolume, weekHeat, weekSets, weekStreak } from '../logic/stats';
import type { Session } from '../logic/types';

const oneDigit = (v: number) => v.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const reps = (n: number, weight: number | null) => (weight === null ? `${n} Wiederholungen` : `${n} Wiederholungen mit ${kg(weight)}`);

function Strength({ sessions }: { sessions: Session[] }) {
  const used = (Object.keys(EXERCISES) as ExerciseId[]).filter((id) => sessions.some((s) => s.sets.some((x) => x.exercise === id)));
  const [chosen, setChosen] = useState<ExerciseId | null>(null);
  // Without a choice, show the exercise with the longest history
  const id = chosen ?? [...used].sort((a, b) => series(sessions, b).length - series(sessions, a).length)[0];
  const data = id ? series(sessions, id) : [];
  const points: LinePoint[] = data.map((p, i) => ({
    date: p.date, value: p.reps, detail: [reps(p.reps, p.weight), EXERCISES[id].variants[p.variant]?.hint].filter(Boolean).join('. '),
    // A step up explains why the count drops: mark it in the curve
    mark: i === 0 ? undefined : p.variant !== data[i - 1].variant ? 'schwerer' : p.weight !== data[i - 1].weight && p.weight !== null ? `${num(p.weight)} kg` : undefined,
  }));
  return (
    <ChartCard title="Wirst du stärker?" table={data.length > 0 && (
      <table>
        <thead><tr><th>Datum</th><th>Bester Satz</th><th>Gewicht</th></tr></thead>
        <tbody>{data.map((p) => <tr key={p.date}><td>{dayLabel(p.date)}</td><td>{p.reps}</td><td>{p.weight === null ? 'ohne' : kg(p.weight)}</td></tr>)}</tbody>
      </table>
    )}>
      {used.length > 0 && (
        <select className="select" aria-label="Übung" value={id} onChange={(e) => setChosen(e.target.value as ExerciseId)}>
          {used.map((u) => <option key={u} value={u}>{EXERCISES[u].name}</option>)}
        </select>
      )}
      {points.length >= 2
        ? <Line key={id} points={points} warm label={`${EXERCISES[id].name}: bester Satz von ${points[0].value} auf ${points[points.length - 1].value} Wiederholungen`} />
        : <p>Nach zwei Einheiten mit derselben Übung siehst du hier deine Kurve.</p>}
    </ChartCard>
  );
}

function BodyWeightCard() {
  const entries = useStore((s) => s.bodyweight), log = useStore((s) => s.logWeight), remove = useStore((s) => s.removeWeight);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const value = Number(text.replace(',', '.'));
  const valid = value >= 20 && value <= 300;
  // From the second entry on the dial starts at the last value, 5 kg up and down
  const last = entries.length ? entries[entries.length - 1].kg : null;
  const around = last === null ? [] : Array.from({ length: 101 }, (_, i) => Math.round((last - 5 + i / 10) * 10) / 10);
  const picked = useRef(last ?? 0);
  useEffect(() => { picked.current = last ?? 0; }, [last]);
  const dialing = last !== null && !typing;
  const points: LinePoint[] = entries.map((e) => ({ date: `${e.date}T12:00:00`, value: e.kg, detail: kg(e.kg) }));
  return (
    <ChartCard title="Körpergewicht" table={entries.length > 0 && (
      <table>
        <thead><tr><th>Datum</th><th>Gewicht</th><th><span className="sr">Entfernen</span></th></tr></thead>
        <tbody>{[...entries].reverse().map((e) => <tr key={e.date}><td>{dayLabel(`${e.date}T12:00:00`)}</td><td>{kg(e.kg)}</td><td><button className="link" onClick={() => remove(e.date)}>Entfernen</button></td></tr>)}</tbody>
      </table>
    )}>
      {points.length >= 2 ? <Line points={points} label={`Körpergewicht von ${num(points[0].value)} auf ${num(points[points.length - 1].value)} Kilogramm`} />
        : <p>{points.length ? `Eingetragen: ${kg(points[0].value)}. Ab dem zweiten Wert entsteht eine Kurve.` : 'Freiwillig. Einmal pro Woche reicht, immer zur gleichen Tageszeit.'}</p>}
      {dialing ? (
        <div className="weigh-dial">
          <Dial key={last} size="wide" label="Heutiges Körpergewicht" values={around} value={last} text={oneDigit} say={(v) => `${oneDigit(v)} Kilogramm`} onChange={(v) => { picked.current = v; }} />
          <button className="soft wide" onClick={() => log(dayKey(new Date()), picked.current)}>Eintragen</button>
          <button className="plain" onClick={() => setTyping(true)}>Zahl eingeben</button>
        </div>
      ) : (
        <form className="weigh" onSubmit={(e) => { e.preventDefault(); if (valid) { log(dayKey(new Date()), value); setText(''); setTyping(false); } }}>
          <input inputMode="decimal" enterKeyHint="done" placeholder="kg" aria-label="Heutiges Körpergewicht in Kilogramm" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="soft" disabled={!valid}>Eintragen</button>
        </form>
      )}
    </ChartCard>
  );
}

export default function Progress() {
  const profile = useStore((s) => s.profile)!, sessions = useStore((s) => s.sessions), deleteSession = useStore((s) => s.deleteSession);
  const [open, setOpen] = useState<Session | null>(null);
  const [all, setAll] = useState(false);
  const ctx = useCtx();

  const today = new Date();
  const streak = weekStreak(sessions, today, ctx.trips);
  const days = calendar(sessions, profile, today);
  const { done, planned } = weekSets(ctx, today);
  const ratio = weekHeat(done, planned);
  const weeks = weeklyVolume(sessions, today);
  const sets = sessions.flatMap((s) => s.sets.map((x) => ({ ...x, at: x.at || s.startedAt })));
  const bests = (Object.keys(EXERCISES) as ExerciseId[]).flatMap((id) => { const b = best(sets, id); return b ? [b] : []; });
  const history = [...sessions].reverse();

  return (
    <Screen title="Fortschritt" sub={sessions.length ? `${sessions.length} ${sessions.length === 1 ? 'Einheit' : 'Einheiten'} bisher` : 'Füllt sich mit deinem ersten Training'}>
      <div data-tour="progress">
        <ChartCard title={streak ? `${streak} ${streak === 1 ? 'Woche' : 'Wochen'} in Folge` : 'Deine Serie'} table={sessions.length > 0 && (
          <table>
            <thead><tr><th>Tag</th><th>Sätze</th></tr></thead>
            <tbody>{days.filter((d) => d.sets > 0).reverse().map((d) => <tr key={dayKey(d.date)}><td>{dayLabel(d.date)}</td><td>{d.sets}</td></tr>)}</tbody>
          </table>
        )}>
          {!streak && <p>Eine Woche zählt ab zwei Einheiten.</p>}
          <Calendar days={days} />
        </ChartCard>
      </div>

      <ChartCard title="Sätze diese Woche">
        <ul className="meters">
          {shownGroups(done, planned).sort((a, b) => ratio[b] - ratio[a]).map((g) => (
            <li key={g}>
              <span>{MUSCLES[g]}</span>
              <span className="bar"><i style={{ width: `${ratio[g] * 100}%`, background: ramp(0.3 + 0.7 * ratio[g]) }} /></span>
              <b>{done[g]}/{planned[g]}</b>
            </li>
          ))}
        </ul>
      </ChartCard>

      <Strength sessions={sessions} />

      <ChartCard title="Bewegt pro Woche" table={weeks.length > 0 && (
        <table>
          <thead><tr><th>Woche ab</th><th>Einheiten</th><th>Gewicht</th></tr></thead>
          <tbody>{[...weeks].reverse().map((w) => <tr key={dayKey(w.start)}><td>{dayLabel(w.start)}</td><td>{w.sessions}</td><td>{num(w.kg)} kg</td></tr>)}</tbody>
        </table>
      )}>
        {weeks.length ? <><Columns weeks={weeks} /><p className="note">Gewicht mal Wiederholungen. Übungen mit Körpergewicht zählen nicht mit.</p></>
          : <p>Nach deiner ersten Einheit siehst du hier, wie viel du bewegt hast.</p>}
      </ChartCard>

      <BodyWeightCard />

      <section className="glass card">
        <h2>Bestwerte</h2>
        {bests.length ? (
          <ul className="rows">
            {bests.map((b) => (
              <li key={b.exercise}><div className="line"><span>{EXERCISES[b.exercise].name}<small>{dayLabel(b.at)}</small></span><b>{b.weight === null ? `${b.reps} Wdh.` : `${b.reps} × ${kg(b.weight)}`}</b></div></li>
            ))}
          </ul>
        ) : <p>Dein bester Satz je Übung steht hier.</p>}
      </section>

      <section className="glass card">
        <h2>Verlauf</h2>
        {history.length ? (
          <ul className="rows">
            {history.slice(0, all ? undefined : 5).map((s) => (
              <li key={s.id}>
                <button onClick={() => setOpen(s)}>
                  <span>{UNITS[s.unit].name}<small>{dayLabel(s.startedAt)}, {s.sets.length} Sätze, {trainingMinutes(s.startedAt, s.sets, !!UNITS[s.unit].round)} min</small></span>
                  <CaretRight aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        ) : <p>Noch keine Einheit gespeichert.</p>}
        {history.length > 5 && !all && <button className="soft wide" onClick={() => setAll(true)}>Alle {history.length} zeigen</button>}
      </section>

      {open && (
        <Sheet title={UNITS[open.unit].name} onClose={() => setOpen(null)}>
          <p>{dayLabel(open.startedAt)}, {num(movedKg(open.sets))} kg bewegt</p>
          <ul className="rows">
            {[...new Set(open.sets.map((x) => x.exercise))].map((id) => {
              const own = open.sets.filter((x) => x.exercise === id);
              return <li key={id}><div className="line"><span>{EXERCISES[id].name}<small>{own[0].weight === null ? 'Körpergewicht' : kg(own[0].weight)}</small></span><b>{own.map((x) => x.reps).join(', ')}</b></div></li>;
            })}
          </ul>
          <p className="note">Beim Löschen bleiben die vorgeschlagenen Gewichte, wie sie sind.</p>
          <HoldButton label="Einheit löschen" onConfirm={() => { deleteSession(open.id); setOpen(null); }} />
        </Sheet>
      )}
    </Screen>
  );
}
