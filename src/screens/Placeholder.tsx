import { COLD, useScene } from '../figure/scene';
import Tabs from '../ui/Tabs';

/** Plan and progress arrive after the first real training sessions. */
export default function Placeholder({ title, text }: { title: string; text: string }) {
  useScene({ kind: 'still', heat: { ...COLD, legs: 0.5, shoulders: 0.5 } });
  return (
    <main>
      <h1 className="title">{title}</h1>
      <section className="glass card"><p>{text}</p></section>
      <Tabs />
    </main>
  );
}
