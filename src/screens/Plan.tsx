import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CalendarPlus, CaretRight, Check } from '@phosphor-icons/react';
import Screen from '../ui/Screen';
import Sheet from '../ui/Sheet';
import UnitList from '../ui/UnitList';
import { useCtx } from '../ui/useCtx';
import CalendarSheet from '../ui/CalendarSheet';
import { unlockSound } from '../ui/device';
import { useStore } from '../store/useStore';
import { EXTRA_WEEKS, PROGRAMS, UNITS, WEEKS, type UnitId } from '../program/program';
import ProgramSheet from './ProgramSheet';
import TripSheet from './TripSheet';
import { addDays, dayKey, startOfWeek, weekday, WEEKDAYS, WEEKDAYS_SHORT } from '../logic/dates';
import { programWeek, amount } from '../logic/plan';
import { programOn, upcoming } from '../logic/schedule';
import { tripOn } from '../logic/trips';
import type { Trip } from '../logic/types';
import { freeDays, originalDay } from '../logic/moves';

const date = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' });
const shortName = (key: string) => WEEKDAYS_SHORT[weekday(`${key}T12:00:00`)];
const TRIP_TEXT = { same: 'Gleicher Umfang ohne Geräte', short: 'Kürzer ohne Geräte', off: 'Ganz aussetzen' };
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} und ${items[items.length - 1]}`);

/** Shown once after the setup: what you got. */
function Welcome({ changed }: { changed: boolean }) {
  const profile = useStore((s) => s.profile)!, sessions = useStore((s) => s.sessions);
  const navigate = useNavigate(), ctx = useCtx();
  const program = PROGRAMS[profile.program];
  const week = programWeek(sessions, program), first = upcoming(ctx, new Date(), 1)[0];
  return (
    <Screen
      title={`${changed ? 'Dein Plan ist angepasst' : 'Dein Plan steht'}${profile.name && `, ${profile.name}`}.`}
      footer={<div className="footer"><button className="cta" onClick={() => navigate('/', { replace: true })}>Alles klar</button></div>}
    >
      <section className="glass card">
        <h2>Programm {program.name}</h2>
        <p>{{ 2: 'Zwei', 3: 'Drei', 5: 'Fünf' }[program.units.length]} Einheiten im Wechsel, immer {list(profile.trainingDays.map((d) => WEEKDAYS[d]))}. Jede dauert {program.duration}.</p>
        {first && <p>Als Erstes: {dayKey(first.date) === dayKey(new Date()) ? 'heute' : WEEKDAYS[weekday(first.date)]}, {UNITS[first.unit].name}.</p>}
        <p>Die Gewichte sind ein Vorschlag. Du kannst sie vor jedem Satz ändern, und nach jeder Einheit passt die App sie an.</p>
        {program.gentle && <p>Müde Muskeln am Po sind gewollt. Stechende Schmerzen in Hüfte, Leiste oder Knie nicht: Dann die Übung auslassen und ärztlich oder physiotherapeutisch abklären lassen.</p>}
      </section>
      {program.units.map((unit) => (
        <section className="glass card" key={unit}>
          <h2>{UNITS[unit].name}</h2>
          <UnitList unit={unit} week={week} />
        </section>
      ))}
    </Screen>
  );
}

export default function Plan() {
  const profile = useStore((s) => s.profile)!, sessions = useStore((s) => s.sessions), active = useStore((s) => s.active);
  const start = useStore((s) => s.start), navigate = useNavigate(), ctx = useCtx();
  const move = useStore((s) => s.move), unmove = useStore((s) => s.unmove), moves = useStore((s) => s.moves);
  const welcome = (useLocation().state as { welcome?: 'new' | 'changed' } | null)?.welcome;
  const [open, setOpen] = useState<{ unit: UnitId; date?: Date } | null>(null);
  const [calendar, setCalendar] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [trip, setTrip] = useState<Trip | 'new' | null>(null);
  if (welcome) return <Welcome changed={welcome === 'changed'} />;

  const today = new Date(), program = PROGRAMS[profile.program], week = programWeek(sessions, program);
  const next = upcoming(ctx, today, 6);
  const now = programOn(today, ctx), away = tripOn(ctx.trips, today);
  const trips = ctx.trips.filter((t) => t.to >= dayKey(today));
  const todayKey = dayKey(today);
  const movedFrom = (key: string) => { const from = originalDay(moves, key); return from === key ? null : shortName(from); };
  const monday = startOfWeek(today);
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i), key = dayKey(day);
    return { day, key, done: sessions.filter((s) => dayKey(s.startedAt) === key), planned: next.find((u) => dayKey(u.date) === key), sport: profile.sportDays.includes(weekday(day)) };
  });
  const units: UnitId[] = !away && program.extra && EXTRA_WEEKS.includes(week) ? [...program.units, program.extra] : now.units;

  const train = (unit: UnitId) => {
    unlockSound();
    if (!active) start(unit);
    navigate('/training');
  };

  return (
    <Screen title="Plan" sub={away ? 'Ferien' : `Woche ${week} von ${WEEKS}`}>
      <section className="glass card plan-row">
        <ul className="rows">
          <li>
            <button onClick={() => setSwitching(true)} disabled={!!active}>
              <span>{program.name}<small>{active ? 'Wechseln geht nach dem laufenden Training' : `${program.days}, ${program.duration}`}</small></span>
              <CaretRight aria-hidden="true" />
            </button>
          </li>
        </ul>
      </section>

      <section className="glass card">
        <h2>Diese Woche</h2>
        <ul className="week">
          {days.map(({ day, key, done, planned, sport }) => (
            <li key={key} data-today={key === dayKey(today) || undefined}>
              <span className="day">{WEEKDAYS_SHORT[weekday(day)]}<small>{date.format(day)}</small></span>
              <span>
                {done.length ? done.map((s) => <span key={s.id} className="done">{UNITS[s.unit].name}<small>{s.sets.length} Sätze</small></span>)
                  : planned ? <button onClick={() => setOpen({ unit: planned.unit, date: planned.date })}>{UNITS[planned.unit].name}<small>{movedFrom(key) ? `verschoben von ${movedFrom(key)}` : 'geplant'}</small></button>
                  : <span className="free">{moves[key] === null ? 'Fällt aus' : moves[key] ? `Verschoben auf ${shortName(moves[key]!)}` : tripOn(ctx.trips, day)?.mode === 'off' ? 'Pause' : sport ? 'Anderer Sport' : 'Frei'}</span>}
                {!done.length && key >= todayKey && (moves[key] === null || (planned && movedFrom(key))) && <button className="link" onClick={() => unmove(key)}>Zurücknehmen</button>}
              </span>
              {done.length > 0 && <Check weight="bold" role="img" aria-label="geschafft" />}
            </li>
          ))}
        </ul>
      </section>

      <section className="glass card">
        <h2>Ferien</h2>
        {trips.length > 0 && (
          <ul className="rows">
            {trips.map((t) => (
              <li key={t.from}>
                <button onClick={() => setTrip(t)}>
                  <span>{date.format(new Date(`${t.from}T12:00:00`))} bis {date.format(new Date(`${t.to}T12:00:00`))}<small>{TRIP_TEXT[t.mode]}</small></span>
                  <CaretRight aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {away && away.mode !== 'off' && !program.gentle && <p className="note">Der Rücken lässt sich ohne Geräte nur leicht trainieren.</p>}
        <button className="soft wide" onClick={() => setTrip('new')}>Ferien eintragen</button>
      </section>

      <section className="glass card">
        <h2>Als Nächstes</h2>
        <ul className="rows">
          {next.slice(0, 4).map((u, i) => (
            <li key={dayKey(u.date)}>
              <button data-tour={i === 0 ? 'next' : undefined} onClick={() => setOpen({ unit: u.unit, date: u.date })}>
                <span>{UNITS[u.unit].name}<small>{WEEKDAYS[weekday(u.date)]}, {date.format(u.date)}{movedFrom(dayKey(u.date)) && `, verschoben von ${movedFrom(dayKey(u.date))}`}</small></span>
                <CaretRight aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <p className="note">Nichts verfällt. Fällt ein Tag aus, rückt die Einheit nach.</p>
      </section>

      <section className="glass card">
        <h2>Einheiten</h2>
        <ul className="rows">
          {units.map((u) => (
            <li key={u}>
              <button onClick={() => setOpen({ unit: u })}>
                <span>{UNITS[u].name}<small>{u === program.extra ? 'Zusatz, freiwillig' : amount(u, week, profile)}</small></span>
                <CaretRight aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <button className="soft wide" onClick={() => setCalendar(true)}><CalendarPlus aria-hidden="true" />Termine in den Kalender</button>
      </section>

      {open && (
        <Sheet title={UNITS[open.unit].name} onClose={() => setOpen(null)}>
          <UnitList unit={open.unit} week={week} />
          <button className="cta" onClick={() => train(open.unit)}>{active ? 'Laufendes Training fortsetzen' : 'Jetzt trainieren'}</button>
          {open.date && (
            <>
              <div data-tour="move">
                <h3 className="move-title">Nur dieses Mal verschieben</h3>
                <div className="chips" role="group" aria-label="Neuer Tag">
                  {freeDays(open.date, ctx, today).map((d) => (
                    <button key={dayKey(d)} aria-label={`${WEEKDAYS[weekday(d)]}, ${date.format(d)}`} onClick={() => { move(dayKey(open.date!), dayKey(d)); setOpen(null); }}>{WEEKDAYS_SHORT[weekday(d)]} {date.format(d)}</button>
                  ))}
                </div>
              </div>
              <button className="plain" onClick={() => { move(dayKey(open.date!), null); setOpen(null); }}>Ausfallen lassen</button>
              <p className="note">Exportierte Kalendertermine ändern sich nicht mit.</p>
            </>
          )}
        </Sheet>
      )}
      {calendar && <CalendarSheet onClose={() => setCalendar(false)} />}
      {switching && <ProgramSheet onClose={() => setSwitching(false)} />}
      {trip && <TripSheet trip={trip === 'new' ? null : trip} onClose={() => setTrip(null)} />}
    </Screen>
  );
}
