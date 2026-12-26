import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import Body from './screens/Body';
import Placeholder from './screens/Placeholder';

// Three.js and the figure load after the interface is on screen
const FigureStage = lazy(() => import('./figure/FigureStage'));

export default function App() {
  return (
    <HashRouter>
      <div className="app">
        <Suspense fallback={null}><FigureStage /></Suspense>
        <Routes>
          <Route path="/" element={<Body />} />
          <Route path="/plan" element={<Placeholder title="Plan" text="Die Planansicht kommt nach deinem Probetraining. Bis dahin zeigt dir die Startseite, was als Nächstes dran ist." />} />
          <Route path="/progress" element={<Placeholder title="Fortschritt" text="Kalender, Kurven und Bestwerte kommen nach deinem Probetraining. Deine Sätze werden schon jetzt gespeichert." />} />
        </Routes>
      </div>
    </HashRouter>
  );
}
