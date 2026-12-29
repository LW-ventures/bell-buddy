import { useState } from 'react';
import ProgramChoices from '../ui/ProgramChoices';
import Sheet from '../ui/Sheet';
import { useStore } from '../store/useStore';
import { PROGRAMS } from '../program/program';
import { WEEKDAYS, WEEKDAYS_SHORT } from '../logic/dates';
import type { ProgramId, Weekday } from '../logic/types';

/** Choose the programme, then the days that go with it. */
export default function ProgramSheet({ onClose }: { onClose: () => void }) {
  const profile = useStore((s) => s.profile)!, save = useStore((s) => s.saveProfile);
  const [chosen, setChosen] = useState<ProgramId | null>(null);
  const [days, setDays] = useState(profile.trainingDays);
  const toggle = (d: Weekday) => setDays(days.includes(d) ? days.filter((x) => x !== d) : [...days, d].sort((a, b) => a - b));

  if (!chosen) return (
    <Sheet title="Wie willst du trainieren?" onClose={onClose}>
      <ProgramChoices value={profile.program} onChoose={(id) => (id === profile.program ? onClose() : setChosen(id))} />
      <p>Dein Verlauf bleibt erhalten. In den Hüftplänen nutzt die App höchstens 10 kg.</p>
    </Sheet>
  );

  return (
    <Sheet title="An welchen Tagen willst du trainieren?" onClose={onClose}>
      <p>{PROGRAMS[chosen].advice}</p>
      <div className="chips" role="group" aria-label="Trainingstage">
        {WEEKDAYS_SHORT.map((text, i) => <button key={text} aria-label={WEEKDAYS[i]} aria-pressed={days.includes(i as Weekday)} onClick={() => toggle(i as Weekday)}>{text}</button>)}
      </div>
      <button className="cta" disabled={days.length < 2} onClick={() => { save({ ...profile, program: chosen, trainingDays: days }); onClose(); }}>Plan wechseln</button>
    </Sheet>
  );
}
