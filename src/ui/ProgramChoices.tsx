import { PROGRAMS } from '../program/program';
import type { ProgramId } from '../logic/types';

const all = Object.values(PROGRAMS);
const GROUPS = [
  { title: 'Kraft und Muskeln', programs: all.filter((p) => !p.gentle) },
  { title: 'Hüfte und Beweglichkeit', programs: all.filter((p) => p.gentle) },
];

/** All programmes, sorted by what they are for. */
export default function ProgramChoices({ value, onChoose }: { value: ProgramId; onChoose: (id: ProgramId) => void }) {
  return GROUPS.map(({ title, programs }) => (
    <div key={title} className="program-group" role="group" aria-label={title}>
      <h2>{title}</h2>
      <div className="chips choices">
        {programs.map((p) => (
          <button key={p.id} aria-pressed={p.id === value} onClick={() => onChoose(p.id)}>
            {p.name}<small>{p.about}</small><small>{p.days}, {p.duration}</small>
          </button>
        ))}
      </div>
    </div>
  ));
}
