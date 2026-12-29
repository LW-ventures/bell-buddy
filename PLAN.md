# Bauplan

Status: **Phase 1 bis 5 gebaut.** Die Phasen 1 bis 3 wurden im Browser ausprobiert, noch nicht in einem echten Training auf dem Handy. Phase 6 braucht eine ausdrückliche Freigabe. Vorher kommen die Phasen 7 bis 11 aus `PLAN-2.md`.

Keine persönlichen Angaben in dieses Repo: Der Code soll später öffentlich liegen. Was die App können soll, steht in `PRODUCT.md`, wie sie aussieht in `DESIGN.md`.

## 1. Programm „Aufbau"

Ziel: Muskelaufbau mit Schwerpunkt Schultern, oberer Rücken, obere Brust und Arme. 3 Einheiten pro Woche, 12 Sätze je Einheit, dazu gut 2 Minuten Aufwärmen. Dauer rund 20 bis 23 Minuten, weil mehrere Übungen je Seite laufen.

| Einheit | Paar 1, je 3 Sätze | Paar 2, je 3 Sätze |
| --- | --- | --- |
| A Schultern und Zug | `pullup` 5-10, `pushup` 10-20 | `press` 8-15 je Seite, `lateral` 12-20 je Seite |
| B Beine und Rumpf | `splitsquat` 8-15 je Seite, `pullthrough` 8-12 | `deadlift` 8-15 je Seite, `swing` 15-20 |
| C Rücken, Brust und Arme | `row` 10-20 je Seite, `pushup` 10-20 | `curl` 8-15 je Seite, `triceps` 10-15 |
| D Oberkörper (freiwillig, Woche 5 bis 8) | `pullup` 5-10, `press` 8-15 je Seite | `lateral` 12-20 je Seite, `curl` 8-15 je Seite |

- Reihenfolge im Paar: 1a, 1b, 1a, 1b, 1a, 1b, dann Paar 2. Pause 30 s nach a, 45 s nach b. Beide Werte einstellbar.
- Sätze enden 1 bis 3 Wiederholungen, bevor nichts mehr geht. Das steht in der Erklärung.
- Woche 9: 2 statt 3 Sätze. Danach beginnt das Programm wieder bei Woche 1, Gewichte bleiben.
- Aufwärmen, je 45 s: `squat`, `hinge`, `floorpushup`. Überspringbar, zählt nicht als Satz.

Die Hauptmuskelgruppe zählt die Sätze, jede Übung genau eine: `pullup`, `row` Rücken. `pushup` Brust. `press`, `lateral` Schultern. `curl`, `triceps` Arme. `splitsquat`, `deadlift`, `swing` Beine. `pullthrough` Rumpf. Woche aus A, B, C: Schultern 6, Rücken 6, Brust 6, Arme 6, Beine 9, Rumpf 3, zusammen 36.

### Startwerte

| Übung | Neu dabei | Mit Erfahrung | Schwerere Variante, wenn das Gewicht ausgeht |
| --- | --- | --- | --- |
| `press` | 6 kg | 10 kg | 3 s ablassen, danach 1 s Pause unten |
| `lateral` | 4 kg | 6 kg | 2 s oben halten |
| `row`, `deadlift`, `swing` | 10 kg | 10 kg | 3 s ablassen (Swing: einarmig) |
| `splitsquat` | ohne Gewicht | 6 kg | 3 s ablassen, danach 1 s Pause unten |
| `curl`, `triceps` | 6 kg | 10 kg | 3 s ablassen |
| `pullthrough` | 4 kg | 6 kg | Füße enger |
| `pushup` | Füße erhöht ab 15 am Stück, sonst am Boden | | 3 s ablassen, danach 1 s Pause unten |
| `pullup` | ab 5 am Stück normal, sonst nur langsam ablassen (3-6) | | 3 s ablassen |

Ist ein Startgewicht nicht vorhanden, gilt das nächstleichtere, sonst das leichteste vorhandene.

### Steigerung (reine Funktion, vollständig getestet)

Nach jeder Einheit je Übung:

1. Alle Sätze am oberen Ende des Bereichs und Antwort nicht „Schwer": nächstes vorhandenes Gewicht, Ziel ist wieder das untere Ende.
2. Antwort „Leicht" und alle Sätze höchstens 2 unter dem oberen Ende: ebenso.
3. Kein schwereres Gewicht vorhanden: nächste Variante. Ist auch die ausgereizt, bleibt alles, und die App nennt das fehlende Gewicht.
4. In zwei Einheiten hintereinander mindestens ein Satz unter dem unteren Ende: eine Stufe zurück.
5. Sonst gleiches Gewicht. Vorgeschlagen wird die letzte Zahl desselben Satzes plus 1, höchstens das obere Ende.

Kettlebells haben Vorrang. Kurzhanteln werden erst angeboten, wenn keine schwerere Kettlebell da ist, und nur für `press`, `row`, `curl`, `deadlift` und `splitsquat`. Jeder Vorschlag ist vor dem Satz änderbar. Bei „je Seite" gilt die schwächere Seite, eingetragen wird eine Zahl.

## 2. Termine

- Eingaben: Trainingstage und Tage mit anderem Sport.
- Es gibt keine festen Termine, sondern eine Reihe. Die nächste offene Einheit ist immer dran, auch nach Pausen. Nichts verfällt, nichts ist „verpasst".
- Der Plan zeigt die nächsten Einheiten auf die kommenden Trainingstage verteilt.
- Wäre B am Tag vor anderem Sport dran und eine andere Einheit der laufenden Runde noch offen, tauschen die beiden.
- Trainieren geht auch an anderen Tagen. Der Rest rückt nach.
- Eine Woche läuft von Montag bis Sonntag. Sie zählt für die Serie ab 2 Einheiten. Die laufende Woche bricht die Serie nie, sie zählt nur dazu, sobald sie voll genug ist.
- Kalender-Export als `.ics`: wiederkehrender Termin je Trainingstag mit Uhrzeit und Erinnerung.

## 3. Daten

`localStorage` über zustand `persist`, ein Schlüssel, mit `version` und `migrate`. Beim Start `navigator.storage.persist()` anfragen.

Die Typen stehen in `src/logic/types.ts`, der Speicher in `src/store/useStore.ts`.

- Die laufende Einheit (`ActiveSession`) wird nach jedem Schritt gespeichert. App geschlossen oder abgestürzt: weiter an derselben Stelle.
- Bewegtes Gewicht = Gewicht mal Wiederholungen, bei „je Seite" mal 2. Körpergewicht zählt nicht mit.
- Backup als JSON-Datei, Export und Import. Der Import prüft das Format, zeigt vorher, was ersetzt wird, und fragt nach.
- Körpergewicht (freiwillig) als Liste aus Datum und Wert.

### Beim Bauen festgelegt

- Die Programmwoche ist eine Runde aus A, B und C, keine Kalenderwoche. Sie rückt erst weiter, wenn die Runde voll ist. Die Zahlen am Körper zählen dagegen die Kalenderwoche.
- Wer früher aufhört, kann speichern. Die Einheit zählt für Runde und Serie ab der Hälfte der Sätze. Gewichte steigen nur bei Übungen mit allen Sätzen.
- Eine verkürzte Woche 9 hebt keine Gewichte an.
- Ohne Klimmzugstange ersetzt `row` den `pullup`.
- D wird in Woche 5 bis 8 als Zusatz auf der Startseite angeboten und gehört nicht zur Runde.
- Liegt zwischen zwei Sätzen eine lange Unterbrechung, zählt sie höchstens 5 Minuten zur Dauer.
- Nach der Einrichtung zeigt die App einmal den Plan mit Einheiten, Übungen und Startgewichten.
- Der letzte Satz lässt sich zurücknehmen, eine Übung für heute auslassen. Eine ausgelassene Übung steigert nicht.
- Eine gelöschte Einheit ändert die vorgeschlagenen Gewichte nicht.
- Die Kalenderdatei nutzt die Ortszeit ohne Zeitzone und erinnert 15 Minuten vorher.
- Eine eingespielte Sicherung ersetzt alles, auch ein laufendes Training. Die erste Frage der Einrichtung bietet das Einspielen an, damit es auf einem leeren Gerät geht.
- Offline: Seiten kommen zuerst aus dem Netz (4 s Grenze), sonst aus dem Paket. Ein neuer Service Worker übernimmt ohne erzwungenes Neuladen.
- Das App-Symbol erzeugt `tools/build-icons.py`.

## 4. Technik

- React, TypeScript (`strict`), Vite 8, three, zustand, `react-router-dom` mit Hash-Routen, `vite-plugin-pwa`, Vitest, `@phosphor-icons/react`. Reines CSS, ausgehend von `design/thermal/style.css`. Weitere Pakete nur mit Begründung.
- `base: './'`, damit GitHub Pages im Unterordner funktioniert.
- Offline-Paket: `figure.bin` und Schriften (nur lateinische Teilmengen) gehören hinein. `globPatterns` um `bin` und `woff2` ergänzen, `maximumFileSizeToCacheInBytes` auf 3 MB.
- Navigation `NetworkFirst` mit 4 s Grenze, damit Updates ankommen.
- Three.js und Figur nachladen, die Oberfläche steht vorher.
- Pausentimer rechnet mit `restUntil` gegen die Uhr, nicht mit gezählten Takten. Ton über Web Audio, freigeschaltet durch das Tippen auf „Training starten".
- `navigator.wakeLock` während des Trainings, nach Rückkehr in die App erneut anfordern.

```text
src/
  figure/      aus design/thermal/figure übernommen, plus eine React-Hülle (FigureStage)
  program/     Übungen, Texte, Programm als Daten
  logic/       progression, schedule, stats, ics, backup (reine Funktionen mit Tests)
  store/       zustand
  screens/     Body, Plan, Training, Done, Progress, Setup, Settings
  ui/          Panel, Button, Sheet, Tabs, charts/
  styles/      tokens.css, base.css
```

Die App liegt im Projektordner neben `design/`. `design/` und `tools/` bleiben als Vorlage erhalten.

## 5. Bauphasen

Nach jeder Phase: Tests grün, `npm run build` ohne Fehler, Bildschirme bei 390 und 1440 px angesehen und mit der Vorlage verglichen, Konsole leer, ein Commit.

1. **Gerüst und Körper.** Vite-App, Tokens, Navigation, `FigureStage` mit einem Renderer, Startbildschirm mit Beispieldaten.
   Fertig, wenn der Start neben `design/thermal/` nicht zu unterscheiden ist und 20 Wechsel zwischen den Bereichen keinen neuen WebGL-Kontext erzeugen.
2. **Logik.** Programm, Steigerung, Termine, Statistik, Speicher.
   Fertig, wenn jede Regel aus Abschnitt 1 und 2 mindestens einen Test hat, auch Tausch von B, zwei schwache Einheiten hintereinander, fehlendes Gewicht, Wochenwechsel an Silvester und Zeitumstellung.
3. **Einrichtung und Training.** Setup, Aufwärmen, Sätze, Pause, Erklärung, Abschluss, Fortsetzen nach Neuladen.
   Fertig, wenn eine ganze Einheit nur mit Daumen durchläuft, Neuladen mitten in der Pause nichts verliert und jede Übung die richtige Figur zeigt. **Hier anhalten:** Der Auftraggeber trainiert einmal echt damit.
4. **Plan und Fortschritt.** Plan, alle Diagramme aus `DESIGN.md`, Bestwerte, Tabellenansicht, leere Zustände.
   Fertig, wenn die Ansicht mit 0, 1, 15 und 150 Einheiten stimmt.
5. **Einstellungen und PWA.** Backup, Kalender-Export, Offline, App-Symbol, Manifest, Hinweis zum Installieren für iPhone und Android.
   Fertig, wenn die gebaute App ohne Netz startet und ein Backup auf einem leeren Gerät denselben Stand ergibt.
6. **Gerätetest und Veröffentlichung.** Nur nach ausdrücklicher Freigabe: GitHub-Repo, Pages. Service Worker und Wake Lock brauchen HTTPS, über das Heimnetz sind sie nicht prüfbar. Vorher klären, ob Impressum und Datenschutzseite nötig sind.

## 6. Noch ungeprüft

- Bedienung mit dem Finger auf einem echten Handy. Bisher nur im Browser am Rechner, mit nachgestellten Bildschirmgrößen.
- Bildschirm-wach-halten und Ton auf dem Handy.
- Die einarmige Swing-Variante zeigt in der Animation noch beide Hände.
- Bildrate und Akku auf echten Handys. Auf dem Entwicklungsrechner ohne Grafikkarte läuft ein Bildschirm mit rund 25 Bildern pro Sekunde, ein Handy mit Grafikchip sollte deutlich darüber liegen.
- Ton bei stummgeschaltetem iPhone. Bleibt er aus, zeigt die Pause zusätzlich ein Aufleuchten des ganzen Bildes.
- `.ics`-Übergabe aus der installierten App auf dem iPhone.
- Sicherung speichern und einspielen auf dem Handy (Teilen-Menü und Dateiauswahl).
- Installieren auf iPhone und Android. Geprüft ist nur, dass die gebaute App am Rechner ohne Server startet.
- Übungsposen sind nach Lehrbuch gebaut, aber von keinem Trainer geprüft.
