import { useState } from 'react';
import { APP_NAME } from '../config';
import { buildIcs } from '../logic/ics';
import { WEEKDAYS } from '../logic/dates';
import { useStore } from '../store/useStore';
import { PROGRAMS } from '../program/program';
import { saveFile } from './files';
import Sheet from './Sheet';
import SaveButton from './SaveButton';

export default function CalendarSheet({ onClose }: { onClose: () => void }) {
  const days = useStore((s) => s.profile!.trainingDays);
  const program = useStore((s) => s.profile!.program);
  const [time, setTime] = useState('18:00');
  const [made, setMade] = useState(false);
  const create = async () => {
    const saved = await saveFile('training.ics', 'text/calendar', buildIcs(days, time, new Date(), APP_NAME, PROGRAMS[program].minutes));
    if (saved) setMade(true);
    return saved;
  };
  return (
    <Sheet title="Termine in den Kalender" onClose={onClose}>
      <p>Jede Woche {days.map((d) => WEEKDAYS[d]).join(', ')}, mit Erinnerung 15 Minuten vorher.</p>
      <label className="input">Uhrzeit<input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
      <SaveButton className="cta" save={create} disabled={!time}>Kalenderdatei erstellen</SaveButton>
      {made && <p role="status">Öffne die Datei, dann fragt dein Gerät, ob es die Termine übernehmen soll.</p>}
    </Sheet>
  );
}
