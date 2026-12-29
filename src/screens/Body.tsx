import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowsClockwise, GearSix } from '@phosphor-icons/react';
import { useScene, type Heat } from '../figure/scene';
import Tabs from '../ui/Tabs';
import Spoken from '../ui/Spoken';
import { buddyOn } from '../logic/buddy';
import { finaleTitle, introTitle, stepOf } from '../logic/tour';
import Sheet from '../ui/Sheet';
import { useCtx } from '../ui/useCtx';
import { unlockSound } from '../ui/device';
import { useStore } from '../store/useStore';
import { EXERCISES, MUSCLES, type MuscleGroup } from '../program/exercises';
import { EXTRA_WEEKS, PROGRAMS, programOf, UNITS, type UnitId } from '../program/program';
import { WEEKDAYS, weekday, dayKey } from '../logic/dates';
import { amount, programWeek, steps } from '../logic/plan';
import { isTrainingDay, nextUnit, programOn, trainedOn, upcoming } from '../logic/schedule';
import { restartHint, tripOn } from '../logic/trips';
import { greeting, type Situation } from '../logic/greeting';
import { addDays } from '../logic/dates';
import { remaining } from '../logic/session';
import { allWarm, shownGroups, weekHeat, weekSets } from '../logic/stats';

const until = new Intl.DateTimeFormat('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
const COLD_TEXT: Record<MuscleGroup, string> = {
  shoulders: 'Deine Schultern sind', chest: 'Deine Brust ist', back: 'Dein Rücken ist', arms: 'Deine Arme sind', core: 'Dein Rumpf ist', hips: 'Deine Hüfte ist', legs: 'Deine Beine sind',
};
// Where each label floats, so that no two ever collide
const SPOTS: Record<MuscleGroup, { top: string; right?: boolean }> = {
  shoulders: { top: '16%', right: true }, arms: { top: '32%', right: true },
  chest: { top: '18%' }, back: { top: '27%' }, core: { top: '36%' }, hips: { top: '44%', right: true }, legs: { top: '45%' },
};
const PRIORITY: MuscleGroup[] = ['arms', 'back', 'chest', 'shoulders', 'hips', 'legs', 'core'];

export default function Body() {
  const profile = useStore((s) => s.profile)!, sessions = useStore((s) => s.sessions), active = useStore((s) => s.active);
  const start = useStore((s) => s.start), move = useStore((s) => s.move), navigate = useNavigate(), ctx = useCtx();
  const [asking, setAsking] = useState(false);
  const tour = useStore((s) => s.tour), goTour = useStore((s) => s.goTour);
  // Greeting and farewell of the tour take the place of the usual panel
  const guiding = tour === 'intro' || tour === 'finale';
  const [turn, setTurn] = useState(0);
  const panel = useRef<HTMLElement>(null);

  const today = new Date();
  // The first look at the app each day is Bell Buddy's entrance
  const [entrance] = useState(() => buddyOn(profile) && !active && !useStore.getState().tour && useStore.getState().greeted !== dayKey(today));
  const greet = useStore((s) => s.greet);
  useEffect(() => { if (entrance) greet(dayKey(new Date())); }, [entrance, greet]);
  const { done, planned } = weekSets(ctx, today, active?.sets);
  const ratio = weekHeat(done, planned);
  const heat: Heat = { ...ratio, neutral: 0.6 };
  useScene({ kind: 'body', heat, turn, buddy: guiding && buddyOn(profile) ? 'guide' : entrance && !tour ? 'enter' : undefined }, panel);

  const unit = active?.unit ?? nextUnit(ctx, today);
  const trip = tripOn(ctx.trips, today);
  const paused = !active && trip?.mode === 'off' && !isTrainingDay(today, ctx) && !trainedOn(sessions, today);
  const program = active ? programOf(active.unit) : programOn(today, ctx);
  const week = active?.week ?? programWeek(sessions, PROGRAMS[profile.program]);
  const next = upcoming(ctx, today, 2).find((u) => dayKey(u.date) !== dayKey(today));
  const nextText = next ? `Nächstes Training: ${WEEKDAYS[weekday(next.date)]}, ${UNITS[next.unit].name}.` : '';

  const shown = shownGroups(done, planned);
  const byCold = (shown.length ? PRIORITY.filter((g) => shown.includes(g)) : [...PRIORITY]).sort((a, b) => ratio[a] - ratio[b]);
  const inUnit = new Set(steps(unit, week, profile).map((s) => EXERCISES[s.exercise].muscle));
  const coldest = byCold.find((g) => inUnit.has(g) && ratio[g] < 1) ?? byCold[0];
  const warmest = [...byCold].sort((a, b) => ratio[b] - ratio[a])[0];
  const labels = [...new Set([warmest, byCold[0], byCold[1]])].filter((g) => planned[g] > 0);

  // Ten days without training, but not on holiday, is worth a word of its own
  const last = sessions[sessions.length - 1];
  const away = !!last && dayKey(last.startedAt) < dayKey(addDays(today, -10));

  let situation: Situation, extra: string | undefined, text: string, button = 'Training starten';
  if (active) {
    situation = 'active';
    text = `${UNITS[active.unit].name}: ${active.sets.length} von ${active.sets.length + remaining(steps(active.unit, active.week, profile), active.sets, active.skipped).length} Sätzen geschafft.`;
    button = 'Weitermachen';
  } else if (paused) {
    situation = 'paused';
    text = `Pause bis ${until.format(new Date(`${trip!.to}T12:00:00`))}. ${nextText}`;
    button = 'Trotzdem trainieren';
  } else if (allWarm(done, planned)) {
    situation = 'weekFull';
    text = `Die Woche ist voll. ${nextText}`;
    button = 'Trotzdem trainieren';
  } else if (trainedOn(sessions, today)) {
    situation = 'doneToday';
    text = nextText;
    button = 'Trotzdem trainieren';
  } else if (isTrainingDay(today, ctx)) {
    situation = trip ? 'holiday' : sessions.length === 0 ? 'first' : away ? 'comeback' : 'training';
    if (situation === 'training') extra = `${COLD_TEXT[coldest]} noch ${ratio[coldest] === 0 ? 'kalt' : 'nicht warm'}.`;
    text = `Heute: ${UNITS[unit].name}. ${amount(unit, week, profile)} in ${program.duration}.`;
  } else {
    situation = 'rest';
    text = nextText;
    button = 'Trotzdem trainieren';
  }

  const { hello, line } = greeting(situation, profile.name, today, extra);

  const go = (which: UnitId) => {
    unlockSound();
    if (!active) start(which);
    navigate('/training');
  };
  // On a free day the training can also take the place of the next one
  const free = !active && !paused && !isTrainingDay(today, ctx) && !trainedOn(sessions, today);

  return (
    <main className="side home">
      <header className="top">
        <p className="hello">{trip ? 'Ferien' : `Woche ${week}`}</p>
        <div className="header-actions">
          <button className="glass round" data-tour="settings" onClick={() => navigate('/settings')} aria-label="Einstellungen"><GearSix aria-hidden="true" /></button>
          <button className="glass round" data-tour="turn" onClick={() => setTurn(turn + 180)} aria-label={turn % 360 ? 'Von vorn zeigen' : 'Von hinten zeigen'}><ArrowsClockwise aria-hidden="true" /></button>
        </div>
      </header>
      <ul className="tags" aria-label="Sätze diese Woche">
        {labels.map((g, i) => (
          <li key={g} data-tour={i === 0 ? 'sets' : undefined} className={SPOTS[g].right ? 'right' : undefined} style={{ '--top': SPOTS[g].top } as CSSProperties}><b>{done[g]}/{planned[g]}</b>{MUSCLES[g]}</li>
        ))}
      </ul>
      <section className="glass panel above-tabs" ref={panel}>
        {guiding ? (
          <Greeting key={tour} title={tour === 'intro' ? introTitle(profile.name) : finaleTitle(profile.name)} text={stepOf(tour).text} spoken={buddyOn(profile)}>
            {tour === 'intro' ? (
              <>
                <button className="cta" onClick={() => goTour('turn')}>Zeig mal</button>
                <button className="plain" onClick={() => goTour(null)}>Ich schau mich selbst um</button>
              </>
            ) : (
              <>
                <p>{UNITS[unit].name}. {amount(unit, week, profile)} in {program.duration}.</p>
                <button className="cta" onClick={() => (free && next ? setAsking(true) : go(unit))}>{sessions.length ? 'Training starten' : 'Erstes Training starten'}</button>
                <button className="plain" onClick={() => goTour(null)}>Später</button>
              </>
            )}
          </Greeting>
        ) : (
          <>
          <h1 className="hi">{entrance ? <Spoken text={hello} /> : hello}</h1>
          <p className="mood">{entrance ? <Spoken text={line} from={hello.split(' ').length} /> : line}</p>
          <p>{text}</p>
          {!active && restartHint(ctx.trips, sessions, today) && <p>Nimm heute ruhig ein Gewicht leichter.</p>}
          <button className="cta" onClick={() => (free && next ? setAsking(true) : go(unit))}>{button}</button>
          {!active && program.extra && EXTRA_WEEKS.includes(week) && <button className="plain" onClick={() => go(program.extra!)}>Zusatzeinheit {UNITS[program.extra].name}</button>}
          </>
        )}
      </section>
      {asking && next && (
        <Sheet title="Heute ist eigentlich frei." onClose={() => setAsking(false)}>
          <button className="cta" onClick={() => { move(dayKey(next.date), dayKey(today)); go(unit); }}>Statt {WEEKDAYS[weekday(next.date)]}</button>
          <button className="soft wide" onClick={() => go(unit)}>Zusätzlich</button>
          <p>Exportierte Kalendertermine ändern sich nicht mit.</p>
        </Sheet>
      )}
      <Tabs />
    </main>
  );
}

function Greeting({ title, text, spoken, children }: { title: string; text: string; spoken: boolean; children: React.ReactNode }) {
  return (
    <>
      <h1 className="hi">{spoken ? <Spoken text={title} /> : title}</h1>
      <p>{spoken ? <Spoken text={text} from={title.split(' ').length} /> : text}</p>
      {children}
    </>
  );
}
