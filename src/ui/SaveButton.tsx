import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check } from '@phosphor-icons/react';

/** Shows a check for a moment once the file was really handed over. */
export default function SaveButton({ save, className, disabled, children }: { save: () => Promise<boolean>; className: string; disabled?: boolean; children: ReactNode }) {
  const [done, setDone] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const click = async () => {
    if (!(await save())) return;
    clearTimeout(timer.current);
    setDone(true);
    timer.current = window.setTimeout(() => setDone(false), 1600);
  };
  return (
    <button className={className} disabled={disabled} onClick={click}>
      {done ? <><Check weight="bold" aria-hidden="true" /> Gespeichert</> : children}
    </button>
  );
}
