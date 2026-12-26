import { lazy, Suspense } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Body from './screens/Body';
import Placeholder from './screens/Placeholder';
import Setup from './screens/Setup';
import Training from './screens/Training';
import { useStore } from './store/useStore';

// Three.js and the figure load after the interface is on screen
const FigureStage = lazy(() => import('./figure/FigureStage'));

function Screens() {
  const ready = useStore((s) => s.profile !== null);
  if (!ready) return <Setup />;
  return (
    <Routes>
      <Route path="/" element={<Body />} />
      <Route path="/training" element={<Training />} />
      <Route path="/setup" element={<Setup />} />
      <Route path="/plan" element={<Placeholder title="Plan" text="Die Planansicht kommt nach deinem Probetraining. Bis dahin zeigt dir die Startseite, was als Nächstes dran ist." />} />
      <Route path="/progress" element={<Placeholder title="Fortschritt" text="Kalender, Kurven und Bestwerte kommen nach deinem Probetraining. Deine Sätze werden schon jetzt gespeichert." />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <HashRouter>
      <div className="app">
        <Suspense fallback={null}><FigureStage /></Suspense>
        <Screens />
      </div>
    </HashRouter>
  );
}
