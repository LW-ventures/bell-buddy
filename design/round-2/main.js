import '@fontsource-variable/league-gothic/wdth.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/unbounded';
import '@fontsource-variable/funnel-display';
import { fitLines, halftone } from './fight.js';
import { startPile } from './pile.js';
import { startHeat } from './heat.js';

const fonts = ["400 40px 'League Gothic Variable'", "900 40px 'Archivo Variable'", "800 40px 'Unbounded Variable'"];
await Promise.all(fonts.map((f) => document.fonts.load(f, 'ÜRg10')));
fitLines(document.querySelector('.fight'));
halftone(document.querySelector('#clash'));
startHeat(document.querySelector('#heat'));
startPile(document.querySelector('#pile'));
