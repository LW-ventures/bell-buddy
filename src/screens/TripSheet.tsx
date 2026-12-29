import { useState } from 'react';
import Sheet from '../ui/Sheet';
import { useStore } from '../store/useStore';
import { dayKey, WEEKDAYS, WEEKDAYS_SHORT } from '../logic/dates';
import { tripError } from '../logic/trips';
import type { Trip, TripMode, Weekday } from '../logic/types';

const MODES: [TripMode, string, string][] = [
  ['same', 'Gleicher Umfang ohne Geräte', 'An deinen Tagen, rund 20 Minuten'],
  ['short', 'Kürzer', 'Rund 15 Minuten, Tage frei wählbar'],
  ['off', 'Ganz aussetzen', 'Keine Termine'],
];

/** Enter a holiday or change one. */
export default function TripSheet({ trip, onClose }: { trip: Trip | null; onClose: () => void }) {
  const trips = useStore((s) => s.trips), save = useStore((s) => s.saveTrip), end = useStore((s) => s.endTrip);
  const today = new Date();
  const [draft, setDraft] = useState<Trip>(trip ?? { from: dayKey(today), to: '', mode: 'same', days: [] });
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<Trip>) => setDraft({ ...draft, ...patch });
  const toggle = (d: Weekday) => set({ days: draft.days.includes(d) ? draft.days.filter((x) => x !== d) : [...draft.days, d].sort((a, b) => a - b) });
  const error = tripError(trips, draft, today, trip?.from);
  const running = trip !== null && trip.from <= dayKey(today);

  return (
    <Sheet title={trip ? 'Ferien ändern' : 'Ferien eintragen'} onClose={onClose}>
      <label className="input">Von<input type="date" value={draft.from} disabled={running} onChange={(e) => set({ from: e.target.value })} /></label>
      <label className="input">Bis<input type="date" value={draft.to} min={draft.from} onChange={(e) => set({ to: e.target.value })} /></label>
      <h3>Was soll in der Zeit passieren?</h3>
      <div className="chips choices" role="group" aria-label="Ferienplan">
        {MODES.map(([mode, name, text]) => <button key={mode} aria-pressed={draft.mode === mode} onClick={() => set({ mode })}>{name}<small>{text}</small></button>)}
      </div>
      {draft.mode === 'short' && (
        <div className="chips" role="group" aria-label="Trainingstage in den Ferien">
          {WEEKDAYS_SHORT.map((text, i) => <button key={text} aria-label={WEEKDAYS[i]} aria-pressed={draft.days.includes(i as Weekday)} onClick={() => toggle(i as Weekday)}>{text}</button>)}
        </div>
      )}
      {draft.mode !== 'off' && <p>Der Rücken lässt sich ohne Geräte nur leicht trainieren.</p>}
      {tried && error && <p role="alert">{error}</p>}
      <button className="cta" onClick={() => { if (error) return setTried(true); save(draft, trip?.from); onClose(); }}>{trip ? 'Speichern' : 'Eintragen'}</button>
      {trip && <button className="plain" onClick={() => { end(trip.from); onClose(); }}>{running ? 'Ferien beenden' : 'Ferien löschen'}</button>}
    </Sheet>
  );
}
