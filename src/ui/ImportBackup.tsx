import { useRef, useState, type ChangeEvent } from 'react';
import { readBackup, type Backup } from '../logic/backup';
import { useStore } from '../store/useStore';
import { dayLabel } from './format';
import Sheet from './Sheet';

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Picks a backup file, shows what is in it and replaces the data only after a yes. */
export default function ImportBackup({ className, label }: { className: string; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [found, setFound] = useState<{ backup: Backup } | { error: string } | null>(null);
  const restore = useStore((s) => s.restore);
  const here = useStore((s) => s.sessions.length), running = useStore((s) => s.active !== null), empty = useStore((s) => s.profile === null);

  const pick = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) setFound(file.size > 5e6 ? { error: 'Die Datei ist zu groß für eine Sicherung.' } : readBackup(await file.text()));
  };
  const close = () => setFound(null);

  return (
    <>
      <button className={className} onClick={() => input.current?.click()}>{label}</button>
      <input ref={input} type="file" accept=".json,application/json" onChange={pick} hidden />
      {found && ('error' in found ? (
        <Sheet title="Das hat nicht geklappt" onClose={close}>
          <p>{found.error}</p>
          <button className="soft" onClick={close}>Verstanden</button>
        </Sheet>
      ) : (
        <Sheet title="Sicherung einspielen?" onClose={close}>
          <p>Stand vom {dayLabel(found.backup.exportedAt)} mit {count(found.backup.sessions.length, 'Einheit', 'Einheiten')} und {count(found.backup.bodyweight.length, 'Gewichtseintrag', 'Gewichtseinträgen')}.</p>
          {!empty && <p>Das ersetzt alles auf diesem Gerät, auch {count(here, 'gespeicherte Einheit', 'gespeicherte Einheiten')}{running && ' und das laufende Training'}.</p>}
          <button className="cta" onClick={() => { restore(found.backup); close(); }}>{empty ? 'Einspielen' : 'Ersetzen'}</button>
          <button className="plain" onClick={close}>Abbrechen</button>
        </Sheet>
      ))}
    </>
  );
}
