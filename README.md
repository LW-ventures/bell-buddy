# Bell Buddy

Private Trainings-App (PWA) für Kettlebell-Pläne: Einheiten auf Wochentage verteilen, geführt trainieren, Fortschritt sehen.

- **Status:** Phase 1 bis 5 aus `PLAN.md` und Phase 7 bis 11 samt Nachtrag aus `PLAN-2.md` gebaut: Einrichtung, Training, Plan, Fortschritt, Einstellungen mit Sicherung und Kalender, offline fähig. Dazu zwei Figuren, fünf Programme, einzelne Tage verschieben und ein Ferienmodus ohne Geräte. Noch nicht auf einem echten Handy geprüft.
- **Offen:** Phase 6 aus `PLAN.md` (veröffentlichen), nur mit ausdrücklicher Freigabe.
- **Unterlagen:** `PRODUCT.md` (was und für wen), `DESIGN.md` (Aussehen), `PLAN.md` und `PLAN-2.md` (Programme, Regeln, Bauphasen), `PLAN-3.md` (Einführung mit Bell Buddy).
- **Maskottchen:** Bell Buddy ist der Entwurf „Glut“ aus `design/buddy/` (`npm run design`, dann `http://localhost:5190/buddy/index.html`). Sprüche und Häufigkeit: `src/logic/buddy.ts`, Aussehen: `src/figure/buddy.ts`, Auftritte: `src/figure/buddy-act.ts`.
- **Einführung und Tipps:** Schritte und Texte in `src/logic/tour.ts`, Rundgang in `src/ui/Tour.tsx`, in den Einstellungen wiederholbar.
- **Stack:** React, TypeScript, Vite, Three.js, zustand. Daten nur lokal auf dem Gerät.
- **Start:** `npm install`, dann `npm run dev` und <http://localhost:5191> öffnen.
- **Prüfen:** `npm test`, `npm run build`
- **Gebaute App ansehen:** `npm run build`, `npm run preview` und <http://localhost:5192> öffnen. Nur so läuft der Offline-Betrieb.
- **App-Symbol neu erzeugen:** `python tools/build-icons.py` (braucht Pillow)
- **Vorlage ansehen:** `npm run design` und <http://localhost:5190/thermal/> öffnen.
- **Figuren neu erzeugen:** `node design/figures-v2/sculpt.mjs male`, dasselbe mit `female`
- **Deployment:** noch nichts veröffentlicht, geplant ist GitHub Pages. Installieren auf dem Handy geht erst dann, weil es HTTPS braucht.
