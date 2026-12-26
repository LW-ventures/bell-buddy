import '@fontsource-variable/saira/wdth.css';
import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/geist';
import '@phosphor-icons/web/regular';
import '@phosphor-icons/web/bold';
import { week, muscles, history, exercises, sets, about } from './data.js';
import { mountBell } from './bell.js';

const $ = (s, r = document) => r.querySelector(s);
const days = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
let v = new URLSearchParams(location.search).get('v') || 'a';
let screen = new URLSearchParams(location.search).get('s') || 'home';
let i = 3, reps, rest = 0, timer, done = false;

const nav = `<nav class="nav" aria-label="Bereiche"><span class="on"><i class="ph ph-house"></i>Start</span><span><i class="ph ph-calendar-blank"></i>Plan</span><span><i class="ph ph-chart-bar"></i>Fortschritt</span></nav>`;
const pct = (a, b) => Math.round((a / b) * 100);

const home = {
  a() {
    const blades = Array.from({ length: week.sets }, (_, k) =>
      `<path class="${k < week.setsDone ? 'lit' : ''}" style="--i:${k}" transform="rotate(${k * (360 / week.sets)})" d="M-4-86Q5-116-3-150L10-148Q17-115 6-86Z"/>`).join('');
    return `<div class="scroll">
      <h1>Woche 5</h1><p class="sub">Eine Einheit fehlt noch.</p>
      <div class="turbine"><svg viewBox="-160 -160 320 320" role="img" aria-label="${week.setsDone} von ${week.sets} Sätzen erledigt"><circle r="156" class="rim"/>${blades}<circle r="80" class="hub"/></svg>
        <div class="mid"><b>${week.setsDone}</b><span>von ${week.sets} Sätzen</span></div></div>
      <div class="read"><div><b>${week.unitsDone}/${week.units}</b><span>Einheiten</span></div><div><b>${week.minDone}</b><span>Minuten</span></div><div><b>${week.kg}</b><span>kg bewegt</span></div></div>
      <div class="today"><div><h2>Rücken, Brust und Arme</h2><p>Heute, 12 Sätze, 20 Minuten</p></div><button class="cta" data-go>Training starten</button></div>
      <h2 class="h">Muskeln diese Woche</h2>
      <ul class="gauges">${muscles.map(([n, a, b]) => `<li><span>${n}</span><span class="ticks" aria-hidden="true">${Array.from({ length: b }, (_, k) => `<i class="${k < a ? 'lit' : ''}"></i>`).join('')}</span><b>${a}/${b}</b></li>`).join('')}</ul>
    </div>${nav}`;
  },
  b() {
    return `<div class="scroll">
      <div class="slab hero"><p>Diese Woche</p><div class="giant">${week.unitsDone}<small>von ${week.units}</small></div><p>Einheiten geschafft, ${week.streak} Wochen in Folge</p></div>
      <button class="cta" data-go><span><b>Rücken, Brust und Arme</b>Heute, 20 Minuten</span><i class="ph-bold ph-arrow-right"></i></button>
      <div class="slab"><h2>Letzte 12 Wochen</h2><div class="holes" role="img" aria-label="Kalender der Trainingstage">${days.map((d, r) => `<span class="d">${d}</span>${history.map((w) => `<i class="${w[r] ? 'on' : ''}"></i>`).join('')}`).join('')}</div></div>
      <div class="pair"><div class="slab"><b>${week.kg}</b><span>kg bewegt</span></div><div class="slab"><b>${week.minDone}</b><span>von ${week.min} Minuten</span></div></div>
      <div class="slab"><h2>Sätze je Muskel</h2><div class="cols">${muscles.map(([n, a, b]) => `<div><div class="col" style="--h:${b * 11}px"><i style="height:${pct(a, b)}%"></i></div><b>${a}/${b}</b><span>${n}</span></div>`).join('')}</div></div>
    </div>${nav}`;
  },
  c() {
    const ring = (r, a, b, o) => { const c = 2 * Math.PI * r; return `<circle r="${r}" class="tr"/><circle r="${r}" class="ar" style="opacity:${o};stroke-dasharray:${c};--from:${c};stroke-dashoffset:${c * (1 - a / b)}"/>`; };
    return `<div class="streaks" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="scroll">
      <h1>Samstag</h1>
      <div class="light" role="img" aria-label="${week.setsDone} von ${week.sets} Sätzen">${Array.from({ length: week.sets }, (_, k) => `<i class="${k < week.setsDone ? 'lit' : ''}" style="--i:${k}"></i>`).join('')}</div>
      <p class="sub">${week.setsDone} von ${week.sets} Sätzen, noch eine Einheit bis zur vollen Woche</p>
      <div class="glass start"><h2>Rücken, Brust und Arme</h2><p>4 Übungen, 12 Sätze, 20 Minuten</p><button class="cta" data-go>Training starten</button></div>
      <div class="glass dial"><svg viewBox="-70 -70 140 140" aria-hidden="true"><g transform="rotate(-90)">${ring(60, week.unitsDone, week.units, 1)}${ring(46, week.setsDone, week.sets, 0.72)}${ring(32, week.minDone, week.min, 0.45)}</g></svg>
        <dl><div><dt>Einheiten</dt><dd>${week.unitsDone}<small>/${week.units}</small></dd></div><div><dt>Sätze</dt><dd>${week.setsDone}<small>/${week.sets}</small></dd></div><div><dt>Minuten</dt><dd>${week.minDone}<small>/${week.min}</small></dd></div></dl></div>
      <div class="glass wide"><div><b>${week.streak}</b><span>Wochen in Folge</span></div><div><b>${week.kg}</b><span>kg bewegt</span></div></div>
    </div>${nav}`;
  },
};

function train() {
  const s = sets[i], e = exercises[s.id], next = sets[i + 1];
  const top = `<div class="top"><button class="ic" data-home aria-label="Training schließen"><i class="ph ph-x"></i></button>
    <div class="prog" role="progressbar" aria-label="Fortschritt" aria-valuemin="0" aria-valuemax="${sets.length}" aria-valuenow="${done ? sets.length : i}">${sets.map((_, k) => `<i class="${done || k < i ? 'lit' : k === i ? 'now' : ''}"></i>`).join('')}</div>
    <button class="ic" data-info aria-label="Übung erklären"><i class="ph ph-info"></i></button></div>`;
  const streaks = v === 'c' ? '<div class="streaks" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' : '';
  if (done) return `${streaks}${top}<div class="fin"><h1>Woche 5 ist voll.</h1><p>36 von 36 Sätzen. Wie war das Training?</p><div class="feel"><button data-home>Leicht</button><button data-home>Passend</button><button data-home>Schwer</button></div></div>`;
  return `${streaks}${top}
    <div class="stage" id="stage"></div>
    <div class="panel">
      <h1>${e.name}</h1><p class="sub">Satz ${s.n} von 3, ${e.load}${e.side ? ', ' + e.side : ''}</p>
      ${rest ? `<div class="rest"><b id="sec">${rest}</b><span>Sekunden Pause</span></div><p class="nx">Danach: ${next ? exercises[next.id].name : 'geschafft'}</p><button class="cta" data-skip>Weiter</button>`
      : `<div class="reps"><button class="ic" data-r="-1" aria-label="Eine Wiederholung weniger"><i class="ph-bold ph-minus"></i></button><div><b id="reps">${reps}</b><span>Ziel ${e.lo} bis ${e.hi}</span></div><button class="ic" data-r="1" aria-label="Eine Wiederholung mehr"><i class="ph-bold ph-plus"></i></button></div><button class="cta" data-done>Fertig</button>`}
    </div>
    <div class="sheet" id="sheet" role="dialog" aria-label="Erklärung" hidden><button class="ic" data-close aria-label="Erklärung schließen"><i class="ph ph-x"></i></button><h2>${e.name}</h2><p class="sub">${e.muscle}</p><ol>${e.how.map((t) => `<li>${t}</li>`).join('')}</ol><p><b>Häufiger Fehler:</b> ${e.err}</p></div>`;
}

function drawTrain() {
  const el = $('#train');
  el.className = `phone v-${v} train`;
  el.innerHTML = train();
  if ($('#stage')) mountBell($('#stage'), v);
}
function draw() {
  document.body.dataset.v = v;
  document.body.dataset.s = screen;
  document.querySelectorAll('[data-v]').forEach((b) => b.tagName === 'BUTTON' && b.setAttribute('aria-pressed', b.dataset.v === v));
  document.querySelectorAll('.bar [data-s]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.s === screen));
  const [t, d, n] = about[v];
  $('#about').innerHTML = `<h1>${t}</h1><p>${d}</p><p>${n}</p><p class="note">Alle Zahlen sind Beispiele. Die Kettlebell steht für die spätere 3D-Figur, du kannst sie drehen. Im Training funktionieren Fertig, Plus, Minus und die Erklärung.</p>`;
  $('#home').className = `phone v-${v} home`;
  $('#home').innerHTML = home[v]();
  drawTrain();
}
function go(n) {
  clearInterval(timer); rest = 0;
  if (n >= sets.length) done = true;
  else { i = n; reps = exercises[sets[i].id].reps; }
  drawTrain();
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.v) { v = d.v; draw(); }
  else if (d.s) { screen = d.s; draw(); }
  else if ('go' in d) { screen = 'train'; draw(); }
  else if ('home' in d) { if (done) { done = false; go(3); } screen = 'home'; draw(); }
  else if ('info' in d) { const s = $('#sheet'); if (s) { s.hidden = false; $('[data-close]').focus(); } }
  else if ('close' in d) { $('#sheet').hidden = true; $('[data-info]').focus(); }
  else if (d.r) { reps = Math.max(0, reps + Number(d.r)); $('#reps').textContent = reps; }
  else if ('skip' in d) go(i + 1);
  else if ('done' in d) {
    if (i + 1 >= sets.length) return go(i + 1);
    rest = 40; drawTrain();
    timer = setInterval(() => { rest -= 1; if (rest <= 0) go(i + 1); else $('#sec').textContent = rest; }, 1000);
  }
});
reps = exercises[sets[i].id].reps;
draw();
