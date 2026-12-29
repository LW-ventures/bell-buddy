# Bauplan, zweiter Teil

Status: **geplant, noch nicht gebaut.** Setzt `PLAN.md` fort (Phasen 1 bis 5 stehen). Veröffentlichen bleibt der letzte Schritt und braucht eine ausdrückliche Freigabe, siehe Phase 6 in `PLAN.md`.

Reihenfolge einhalten: Phase 7 legt alle neuen Datenfelder an, danach gibt es keine weitere Datenumstellung.

| Phase | Inhalt |
| --- | --- |
| 7 | Neue Figuren, Mann und Frau, Name, Datenumstellung |
| 8 | Wärmelinie, Zahlenrad, Knöpfe, Übergänge |
| 9 | Zweiter Trainingsplan „Kurz und oft" |
| 10 | Einzelnes Training verschieben |
| 11 | Ferienmodus |

## Fertige Vorlagen

`npm run design` starten (Port 5190). Diese Dateien sind geprüft und werden **übernommen, nicht neu erfunden**:

| Datei | Was sie zeigt |
| --- | --- |
| `design/figures-v2/sculpt.mjs` | Modelliert beide Figuren, mit ruhigem Kopf wie bei einer Schaufensterpuppe. Er trägt kurze Shorts, sie eine lange enge Sporthose und ein Sporttop. `node design/figures-v2/sculpt.mjs male`, dasselbe mit `female`, je rund 10 s, gleichzeitig startbar. Die `.bin`-Dateien sind nicht im Git, also zuerst erzeugen |
| `design/figures-v2/index.html` | <http://localhost:5190/figures-v2/index.html>, `?view=face`, `body`, `moves`, `new`, `&t=0` für eine andere Stelle der Bewegung |
| `design/figures-v2/new-moves.js` | Neun neue Bewegungen mit Kameraeinstellung |
| `design/motion/index.html` | <http://localhost:5190/motion/index.html>, Wärmelinie, Hauptknopf, Zahlenrad, Halten, Bereichsmarke. Das Zahlenrad steckt in `design/motion/dial.js`. `?n=7` für einen Zwischenstand |

## Phase 7: Figuren, Name, Daten

**Figuren**

- `design/figures-v2/sculpt.mjs` ersetzt `tools/build-figure.mjs`. Es schreibt nach `src/figure/male.bin` und `src/figure/female.bin`. `src/figure/figure.bin` entfällt. `design/thermal/` bleibt unverändert als Vorlage liegen.
- `loadFigureData(url)` in `src/figure/figure.js` merkt sich bisher genau eine Datei. Auf eine `Map` je URL umstellen, sonst erscheint immer die zuerst geladene Figur.
- `FigureStage`: gewünschte Figur aus dem Profil über `stage` hereinreichen. Die Figur gehört auch in `signature`, sonst bleibt ein stehendes Bild bei der alten. Beim Wechsel die alte zeigen, bis die neue geladen ist, dann tauschen und Geometrie, Skelett und Material der alten freigeben. Weiterhin **ein** Renderer.
- `new-moves.js` in `src/figure/exercises.js` einfügen, `meta` zusammenführen, `MoveId` und `exercises.d.ts` ergänzen.
- Geladen wird nur die gewählte Figur (rund 1,9 MB). Das Offline-Paket enthält beide, damit ein Wechsel ohne Netz geht, und wächst dadurch von rund 2,4 auf 4,7 MB.

**Einrichtung**, zwei neue Fragen am Anfang:

1. „Wie heißt du?" Freiwillig, höchstens 20 Zeichen, Leerzeichen am Rand weg. Ohne Eingabe heißt der Knopf „Überspringen". Darunter: „Der Name bleibt auf diesem Gerät." „Ich habe eine Sicherung" bleibt auf dieser ersten Frage.
2. „Welche Figur soll dir die Übungen zeigen?" Mann oder Frau. Die Figur dahinter wechselt sofort. Bewusst nicht „Geschlecht": Es entscheidet nur über die Figur, Gewichte und Plan hängen an Erfahrung und Wiederholungen.

Das Namensfeld sitzt im unteren Bedienfeld. Auf dem iPhone verkleinert die Tastatur `100dvh` nicht, das Feld läge darunter. Mit `visualViewport` den verdeckten Rand messen und das Bedienfeld um diesen Wert anheben.

Name, Figur und Plan lassen sich über „Einrichtung ändern" in den Einstellungen ändern, den kleinen Text dort anpassen.

Der Name erscheint an drei Stellen, sonst nirgends: Kopfzeile am Start („Alex, Woche 3"), nach der Einrichtung („Dein Plan steht, Alex."), im Abschluss („Geschafft, Alex."). Ohne Namen die bisherigen Texte. Lange Namen kürzt die Kopfzeile mit Auslassungspunkten.

**Daten, Version 2** (Speicher und Sicherung):

```ts
type ProgramId = 'aufbau' | 'kurz';
interface Profile { /* bisher, dazu */ name: string; figure: 'male' | 'female'; program: ProgramId }
interface Trip { from: string; to: string; mode: 'same' | 'short' | 'off'; days: Weekday[] }  // YYYY-MM-DD, to zählt mit
// im Speicher und in der Sicherung zusätzlich:
moves: Record<string, string | null>;  // ursprünglicher Tag -> neuer Tag, null = fällt aus
trips: Trip[];
```

- Eine reine Funktion `upgrade(data, version)` in `src/logic/upgrade.ts`, benutzt von `migrate` im Speicher **und** von `readBackup`. Vorgaben: `name: ''`, `figure: 'male'`, `program: 'aufbau'`, `moves: {}`, `trips: []`.
- `saveProfile` legt Übungsstände nur beim Speichern der Einrichtung an. Neue Übungen kommen aber erst in den Phasen 9 und 11, wenn der Speicher schon Version 2 hat und `migrate` nicht mehr läuft. Deshalb eine zweite reine Funktion `fillStates(states, profile)`, die jeder Übung ohne Stand `startState` gibt. Sie läuft bei **jedem** Laden (`merge` von `persist`) und in `restore`. Ohne sie stürzt ein bestehendes Profil bei den neuen Übungen ab.
- `readBackup` nimmt Version 1 und 2 an, prüft die neuen Felder und meldet nur bei höheren Nummern „neuere Version". Auch `restore` und `reset` um `moves` und `trips` ergänzen.
- In `index.html` fehlt `<meta name="apple-mobile-web-app-title" content="Kettlebell">`. Ohne sie kürzt das iPhone den Namen unter dem Symbol. Das Symbol selbst ist fertig.

Fertig, wenn: eine Sicherung der Version 1 und ein gespeicherter Stand der Version 1 fehlerfrei laden (Tests), beide Figuren alle Bewegungen zeigen, 20 Wechsel der Figur keinen neuen WebGL-Kontext und keinen wachsenden Wert in `renderer.info.memory.geometries` hinterlassen, und die Bildzeit im Training auf demselben Rechner höchstens 20 % über dem alten Stand liegt.

## Phase 8: Wärmelinie, Zahlenrad, Knöpfe, Übergänge

**Wärmelinie** ersetzt die Segmente in `Training.tsx`. CSS aus `design/motion/index.html` übernehmen.

- Eine durchgehende Linie. Der Kopf steht bei geschafften durch geplante Sätze, ist weißglühend und wandert nach jedem Satz in 700 ms weiter. Hinter ihm kühlt die Spur über Orange, Rot und Magenta bis Violett ab, nach 70 % der Länge ist sie kalt.
- Der Leuchtschein flammt beim Weiterwandern einmal auf. Danach steht alles still, keine Dauerschleife.
- Beim Zurücknehmen wandert der Kopf zurück, ohne Aufflammen. Beim Aufwärmen steht er am Anfang.
- `role="progressbar"` mit den bisherigen Werten bleibt. Der Kopf darf die runden Knöpfe links und rechts nicht berühren, bei 360 px prüfen.
- Bei „Eine Übung auslassen" ändert sich die geplante Zahl, der Kopf springt dann nicht, sondern wandert.

**Zahlenrad.** Wo man heute eine Zahl mit Minus und Plus einstellt, wischt man künftig quer durch die Werte. Nur der gewählte Wert steht da, groß in der Mitte. Links und rechts davon laufen Striche mit, ein Strich je Wert, keine Nachbarzahlen und keine zweite Reihe. Minus und Plus bleiben an den Rändern, für feuchte Hände, Tastatur und Screenreader.

`design/motion/dial.js` samt CSS als React-Komponente `src/ui/Dial.tsx` übernehmen. Das Verhalten bleibt genau so:

- Mit dem Finger scrollt der Browser selbst (`scroll-snap`), dadurch stimmt der Schwung. Nicht durch eine eigene Wischgeste ersetzen.
- Minus, Plus und Pfeiltasten setzen den Wert sofort, das Rad gleitet nach. Kein `behavior: 'smooth'`: Damit hing die Anzeige bei schnellem Tippen hinter dem Wert her.
- Zahl und Lage der Striche direkt am Element setzen, nicht über React-Zustand. `onChange` feuert nur, wenn die Mitte wechselt.
- Es gilt immer, was groß in der Mitte steht, auch wenn das Rad beim Tippen auf „Fertig" noch läuft.
- Ein neuer Satz oder ein anderes Gewicht baut das Rad der Wiederholungen über `key` neu auf. Auf dem iPhone ignoriert ein ausrollendes Rad sonst die neue Position.
- `navigator.vibrate(4)` je Schritt, wo vorhanden.

| Wo | Werte | Größe |
| --- | --- | --- |
| Wiederholungen im Training | 0 bis 60, der Zielbereich hat warme Striche | normal |
| Liegestütze und Klimmzüge in der Einrichtung | 0 bis 99 | normal |
| Kurze und lange Pause | 10 bis 180 in Fünferschritten, Beschriftung darüber | `small` |
| Körpergewicht | letzter Wert, 5 kg nach oben und unten in Schritten von 0,1 kg. Der erste Wert wird weiter getippt, „Zahl eingeben" bleibt für größere Sprünge | `wide` |

**Kein Rad für Kettlebell- und Hantelgewichte.** Es sind wenige Werte mit ungleichen Abständen, die sieht man besser alle nebeneinander. Der Bogen „Gewicht für …" im Training bleibt, wie er ist: alle vorhandenen Gewichte als Felder, einmal antippen wählt und schließt. Ebenso die Auswahl der eigenen Geräte in der Einrichtung.

**Knöpfe.** Aus dem Reel „36 Ways to Press a Button" passen vier Reaktionen, jede hat hier eine Aufgabe:

| Vorbild | Wo | Verhalten |
| --- | --- | --- |
| Press Down, Ripple | Hauptknopf (`.cta`) | Liegt auf einer glühenden Kante, sinkt beim Drücken ein, vom Finger aus breitet sich Wärme aus |
| Hold to Confirm | Training verwerfen, Einheit löschen, alle Daten löschen | 1,2 s halten, der Knopf füllt sich mit Wärme, Loslassen bricht ab. Ersetzt „noch einmal tippen" |
| Load to Check | „Sicherung speichern", „Kalenderdatei erstellen" | Nach Erfolg 1,6 s Häkchen und „Gespeichert". `saveFile` muss dafür melden, ob gespeichert oder abgebrochen wurde |
| Day / Night | Schalter | Der Knopf dehnt sich beim Umlegen kurz |

- „Fertig" speichert **sofort** beim Antippen. Keine Animation verzögert einen Satz.
- `HoldButton` als eigene Komponente. Tastatur und Screenreader können nicht halten: Dort (`click` mit `detail === 0`) gilt zweimaliges Auslösen mit angesagtem Hinweis. Verlässt der Finger den Knopf, bricht das Halten ab.
- Bewusst nicht: Konfetti, Wackeln, magnetische und kippende Knöpfe. Sie brauchen eine Maus oder lenken beim Training ab.
- `navigator.vibrate(12)` nach „Fertig" und am Pausenende, wo vorhanden. iPhones können das nicht, dort ändert sich nichts.

**Übergänge**

- Bereichsmarke in der unteren Leiste gleitet in 260 ms. `Tabs` steckt in jedem Bildschirm und wird neu aufgebaut, deshalb die letzte Stelle im Modul merken und von dort starten.
- Die Kamera gleitet beim Wechsel zwischen Start, Übungen und Abschluss, statt zu springen: `at`, `size`, `yaw`, `top` und `bottom` nähern sich dem Ziel (`1 - exp(-9 * dt)`), Drehung auf dem kürzesten Weg. Ein stehendes Bild muss dabei noch bis zum Ende des Wechsels gezeichnet werden.
- Die Haltung blendet in 420 ms über: Zahlen in beiden Posen mischen, Kettlebell und Geräte in der Mitte wechseln. Sieht ein Wechsel verdreht aus (Stehen zu Liegen prüfen), diesen Wechsel ohne Mischung lassen, die Kamera gleitet trotzdem.
- Bedienfeld der neuen Übung: Inhalt 180 ms weich einblenden, die Höhe nicht animieren.
- `prefers-reduced-motion`: alles sofort, Wärmelinie ohne Bewegung.

Fertig, wenn: die Linie bei 0, 1, 7 und 12 Sätzen aussieht wie die Vorlage, schnelles Tippen auf „Fertig" und „Weiter" nichts verschluckt, das Zahlenrad nach Wischen, Tippen neben die Zahl, zwanzigmal schnell Plus und Pfeiltasten denselben Wert zeigt, den es speichert, Halten mit Finger, Maus und Tastatur geht, und bei reduzierter Bewegung nichts wandert.

## Phase 9: Zweiter Plan „Kurz und oft"

Fünf Einheiten zu 8 Sätzen, rund 15 Minuten, gedacht für 4 bis 5 Tage pro Woche. Eine volle Runde hat 40 Sätze (Schultern 10, Rücken 8, Beine 8, Brust 6, Arme 6, Rumpf 2), „Aufbau" hat 36. Der Reiz ist ähnlich, nur anders verteilt. Es läuft immer **ein** Plan, beide zusammen wären zu viel.

| Einheit | Paar 1, je 2 Sätze | Paar 2, je 2 Sätze |
| --- | --- | --- |
| K1 Zug und Schultern | `pullup`, `press` | `curl`, `lateral` |
| K2 Beine und Rumpf | `goblet`, `pullthrough` | `splitsquat`, `swing` |
| K3 Brust und Rücken | `pushup`, `row` | `floorpress`, `rearfly` |
| K4 Zug und Arme | `pullup`, `press` | `curl`, `triceps` |
| K5 Ganzer Körper | `deadlift`, `row` | `pushup`, `lateral` |

Aufwärmen hier je 30 s statt 45 s. Woche 9 hat 1 statt 2 Sätze. Ohne Klimmzugstange ersetzt `row` den `pullup`, keine Einheit enthält dadurch eine Übung doppelt.

Neue Übungen für `src/program/exercises.ts`:

```ts
goblet: { id: 'goblet', name: 'Goblet Squat', muscle: 'legs', warm: ['legs', 'core'], perSide: false, load: 'weight', dumbbell: true,
  start: { new: 10, experienced: 10 }, variants: tempo(10, 20, 'goblet', slowPause),
  how: ['Halte die Kettlebell mit beiden Händen seitlich am Griff dicht vor der Brust, Füße etwas breiter als die Hüfte.', 'Setz dich zwischen die Fersen, die Knie folgen den Zehen, der Oberkörper bleibt aufrecht.', 'Drück dich über den ganzen Fuß wieder hoch.'],
  mistake: 'Die Fersen abheben oder die Knie nach innen fallen lassen.' },
floorpress: { id: 'floorpress', name: 'Floor Press einarmig', muscle: 'chest', warm: ['chest', 'arms', 'shoulders'], perSide: true, load: 'weight', dumbbell: true,
  start: { new: 6, experienced: 10 }, variants: tempo(8, 15, 'floorpress', slowPause),
  how: ['Leg dich auf den Rücken, Knie aufgestellt, die Kettlebell liegt am Unterarm. Nimm sie mit beiden Händen auf.', 'Drück gerade nach oben, bis der Arm gestreckt ist, das Handgelenk bleibt gerade.', 'Lass ab, bis der Oberarm den Boden leicht berührt, der Ellenbogen etwa 45 Grad vom Körper.'],
  mistake: 'Den Ellenbogen auf den Boden fallen lassen oder das Handgelenk abknicken.' },
rearfly: { id: 'rearfly', name: 'Reverse Fly einarmig', muscle: 'shoulders', warm: ['shoulders', 'back'], perSide: true, load: 'weight', dumbbell: false,
  start: { new: 4, experienced: 4 }, variants: tempo(12, 20, 'rearfly', 'Oben 2 Sekunden halten'),
  how: ['Stütz dich mit einer Hand auf einen Stuhl, der Rücken ist gerade und fast waagerecht.', 'Heb den fast gestreckten Arm zur Seite, bis er auf Höhe des Rückens ist.', 'Lass ihn langsam sinken.'],
  mistake: 'Den Oberkörper aufdrehen oder den Ellenbogen stark beugen, dann wird es ein Rudern.' },
```

**Umbau der Logik.** Der Code kennt bisher genau ein Programm mit drei Sätzen. Die Einheit trägt künftig alles selbst:

```ts
interface Unit { id: UnitId; name: string; sets: number; legs?: boolean; pairs: [ExerciseId, ExerciseId][] }
interface Program { name: string; units: UnitId[]; extra?: UnitId; minutes: number; warmup: number; days: string }
```

- `UnitId` um `K1` bis `K5` erweitern. A bis D haben `sets: 3`, `legs` haben B und K2. Aus der Einheit folgt das Programm, gespeicherte Einheiten brauchen kein neues Feld.
- `CORE_UNITS` verschwindet. `coreDone`, `programWeek` und `openUnits` bekommen das Programm und zählen nur dessen Einheiten. So behält jeder Plan beim Wechsel seinen Stand.
- `setsPerExercise(unit, week)`: `sets`, in Woche 9 einer weniger. Ferieneinheiten (Phase 11) immer voll.
- Der Tausch vor anderem Sport gilt für jede Einheit mit `legs`, nicht mehr nur für B.
- **Steigerung:** `finishSession` verlangt fest 3 Sätze (`Math.max(wanted, 3)`), damit würde „Kurz und oft" nie steigern. Stattdessen `UNITS[unit].sets`. In Woche 9 bleibt damit weiterhin alles gleich. `target` behält drei Werte, ungenutzte stören nicht.
- **Geplante Sätze der Woche:** `weekSets` rechnet immer mit allen Einheiten. Mit fünf Einheiten auf vier Tagen würde die Woche nie voll. Neu: die Einheiten, die `upcoming` ab Montag aus den Einheiten **vor** Montag für diese Kalenderwoche ergibt, höchstens eine Runde. Verpasste Tage ändern die Zahl dadurch nicht. Auch „Aufbau" mit zwei Tagen wird so erreichbar.
- Folge: Eine Muskelgruppe kann 0 geplante Sätze haben. „Alles warm" zählt nur Gruppen mit Plan und verlangt mindestens eine. Beschriftungen am Körper und Balken im Fortschritt lassen Gruppen mit 0 geplant und 0 geschafft weg. Gleiche Regel in `Body.tsx` und `Done.tsx`.
- Feste Texte suchen und ersetzen: „Drei Einheiten im Wechsel", „gut 20 Minuten", Dauer 25 Minuten in `ics.ts`, `WARMUP[...].seconds` in Speicher und Training, die Liste `['A', 'B', 'C', 'D']` in `backup.ts` (besser `Object.hasOwn(UNITS, …)`), `[...CORE_UNITS, 'D']` in `Plan.tsx`.

**Oberfläche**

- Einrichtung, vor den Trainingstagen: „Wie willst du trainieren?" „Aufbau: 3 Tage, gut 20 Minuten" oder „Kurz und oft: 4 bis 5 Tage, rund 15 Minuten". Der Hinweis bei den Tagen richtet sich danach.
- Plan-Bereich: Zeile mit dem laufenden Plan, Antippen öffnet einen Bogen mit beiden Plänen. Nach dem Wechsel folgt die Frage nach den Tagen. Text: „Gewichte und Fortschritt bleiben erhalten."
- Während eines laufenden Trainings ist der Wechsel gesperrt, mit Hinweis.

Fertig, wenn: alle bisherigen Tests grün sind und neue Tests belegen: Runde aus fünf Einheiten, Steigerung mit zwei Sätzen, keine Steigerung in Woche 9, Planwechsel hin und zurück behält beide Stände, geplante Sätze bei 2, 3, 4 und 5 Tagen, keine doppelte Übung ohne Stange.

## Phase 10: Einzelnes Training verschieben

Heute kann man an jedem Tag zusätzlich trainieren, aber nicht sagen „statt Donnerstag". Der Donnerstag stünde danach weiter im Plan.

- Eine reine Funktion `isTrainingDay(date, ctx)` in `schedule.ts` beantwortet überall dieselbe Frage. Reihenfolge: Ziel einer Verschiebung ja, verschobener Tag nein, Ferien, sonst Wochentag aus dem Profil. `upcoming`, `weekSets` und `Body.tsx` benutzen sie statt `trainingDays.includes`.
- `ctx` bündelt `profile`, `sessions`, `moves` und `trips`, damit die Parameterlisten nicht wachsen.
- **Plan:** Antippen eines geplanten Tages zeigt zusätzlich „Nur dieses Mal verschieben" mit freien Tagen von heute bis eine Woche nach dem Termin und „Ausfallen lassen". Der neue Tag zeigt „verschoben von Do", mit „Zurücknehmen".
- **Start:** An einem freien Tag öffnet „Trotzdem trainieren" einen Bogen: „Statt Donnerstag" (zieht den nächsten Termin auf heute) oder „Zusätzlich". Das ist der schnelle Weg für „Morgen bin ich nicht da".
- Verschoben wird der Tag, nicht die Einheit. Die Reihe bleibt, die nächste offene Einheit ist dran.
- Ziel darf kein vorhandener Trainingstag und nicht vergangen sein. Ein bereits verschobener Tag lässt sich weiterschieben, gespeichert bleibt der ursprüngliche Tag. Wird der neue Tag verpasst, gilt wie sonst: Nichts verfällt.
- Einträge, deren beide Tage vor der laufenden Woche liegen, beim Speichern entfernen.
- Exportierte Kalendertermine ändern sich nicht mit. Das steht im Bogen in einem Satz.

Fertig, wenn Tests belegen: vorziehen, nach hinten schieben, über Sonntag hinaus, ausfallen lassen, zurücknehmen, zweimal schieben, Tausch vor Sport am neuen Tag, Zeitumstellung.

## Phase 11: Ferienmodus

Abtrennbar: Phase 10 ist ohne sie vollständig.

**Anlegen** im Plan-Bereich, „Ferien eintragen": von, bis (höchstens 60 Tage), dann „Was soll in der Zeit passieren?"

| Wahl | `mode` | Was passiert |
| --- | --- | --- |
| Gleicher Umfang ohne Geräte | `same` | R1 und R2 im Wechsel an den gewohnten Tagen, 3 Sätze je Übung, rund 20 Minuten |
| Kürzer | `short` | S1 und S2, dieselben Übungen mit 2 Sätzen, Tage frei wählbar, mindestens einer |
| Ganz aussetzen | `off` | Keine Termine |

| Einheit | Paar 1 | Paar 2 |
| --- | --- | --- |
| R1, S1 Oberkörper unterwegs | `pushup`, `prone` | `pike`, `taps` |
| R2, S2 Beine und Arme unterwegs (`legs`) | `lunge`, `dips` | `bridge`, `prone` |

Ehrlich in der App: „Der Rücken lässt sich ohne Geräte nur leicht trainieren." Ein Zug ohne Stange oder Gewicht ersetzt keinen Klimmzug.

```ts
// alle: id wie der Schlüssel, load 'body', dumbbell false, kein start
pike: { name: 'Pike-Liegestütze', muscle: 'shoulders', warm: ['shoulders', 'arms'], perSide: false, variants: tempo(6, 12, 'pike', slow),
  how: ['Geh in den Liegestütz und lauf mit den Füßen nach vorn, bis die Hüfte hoch über den Schultern steht.', 'Beug die Ellenbogen und senk den Kopf schräg nach vorn Richtung Boden.', 'Drück dich zurück, die Hüfte bleibt oben.'], mistake: 'Die Hüfte sinken lassen, dann wird es ein normaler Liegestütz.' },
prone: { name: 'Zug in Bauchlage', muscle: 'back', warm: ['back', 'shoulders'], perSide: false, variants: tempo(10, 20, 'prone', 'Hinten 2 Sekunden halten'),
  how: ['Leg dich auf den Bauch, Arme nach vorn gestreckt, Brust leicht angehoben, Blick zum Boden.', 'Zieh die Ellenbogen Richtung Hüfte und die Schulterblätter zusammen.', 'Streck die Arme wieder nach vorn, ohne sie abzulegen.'], mistake: 'Den Kopf in den Nacken legen oder mit Schwung hochkommen.' },
taps: { name: 'Plank mit Schulter\u00ADtippen', muscle: 'core', warm: ['core', 'shoulders'], perSide: false, variants: tempo(16, 30, 'taps', 'Füße enger zusammen'),
  how: ['Hoher Stütz auf den Händen, Füße etwas breiter als die Hüfte.', 'Tipp mit einer Hand auf die andere Schulter, dann wechsel.', 'Jedes Tippen zählt als eine Wiederholung.'], mistake: 'Die Hüfte von Seite zu Seite kippen.' },
lunge: { name: 'Split Squat am Boden', muscle: 'legs', warm: ['legs'], perSide: true, variants: tempo(12, 20, 'lunge', slowPause),
  how: ['Mach einen großen Schritt nach vorn, beide Füße bleiben stehen.', 'Senk das hintere Knie gerade nach unten bis knapp über den Boden.', 'Drück dich über den vorderen Fuß hoch.'], mistake: 'Zu kurz stehen, sodass die vordere Ferse abhebt.' },
bridge: { name: 'Glute Bridge', muscle: 'legs', warm: ['legs', 'core'], perSide: false, variants: tempo(15, 25, 'bridge', 'Oben 3 Sekunden halten'),
  how: ['Rückenlage, Füße nah am Po aufgestellt, Arme neben dem Körper.', 'Drück die Fersen in den Boden und heb die Hüfte, bis Schultern, Hüfte und Knie eine Linie bilden.', 'Oben kurz den Po anspannen, dann langsam ablassen.'], mistake: 'Ins Hohlkreuz drücken statt aus dem Po zu arbeiten.' },
dips: { name: 'Dips am Stuhl', muscle: 'arms', warm: ['arms', 'chest'], perSide: false, variants: tempo(8, 15, 'dips', slow),
  how: ['Stütz dich hinter dir auf eine feste Stuhlkante oder Bank, die nicht wegrutscht.', 'Beug die Ellenbogen nach hinten und senk den Po, bis die Oberarme fast waagerecht sind.', 'Drück dich hoch, die Schultern bleiben unten.'], mistake: 'Zu tief gehen oder die Schultern zu den Ohren ziehen. Bei Schulterschmerzen auslassen.' },
```

- Ferieneinheiten zählen nicht zur Runde des Hauptplans. Danach geht es an derselben Stelle weiter, Gewichte unverändert. Nach zwei Wochen oder mehr mit `off` sagt der Start einmalig: „Nimm heute ruhig ein Gewicht leichter."
- Die eigenen Übungen steigern ganz normal. `pushup` ist derselbe wie zu Hause.
- **Serie:** Eine Woche mit mindestens 4 Tagen `off` zählt weder dazu noch bricht sie die Serie. Bei `short` genügt die gewählte Zahl der Tage, wenn sie unter zwei liegt.
- Start während der Ferien: Kopfzeile „Ferien" statt „Woche 3". Bei `off` „Pause bis Sonntag, 14. Juni." und der Knopf „Trotzdem trainieren" startet S1.
- Einträge sind änderbar, „Ferien beenden" setzt das Ende auf gestern oder löscht einen künftigen Eintrag. Überschneidungen sind nicht möglich. Vergangene Ferien bleiben gespeichert, die Serie braucht sie.
- Schleifen in `upcoming` müssen auch bei langer Pause enden: höchstens 120 Tage voraus.
- Verschieben geht auch in den Ferien, die ausdrückliche Verschiebung gewinnt.

Fertig, wenn Tests belegen: Wechsel zurück in die richtige Einheit, Serie über eine, zwei und angebrochene Pausenwochen, kürzere Tage, vorzeitiges Ende, Ferien über Silvester. Dazu alle sechs Übungen mit beiden Figuren im Training angesehen.

## Für jede Phase

Wie in `PLAN.md`: Logik zuerst mit Tests, Tests und `npm run build` grün, 360, 390 und 1440 px angesehen, Konsole leer, ein Commit. Danach `DESIGN.md` und `README.md` angleichen. Beispieldaten in Tests mit erfundenen Namen.

Eine Sicherung aus der Zeit vor Phase 7 aufheben und nach jeder Phase einspielen.

## Bewusst nicht

- Kurzhanteln paarweise oder als Langhantel. Das wären schwerere Beine- und Rückenübungen, braucht aber neue Geräte im 3D-Bild und eine zweite Gewichtsleiter. Sinnvoll, sobald die schwerste Kettlebell für die Beine zu leicht ist.
- Eigene Pläne zusammenstellen, Konten, Push-Erinnerungen.

## Noch ungeprüft

- Bildrate mit den neuen Figuren (bis 50.000 statt 35.000 Punkte) auf echten Handys. Reicht sie nicht, zuerst die zweite Verfeinerung am Kopf weglassen (`pass < 1`).
- Schwung und Einrasten des Zahlenrads auf iPhone und Android. Am Rechner nur mit Maus, Tasten und nachgestelltem Scrollen geprüft.
- Die neuen Posen und Übungstexte sind nach Lehrbuch gebaut, von keinem Trainer geprüft.
- Tastatur über dem Namensfeld auf dem iPhone.

## Nachtrag: Sparta und die Hüftpläne

**Sparta** (2 bis 3 Tage, rund 30 Minuten). „King Leonidas" ist ein Rundentraining: 5 Runden aus 9 Übungen mit einer Kettlebell, 150 Sekunden Pause nach jeder Runde. „Phalanx" ergänzt, was darin fehlt: Klimmzüge, Drücken über Kopf, Beine einzeln, seitlicher Rumpf. Die Runde hat eine eigene Steigerung (`nextRound`): erst bis zu 3 Wiederholungen mehr, dann die nächste Kettlebell. Sie ändert die Gewichte der Einzelübungen nicht.

**Standfest** (nur Hüfte) und **Rundum standfest** (je Einheit ein Paar Hüfte, ein Paar ganzer Körper), 2 bis 3 Tage, gut 20 Minuten. `gentle: true` heißt: Start mit 4 oder 6 kg, höchstens 10 kg, keine Kurzhanteln, Aufwärmen ohne Liegestütze, eigene Ferieneinheiten.

Auswahl der Hüftübungen nach Messungen der Muskelaktivität: Becken heben, Bein heben in Seitlage, Seitstütz, einbeinige Brücke, seitlicher Step-up, Gewicht auf der Gegenseite des Standbeins. Die „Muschel" fehlt bewusst, sie aktiviert den mittleren Gesäßmuskel kaum. Quellen: PMC7727410, PMC4595911, PubMed 30747561, PMC4640053. Die Studien messen meist gesunde Menschen und Aktivität, nicht den Erfolg eines Programms.
