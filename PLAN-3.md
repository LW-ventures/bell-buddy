# Bauplan, dritter Teil: Einführung mit Bell Buddy

Status: **gebaut (Phasen 12 bis 15), im Browser geprüft, noch nicht auf dem Handy.** Abweichungen stehen am Ende. Setzt `PLAN-2.md` fort. Veröffentlichen bleibt der letzte Schritt und braucht eine ausdrückliche Freigabe.

| Phase | Inhalt |
| --- | --- |
| 12 | Schritte, Texte und Speicher, mit Tests |
| 13 | Rundgang auf den echten Bildschirmen. **Danach anhalten, der Nutzer probiert ihn aus** |
| 14 | Tipps im ersten Training |
| 15 | Wiederholen in den Einstellungen, Doku, Endprüfung |

## Idee

Bell Buddy ist der freundliche Mitarbeiter im Gym, der dich am ersten Tag herumführt. Er zeigt auf etwas, sagt einen Satz dazu, und du tippst selbst.

Die Einführung hat zwei Teile:

1. **Rundgang** direkt nach der Einrichtung, rund eine Minute: Körper, Plan, Fortschritt. Am Ende fragt er, ob das erste Training jetzt oder später sein soll.
2. **Tipps im ersten Training:** Aufwärmen, Übung, Zahlenrad, Gewicht und Pause erklärt er erst, wenn sie dran sind.

Warum das Training nicht in den Rundgang gehört: Ein Übungssatz müsste ein echtes Training starten. Bricht jemand ab, stünden erfundene Sätze im Verlauf, und die Gewichte würden sich danach richten. Außerdem merkt man sich das Zahlenrad besser, wenn man es gerade braucht.

## Regeln

- Erklärt wird nur am echten Bildschirm mit echten Daten. Keine Bilderstrecke, keine nachgebauten Bildschirme.
- Je Schritt eine Sache, höchstens drei kurze Sätze und 150 Zeichen.
- Sprache wie in `PRODUCT.md` und `DESIGN.md`: Du-Form, keine Ausrufezeichen, keine Gedankenstriche, kein Gebrüll.
- „Überspringen“ ist in jedem Schritt sichtbar und wirkt sofort. Kein Schritt wartet auf eine Animation.
- **Bell Buddy ist nie zweimal zu sehen.** Er ist die Kettlebell der Figur. Steht er in der Karte, ist ihre Hand leer. Hält sie die Kettlebell, zeigt die Karte nur Text.
- Der Rundgang verändert keine Trainingsdaten: kein `start`, `move`, `logSet` oder `saveProfile`, bis am Ende jemand „Erstes Training starten“ wählt.

## Phase 12: Schritte, Texte, Speicher

Neue Datei `src/logic/tour.ts`, reine Daten und Funktionen, Test in `src/logic/tour.test.ts`.

```ts
export type TourId = 'intro' | 'turn' | 'sets' | 'toPlan' | 'next' | 'unit' | 'move' | 'toProgress' | 'progress' | 'toHome' | 'settings' | 'finale';
export interface TourStep {
  id: TourId;
  route: '/' | '/plan' | '/progress';
  /** value of data-tour on the highlighted element, none for intro and finale */
  target?: string;
  /** 'tap': the user taps the target. 'next': the card has a button */
  go: 'tap' | 'next';
  text: string;
  /** where to go when the target does not turn up, default: the following step */
  missing?: TourId;
  /** closes an open sheet when leaving the step */
  closes?: boolean;
}
export type TipId = 'warmup' | 'info' | 'reps' | 'round' | 'rest' | 'weight';
```

**Ablauf und Texte.** Wörtlich übernehmen.

| Schritt | Ort, Ziel | Weiter durch | Text |
| --- | --- | --- | --- |
| `intro` | Körper, kein Ziel | Knöpfe im Feld | siehe unten |
| `turn` | `/`, Knopf zum Umdrehen | Tippen | Das bist du. Trainierst du einen Muskel, wird er warm. Noch ist alles kalt, völlig normal. Tipp mal hier, dann drehst du dich um. |
| `sets` | `/`, erste Beschriftung am Körper | Weiter | Hier zählst du mit: geschaffte und geplante Sätze dieser Woche. Ist die Zahl voll, glüht der Muskel. |
| `toPlan` | `/`, Reiter Plan | Tippen | Jetzt zu deinem Plan. Tipp unten auf Plan. |
| `next` | `/plan`, erste Zeile unter „Als Nächstes“ | Tippen | Das ist dein nächstes Training. Tipp drauf, dann siehst du, was drinsteckt. |
| `unit` | `/plan`, erste Übung im Bogen | Weiter | Übung, Sätze, Gewicht. Das Gewicht ist nur ein Vorschlag, du kannst es beim Training jederzeit ändern. |
| `move` | `/plan`, „Nur dieses Mal verschieben“ | Weiter, schließt den Bogen | Keine Zeit an dem Tag? Hier schiebst du das Training. Und wenn du es mal vergisst, verfällt nichts. |
| `toProgress` | `/plan`, Reiter Fortschritt | Tippen | Fehlt noch dein Fortschritt. Der ist gleich daneben. |
| `progress` | `/progress`, erste Karte | Weiter | Noch leer, klar. Nach ein paar Trainings siehst du hier, wie du stärker wirst. |
| `toHome` | `/progress`, Reiter Körper | Tippen | Und wieder nach vorn. Tipp auf Körper. |
| `settings` | `/`, Zahnrad | Weiter | Hier stellst du Pausen und Ton ein und sicherst deine Daten. Die liegen nur auf diesem Gerät. |
| `finale` | Körper, kein Ziel | Knöpfe im Feld | siehe unten |

`unit` und `move` haben `missing: 'next'`: Wer den Bogen selbst zuzieht, landet wieder beim Antippen des Trainings.

Hat schon jemand trainiert und schaut sich den Rundgang noch einmal an, passen zwei Sätze nicht. Dann heißt es bei `turn` „Das bist du. Trainierst du einen Muskel, wird er warm. Tipp mal hier, dann drehst du dich um.“ und bei `progress` „Hier siehst du, wie du stärker wirst und wie viele Wochen du am Stück dabei bist.“ Im Rundentraining („Sparta“) zeigt der Bogen keine Sätze je Übung, das Gewicht steht darüber. Dort heißt es bei `unit` „Das sind die Übungen einer Runde. Das Gewicht steht oben, es ist nur ein Vorschlag und lässt sich jederzeit ändern.“ Beides entscheidet `tourText(step, { hasSessions, round })`.

**Vorstellung (`intro`):**
- Überschrift: „Hi, {Name}. Ich bin Bell Buddy.“, ohne Namen „Hi. Ich bin Bell Buddy.“
- Text: „Schön, dass du da bist. Ich zeig dir kurz, wo hier alles steht. Dauert eine Minute.“
- Hauptknopf „Zeig mal“, darunter „Ich schau mich selbst um“

**Abschluss (`finale`):**
- Überschrift: „Das war’s schon, {Name}.“, ohne Namen „Das war’s schon.“
- Text: „Den Rest zeige ich dir beim Training. Wollen wir gleich loslegen?“
- Darunter die Zeile, die auch sonst auf dem Startbildschirm steht: Einheit, Umfang, Dauer
- Hauptknopf „Erstes Training starten“ (gibt es schon Einheiten: „Training starten“), darunter „Später“

**Tipps im ersten Training:**

| Tipp | Wann | Ziel | Text |
| --- | --- | --- | --- |
| `warmup` | erste Aufwärmübung | keins | Erst mal warm werden. Mach einfach mit, ich zähle runter. |
| `info` | erster Satz | Knopf „Übung erklären“ | Neu für dich? Hier oben steht, wie die Übung geht. Schau lieber einmal nach, bevor du loslegst. |
| `reps` | erster Satz, nach `info` | Zahlenrad | Mach deinen Satz, dann stell hier ein, wie viele es waren. Ehrlich ist besser als viel. |
| `round` | erste Runde im Rundentraining, statt `reps` und `weight` | Liste der Runde | Alles nacheinander, erst dann Pause. Tipp auf eine Übung, dann zeige ich sie dir. |
| `rest` | erste Pause | keins, steht im Feld | Durchatmen. Danach geht es von allein weiter, oder du tippst auf Weiter. |
| `weight` | zweiter Satz, nur wenn es mehrere Gewichte gibt | Feld mit dem Gewicht | Zu leicht oder zu schwer? Tipp aufs Gewicht und nimm ein anderes. |

Welcher Tipp dran ist, entscheidet eine reine Funktion `tipFor(situation, open)`. `situation` enthält: Aufwärmen, Satz oder Pause, Zahl der bisherigen Sätze, Rundentraining, mehrere Gewichte. `open` sind die noch nicht gezeigten Tipps. Ein Tipp, dessen Moment vorbei ist, wird nicht nachgeholt.

**Speicher (`useStore.ts`)**

- `tour: TourId | null`, Anfangswert `null`, und `tips: TipId[]`, Anfangswert `[]`.
- `beginTour()`: `tour: 'intro'`, `tips` mit allen sechs, `greeted` auf heute, damit der tägliche Auftritt nicht dazukommt.
- `goTour(id | null)`, `dropTip(id)`, `noTips()`. `reset` und `restore` leeren beides.
- Keine neue Versionsnummer: `merge` ergänzt fehlende Felder. Wer die App schon nutzt, hat dadurch `null` und bekommt nichts ungefragt.
- Nicht in die Sicherung aufnehmen.
- `Setup.tsx`: `beginTour()` nur, wenn vorher kein Profil da war. Nicht nach „Einrichtung ändern“, nicht nach dem Einspielen einer Sicherung.
- Der Stand bleibt gespeichert. Wer mittendrin schließt, macht beim nächsten Öffnen am selben Schritt weiter. `unit` und `move` brauchen den offenen Bogen und fallen über `missing` auf `next` zurück.

Fertig, wenn Tests belegen: Reihenfolge und Orte passen zusammen (nach jedem Reiter stimmt der Ort des nächsten Schritts), jeder `missing` zeigt auf einen vorhandenen Schritt, alle Texte halten Länge und Zeichenregeln ein, `tipFor` für Satztraining, Rundentraining, nur ein Gewicht und übersprungenes Aufwärmen, alte gespeicherte Daten ohne die neuen Felder starten ohne Rundgang.

## Phase 13: Rundgang

**Ablauf davor.** „Dein Plan steht“ bleibt, wie es ist. Dort steht bei den Hüftprogrammen der Hinweis zu Schmerzen, der darf nicht wegfallen. „Alles klar“ führt auf den Startbildschirm, dort beginnt `intro`.

**Ziele markieren.** `data-tour="…"` an die Elemente in `Body.tsx`, `Plan.tsx`, `Progress.tsx`, `Tabs.tsx` und `UnitList.tsx`. Keine Suche über CSS-Klassen oder Texte. Bei den Beschriftungen am Körper das erste `li` markieren, nicht die Liste: Die Einträge sind absolut gesetzt, die Liste selbst hat keine Höhe. `UnitList` steht auch auf „Dein Plan steht“, deshalb dort erst suchen, wenn der Schritt läuft. In `Plan.tsx` Überschrift und Tage zum Verschieben in ein gemeinsames Element setzen.

**Komponente `src/ui/Tour.tsx`**, in `App.tsx` neben den Bildschirmen im Router. Sie zeichnet nichts, solange `tour` leer, `intro` oder `finale` ist.

*Hervorhebung*
- Ein Element in der Größe des Ziels plus 6 px, Rundung passend zum Ziel, außen `box-shadow: 0 0 0 200vmax` in der Farbe von `.scrim`, dazu ein 2 px breiter Rand in `--ember`. `pointer-events: none`.
- Es gleitet in 260 ms mit `--ease-out` zum nächsten Ziel. Auf einem neuen Bildschirm blendet es an der neuen Stelle ein, statt quer zu fliegen.
- Vorher das Ziel mit `scrollIntoView({ block: 'center' })` holen. Lage relativ zu `.app` messen, bei Scrollen, Größenänderung und Drehen neu.
- Ebenen: `.scrim` 5, `.sheet` 6, Hervorhebung 7, Karte 8.

*Sperre*
- Ein `click`-Listener auf `document` in der Capture-Phase lässt nur das Ziel (bei `tap`) und die Karte durch. Alles andere: `preventDefault` und `stopPropagation`. Das deckt auch Enter und Leertaste ab.
- Bei einem Fehltipp pulst der Rand einmal, sonst geschieht nichts. Kein Fehlertext.
- Bei `next` ist auch das Ziel selbst gesperrt, sonst öffnet das Zahnrad die Einstellungen.
- Scrollen bleibt erlaubt.

*Weiterschalten*
- Bei `tap` den Klick durchlassen und danach auf den nächsten Schritt stellen.
- Dann bis zu 1 s auf das neue Ziel warten. Kommt es nicht, gilt `missing`, sonst der folgende Schritt. Der Rundgang darf nie mit dunklem Bild stehen bleiben.
- Passt der Ort 400 ms lang nicht zum Schritt, etwa nach der Zurück-Taste, mit `navigate(route, { replace: true })` dorthin.
- `closes`: Den Bogen über ein `keydown`-Ereignis mit Escape schließen, darauf hört `Sheet` schon.

*Karte*
- Milchglas wie die Bögen. Links Bell Buddy, rechts der Text, darunter „Weiter“ (nur bei `next`) und „Überspringen“, dazu klein „3 von 10“ für `turn` bis `settings`.
- Sie steht dort, wo mehr Platz ist, über oder unter dem Ziel, und verdeckt es nie. Bei den Reitern also darüber.
- Keine Sprechblase mit Spitze.
- „Überspringen“ beendet den Rundgang und führt zum Startbildschirm. Die Tipps im Training bleiben.

*Barrierefreiheit*
- Bei `tap` bekommt das Ziel den Fokus, bei `next` der Knopf „Weiter“, beide mit `aria-describedby` auf den Text der Karte. So liest ein Screenreader Bell Buddys Satz zusammen mit dem vor, was zu tun ist.
- Der Text steht sofort ganz da, nur die Einblendung läuft wortweise (`Spoken`).
- Reduzierte Bewegung: Hervorhebung springt, kein Pulsen, Bell Buddy steht still.

**Bell Buddy in der Karte.** Es bleibt bei **einem** WebGL-Renderer, iPhones brechen sonst ab. Er zeichnet Bell Buddy in jedem Bild zuerst allein in eine Ecke seiner Fläche. Diese Ecke wird mit `drawImage` in eine kleine 2D-Fläche in der Karte kopiert (rund 88 px, Pixeldichte beachten), danach wird gelöscht und wie bisher die Figur gezeichnet. Der Leuchtschein macht es in `FigureStage` schon genauso.

- `stage` bekommt dafür ein Feld `portrait: HTMLCanvasElement | null`, das die Karte setzt und beim Abbau leert.
- Solange `portrait` gesetzt ist: kein vorzeitiges `return` bei stehenden Szenen (`still`, `paused`), und `figure.bell.visible = false`.
- Eigene kleine Kamera und eine zweite `Buddy`-Instanz in einer eigenen Szene, damit sich Auftritt und Karte nicht stören. Er redet, solange die Wörter erscheinen, danach blinzelt er nur. Beim Schritt mit dem Reiter schaut er zum Ziel (`lookX`, `lookY`).
- Dieser Teil ist noch nicht ausprobiert. **Zuerst bauen und messen.** Ruckelt es, reicht ein Bild jedes zweite Mal. Klappt es nicht, melden statt eines zweiten Renderers.

**Vorstellung und Abschluss** stehen im normalen Feld des Startbildschirms. `Body.tsx` tauscht dafür nur den Inhalt des Felds.

- `buddy-act.ts` bekommt den Auftritt `guide`: hereinhüpfen und reden wie bei `enter`, aber stehen bleiben. Endet er, springt er in die Hand, das macht `leaving` schon.
- „Später“ beendet den Rundgang, Bell Buddy springt in die Hand, das normale Feld erscheint.
- „Erstes Training starten“ geht **denselben Weg wie der normale Hauptknopf**. An einem freien Tag kommt also die bekannte Frage „Statt Mittwoch“ oder „Zusätzlich“. Der Rundgang endet erst, wenn das Training wirklich startet. Wird die Frage geschlossen, bleibt der Abschluss stehen.
- Der tägliche Auftritt entfällt, solange `tour` gesetzt ist.

Fertig, wenn:
- alle zwölf Schritte bei 375 × 812, 360 × 640 und 1440 px durchlaufen, ohne dass die Karte das Ziel verdeckt
- Fehltipps, schnelles Doppeltippen, Zurück-Taste, Neuladen in jedem Schritt und das Zuziehen des Bogens nie festhängen
- nach „Überspringen“ und „Später“ Einheiten, Verschiebungen und laufendes Training unverändert sind
- es an einem Trainingstag, einem freien Tag und an einem Sonntag ohne weiteren Termin in der Woche stimmt
- es mit „Aufbau“, „Sparta“ und einem Hüftprogramm, mit Mann und Frau, mit und ohne Namen stimmt
- es sich ganz mit der Tastatur bedienen lässt

**Danach committen und anhalten.** Der Nutzer probiert den Rundgang aus. Phase 14 erst nach seinem Ja.

## Phase 14: Tipps im ersten Training

Im Training sind die Hände feucht und die Uhr läuft. Deshalb hier **keine Sperre und keine Abdunkelung**: Alles bleibt bedienbar.

- Kleine Karte unter der Kopfzeile mit Text, „Verstanden“ und „Keine Tipps mehr“. Das Ziel bekommt nur den Rand in `--ember`.
- Ein Tipp verschwindet mit „Verstanden“ oder sobald man einfach weitermacht. Danach kommt er nicht wieder.
- Die Karte darf den Kopf der Figur verdecken, nicht aber die Bewegung von Armen und Kettlebell. Bei 360 × 640 prüfen, notfalls Text kürzen.
- `warmup`: Bell Buddy steht in der Karte, die Figur hält dabei nichts. Bei `info`, `reps`, `round` und `weight` nur Text, wenn sie die Kettlebell hält.
- `rest` nutzt keine Karte, sondern den vorhandenen Pausenauftritt: Er springt auf das Feld und sagt den Satz dort. `pauseLine` bekommt den Vorrang des Tipps. In diesem einen Training meldet er sich dadurch bis zu dreimal.
- Ist „Bell Buddy meldet sich“ aus, kommen die Tipps trotzdem, nur ohne ihn.
- Öffnet jemand die Erklärung oder den Bogen zum Gewicht, verschwindet die Karte so lange.

Fertig, wenn: Satztraining und Rundentraining jeweils alle passenden Tipps genau einmal zeigen, „Fertig“ und „Weiter“ nie blockiert sind, Abbruch und Fortsetzen keinen Tipp doppelt zeigen, und ein zweites Training keine Tipps mehr hat.

## Phase 15: Abschluss

- **Einstellungen:** Zeile „Einführung noch einmal zeigen“ unter „Einrichtung ändern“. Ruft `beginTour()` auf und geht zum Startbildschirm. Während eines laufenden Trainings gesperrt, mit dem Hinweis „Geht nach dem laufenden Training“.
- **DESIGN.md:** Hervorhebung, Karte, Ebenen und die Regel, dass Bell Buddy nie zweimal zu sehen ist. Der Satz „nie in einer Sprechblase“ bleibt richtig.
- **PRODUCT.md:** Einführung ergänzen. Der Punkt „Der Name ist offen“ ist überholt und wird ersetzt: Die App heißt Bell Buddy, der Name steht in `src/config.ts`.
- **README.md:** eine Zeile, wo Texte und Schritte liegen.
- Status oben in diesem Plan aktualisieren.

## So prüfen

- Der Nutzer hat auf `http://localhost:5191` **sein eigenes Profil**. Nie löschen oder überschreiben. Tests nur auf `http://127.0.0.1:5191`, dort ist der Speicher getrennt. Testprofil danach entfernen.
- Ist der Browserbereich verborgen, laufen Animationen nur sehr langsam. Vorher einblenden oder die Zeit im Test selbst steuern (`requestAnimationFrame` ersetzen).
- Nach jeder Phase `npx tsc --noEmit`, `npx vitest run` und `npx vite build`, gleichzeitig gestartet, dann committen.
- Nur im Browser geprüft heißt nicht auf dem Handy geprüft. Das im Abschluss so sagen.

## Bewusst nicht

- Punkte, Abzeichen oder Konfetti am Ende
- Ferien, Kalender, Programmwechsel und Körpergewicht im Rundgang. Wer sie braucht, findet sie, und jeder weitere Schritt erhöht die Zahl derer, die abbrechen
- Ton oder Sprachausgabe

## Abweichungen beim Bauen

- Der Gewichts-Tipp erscheint beim nächsten Satz mit mehreren Gewichten, nicht nur beim zweiten: Im Aufbau-Plan ist der zweite Satz Liegestütze.
- Ohne nächstes Training springt der Rundgang vom Plan direkt zu „Fortschritt“, sonst gäbe es eine Schleife.
- Während eine Tipp-Karte steht, rückt die Figur im Training darunter.
