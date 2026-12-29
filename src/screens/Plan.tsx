import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { CalendarPlus, CaretRight, Check } from '@phosphor-icons/react';
import Screen from '../ui/Screen';
import Sheet from '../ui/Sheet';
import UnitList from '../ui/UnitList';
import CalendarSheet from '../ui/CalendarSheet';
import { unlockSound } from '../ui/device';
import { useStore } from '../store/useStore';
import { EXTRA_WEEKS, PROGRAMS, UNITS, WEEKS, type UnitId } from '../program/program';
import ProgramSheet from './ProgramSheet';
import { addDays, dayKey, startOfWeek, weekday, WEEKDAYS, WEEKDAYS_SHORT } from '../logic/dates';
import { programWeek, steps } from '../logic/plan';
import { upcoming } from '../logic/schedule';

const date = new Intl.DateTimeFormat('de-DE', { day: 'numeric', month: 'numeric' });
const list = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} und ${items[items.length - 1]}`);

/** Shown once after the setup: what you got. */
function Welcome({ changed }: { changed: boolean }) {
  const profile = useStore((s) => s.profile)!, sessions = useStore((s) => s.sessions);
  const navigate = useNavigate();
  const program = PROGRAMS[profile.program];
  const week = programWeek(sessions, program), first = upcoming(profile, sessions, new Date(), 1)[0];
  return (
    <Screen
      title={`${changed ? 'Dein Plan ist angepasst' : 'Dein Plan steht'}${profile.name && `, ${profile.name}`}.`}
      footer={<div className="footer"><button className="cta" onClick={() => navigate('/', { replace: true })}>Alles klar</button></div>}
    >
      <section className="glass card">
        <h2>Programm {program.name}</h2>
        <p>{program.units.length === 5 ? 'Fünf' : 'Drei'} Einheiten im Wechsel, immer {list(profile.trainingDays.map((d) => WEEKDAYS[d]))}. Jede dauert {program.duration}.</p>
        {first && <p>Als Erstes: {dayKey(first.date) === dayKey(new Date()) ? 'heute' : WEEKDAYS[weekday(first.date)]}, {UNITS[first.unit].name}.</p>}
        <p>Die Gewichte sind ein Vorschlag. Du kannst sie vor jedem Satz ändern, und nach jeder Einheit passt die App sie an.</p>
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
  const start = useStore((s) => s.start), navigate = useNavigate();
  const welcome = (useLocation().state as { welcome?: 'new' | 'changed' } | null)?.welcome;
  const [open, setOpen] = useState<UnitId | null>(null);
  const [calendar, setCalendar] = useState(false);
  const [switching, setSwitching] = useState(false);
  if (welcome) return <Welcome changed={welcome === 'changed'} />;

  const today = new Date(), program = PROGRAMS[profile.program], week = programWeek(sessions, program);
  const next = upcoming(profile, sessions, today, 6);
  const monday = startOfWeek(today);
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = addDays(monday, i), key = dayKey(day);
    return { day, key, done: sessions.filter((s) => dayKey(s.startedAt) === key), planned: next.find((u) => dayKey(u.date) === key), sport: profile.sportDays.includes(weekday(day)) };
  });
  const units: UnitId[] = program.extra && EXTRA_WEEKS.includes(week) ? [...program.units, program.extra] : program.units;

  const train = (unit: UnitId) => {
    unlockSound();
    if (!active) start(unit);
    navigate('/training');
  };

  return (
    <Screen title="Plan" sub={`Woche ${week} von ${WEEKS}`}>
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
                  : planned ? <button onClick={() => setOpen(planned.unit)}>{UNITS[planned.unit].name}<small>geplant</small></button>
                  : <span className="free">{sport ? 'Anderer Sport' : 'Frei'}</span>}
              </span>
              {done.length > 0 && <Check weight="bold" role="img" aria-label="geschafft" />}
            </li>
          ))}
        </ul>
      </section>

      <section className="glass card">
        <h2>Als Nächstes</h2>
        <ul className="rows">
          {next.slice(0, 4).map((u) => (
            <li key={dayKey(u.date)}>
              <button onClick={() => setOpen(u.unit)}>
                <span>{UNITS[u.unit].name}<small>{WEEKDAYS[weekday(u.date)]}, {date.format(u.date)}</small></span>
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
              <button onClick={() => setOpen(u)}>
                <span>{UNITS[u].name}<small>{u === program.extra ? 'Zusatz, freiwillig' : `${steps(u, week, profile).length} Sätze`}</small></span>
                <CaretRight aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <button className="soft wide" onClick={() => setCalendar(true)}><CalendarPlus aria-hidden="true" />Termine in den Kalender</button>
      </section>

      {open && (
        <Sheet title={UNITS[open].name} onClose={() => setOpen(null)}>
          <UnitList unit={open} week={week} />
          <button className="cta" onClick={() => train(open)}>{active ? 'Laufendes Training fortsetzen' : 'Jetzt trainieren'}</button>
        </Sheet>
      )}
      {calendar && <CalendarSheet onClose={() => setCalendar(false)} />}
      {switching && <ProgramSheet onClose={() => setSwitching(false)} />}
    </Screen>
  );
}
