import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/funnel-display';
import './styles/app.css';
import App from './App';
import { APP_NAME } from './config';
import { watchCutShort, watchTurn } from './ui/viewport';

document.title = APP_NAME;
watchCutShort();
watchTurn();
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
// Ask the browser not to throw the training history away when space gets tight
void navigator.storage?.persist?.();
