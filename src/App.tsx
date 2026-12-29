import { lazy, Suspense, useEffect } from 'react';
import { listenForRipples } from './ui/ripple';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import Body from './screens/Body';
import Plan from './screens/Plan';
import Progress from './screens/Progress';
import Exercise from './screens/Exercise';
import Setup from './screens/Setup';
import Settings from './screens/Settings';
import Training from './screens/Training';
import Tour from './ui/Tour';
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
      <Route path="/plan" element={<Plan />} />
      <Route path="/exercise/:id" element={<Exercise />} />
      <Route path="/progress" element={<Progress />} />
      <Route path="/settings" element={<Settings />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  useEffect(listenForRipples, []);
  return (
    <HashRouter>
      <div className="app">
        <Suspense fallback={null}><FigureStage /></Suspense>
        <Screens />
        <Tour />
      </div>
    </HashRouter>
  );
}
