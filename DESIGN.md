# Design: Wärmebild

Verbindliche Vorlage ist `design/thermal/` (`npm run design`, dann <http://localhost:5190/thermal/>). Bei Widerspruch gilt der laufende Prototyp, nicht dieser Text. `design/round-2/` und die Dateien direkt in `design/` sind verworfene Richtungen.

## Idee

Die App ist eine Wärmebildkamera, die auf dich gerichtet ist. Eine einzige Skala von kalt nach heiß bedeutet überall dasselbe: **geschaffte Sätze geteilt durch geplante Sätze**. Sie färbt den Körper, den Kalender, die Balken und den Fortschrittsbalken im Training. Kein anderes Element benutzt diese Farben als Schmuck. Eine Ausnahme: In der Linie im Training zeigt die Länge die geschafften Sätze, die Farbe dahinter, wie lange ein Satz her ist.

## Farben

| Name | Wert | Verwendung |
| --- | --- | --- |
| Night | `#0b0529` | Hintergrund, `theme-color`, Manifest |
| Night 2 | `#1f0d58` | Mitte des radialen Hintergrundverlaufs |
| Ink | `#fff7e0` | Überschriften, Zahlen |
| Ink 2 | `#e6dcf3` | Fließtext und Beschriftung auf Glas |
| White-hot | `#fff3c9` | nur der Hauptknopf, Text darauf `#2a0a1c` |
| Ember | `#ffa326` | Fokusring, Textauswahl |

Wärmeskala: `ramp(t)` in `design/thermal/ramp.js` für CSS, `rampGLSL` in `figure/heat-material.js` für den Shader. Ändert sich eine, muss die andere mit. Text trägt nie eine Skalenfarbe.

Nur dunkel. Ein heller Modus würde das Wärmebild zerstören.

## Schrift

Funnel Display Variable, lokal über `@fontsource-variable/funnel-display`. Eine Familie für alles.

| Rolle | Größe | Gewicht | Laufweite |
| --- | --- | --- | --- |
| Wiederholungszahl | 92px / 0.95 | 480 | -0.04em |
| Überschrift | 34px / 1.04 | 520 | -0.025em |
| Kartentitel | 20px / 1.2 | 520 | -0.015em |
| Kennzahl | 23 bis 26px | 520 | -0.02em |
| Text | 16px / 1.4 | 400 | 0 |
| Beschriftung | 13 bis 15px | 400 bis 520 | 0 |

In der App in `rem` umrechnen. Eingabefelder nie unter 16px. Zahlen in Listen mit `tabular-nums`. Deutsche Zahlen: `1.420 kg`, `2,5 kg`.

## Milchglas

Glas liegt immer **über dem warmen Körper**, damit dessen Wärme durchscheint. Das ist der Grund für das Material. Fertige Klasse: `.glass` in `design/thermal/style.css`.

- Bedienfelder und Navigation: `rgb(24 9 58 / .62)`, Unschärfe 22px, Sättigung 165 %, helle Oberkante 1px.
- Datenkarten: dichter, `rgb(20 7 50 / .7)`, damit Diagrammfarben Kontrast behalten.
- Nie Glas auf Glas. Knöpfe auf Glas sind nur aufgehellt (`rgb(255 243 201 / .16)`) und haben keine eigene Unschärfe.
- Höchstens zwei Glasflächen gleichzeitig über einer **bewegten** Figur. In Fortschritt und Plan steht das Hintergrundbild still.
- Bögen (Erklärung, Einstellungen) kommen von unten, dahinter dunkelt ein Schleier ab, die Figur pausiert.
- `prefers-reduced-transparency` und `prefers-contrast` haben feste Flächen als Ersatz, siehe Ende der CSS-Datei.
- Das ist eine Annäherung an Apples Liquid Glass. Echte Lichtbrechung gibt es im Browser nicht zuverlässig.

Formen: Bedienfeld 30px, Karte 26px, alles zum Drücken ist rund oder pillenförmig. Abstand zum Rand 12px, unten auf Handys mit Home-Leiste Safe Area minus 12px. Die Seite beginnt unter der Statusleiste, nicht dahinter: Mit durchsichtiger Statusleiste lässt iOS unten einen Streifen frei (WebKit 313800).

## Figur

Zwei Figuren, Mann und Frau, modelliert in `design/figures-v2/`.

- `male.bin`, `female.bin` in `src/figure/`: je bis zu 50.000 Punkte mit Skelett und Muskelgruppen je Punkt. Werden von `design/figures-v2/sculpt.mjs` erzeugt.
- `figure.js`: `Figure` (Pose, Wärme, Kettlebell, Geräte) und `fitCamera` (Bildausschnitt über dem Bedienfeld, für jede Displaygröße).
- `exercises.js`: alle Übungen als Funktion einer Phase 0 bis 1, `mirror` für die andere Seite, `meta` mit Kamera und Tempo.
- `heat-material.js`: Shader für Körper und kaltes Eisen.

Regeln:

- **Ein** `WebGLRenderer` für die ganze App, der beim Bildschirmwechsel bestehen bleibt. iPhones brechen bei mehreren WebGL-Kontexten ab.
- Das Leuchten im Raum ist eine kleine Kopie des Bildes (ein Fünftel der Größe) mit CSS-Unschärfe dahinter.
- `devicePixelRatio` höchstens 2. Liegt die Bildzeit über 60 Bilder im Schnitt über 24 ms, auf 1,5 und dann auf 1 senken.
- Nicht rendern, wenn die Seite verborgen ist, ein Bogen offen ist oder ein Bildschirm ohne bewegte Figur zu sehen ist.
- Ohne WebGL funktioniert die App weiter, statt der Figur steht der Übungsname groß im Bild.
- Die Kettlebell ist kalt. Sie nimmt keine Wärmefarbe an.
- Der Kopf ist menschlich geformt, aber ohne Gesichtszüge, wie bei einer Schaufensterpuppe: Kiefer, Wangen, sanfte Nase, Ohren, kühler Haaransatz. Keine Augen, Brauen oder Lippen, das wirkte unheimlich.

## Bewegung

- Der eine große Moment ist der Abschluss: Die trainierten Muskeln wärmen sich in 2,2 s auf (ease-out quart). Danach ist Ruhe.
- Während des Trainings steigt die Wärme der beteiligten Muskeln nach jedem Satz ein Stück, 600 ms.
- Knöpfe reagieren beim Drücken: `scale(.97)`, 140 ms, `cubic-bezier(.23,1,.32,1)`. Der Hauptknopf sinkt stattdessen auf seine glühende Kante, Endgültiges wird gehalten statt doppelt getippt. Vorlage: `design/motion/`.
- Bögen: 320 ms, `cubic-bezier(.32,.72,0,1)`, mit dem Finger schließbar, raus schneller als rein.
- Bereichswechsel: 160 ms Überblendung, keine Wischanimation. Die Markierung der unteren Leiste gleitet mit, die Kamera fährt zur neuen Einstellung.
- Zahlen zählen nicht hoch, sie bewegen sich nur, wenn man sie selbst dreht.
- Die Wärmelinie im Training rückt nach jedem Satz vor und flammt an der Spitze kurz auf.
- Drehen der Figur: gedämpfte Annäherung, jederzeit umkehrbar.
- `prefers-reduced-motion`: Die Figur steht in der Endposition der Übung und wechselt auf Knopfdruck zwischen Anfang und Ende, Wärme wird sofort gesetzt.

## Bell Buddy

Die Kettlebell der Figur mit leuchtendem Gesicht und schwebenden Händen, ohne Beine. Er ist dieselbe Kettlebell: Solange er wach ist, ist die Hand der Figur leer.

- **Begrüßung:** einmal am Tag beim ersten Öffnen. Er hüpft auf die Kante des Felds, sagt die Begrüßung, springt in die Hand und wird zur normalen Kettlebell. Rund vier Sekunden, der Knopf wirkt sofort.
- **Pause:** höchstens zweimal je Training, in der ersten Pause der zweiten Hälfte und in der letzten. In diesen Pausen steht die Figur, statt die nächste Übung zu zeigen.
- **Abschluss:** immer, mit einem Satz unter der Überschrift.
- Seine Worte stehen im Feld, nie in einer Sprechblase, und erscheinen Wort für Wort. Höchstens zwei kurze Sätze, kein Tadel, keine Ausrufezeichen.
- Bei reduzierter Bewegung steht er still da, der Auftritt am Morgen entfällt.
- Abschaltbar in den Einstellungen.

## Einführung und Tipps

Bell Buddy führt neue Nutzer über die echten Bildschirme und gibt im ersten Training kurze Tipps. Ablauf und Texte: `PLAN-3.md`, `src/logic/tour.ts`.

- **Hervorhebung:** alles andere abgedunkelt, 2px Glutrand um das Ziel, gleitet zum nächsten. Nur das Ziel und die Karte reagieren.
- **Karte:** Milchglas, links Bell Buddy, rechts der Text, darunter „Überspringen“, der Stand und bei Bedarf „Weiter“. Über oder unter dem Ziel, nie darauf. Keine Sprechblase.
- **Ebenen:** Abdunklung 5, Blatt 6, Hervorhebung 7, Karte 8.
- **Im Training** wird nichts gesperrt oder abgedunkelt: kleine Karte unter der Kopfzeile, das Ziel bekommt nur den Glutrand. Die Figur rückt darunter, damit die Bewegung sichtbar bleibt.
- **Nie zweimal:** Hält die Figur die Kettlebell, steht in der Karte nur Text.
- Bei reduzierter Bewegung springt die Hervorhebung, er steht still.

## Zahlen eingeben

- **Zahlenrad** (`src/ui/Dial.tsx`) für Werte mit gleichem Abstand: Wiederholungen, Pausen, Körpergewicht, Liegestütze, Klimmzüge. Nur Striche links und rechts der großen Zahl, keine Nachbarzahlen. Warme Striche zeigen den Zielbereich.
- **Chips** für Kettlebell-Gewichte: alle auf einmal sichtbar, antippen. Die Stufen sind ungleich, ein Rad passt dafür nicht.
- Die angezeigte Zahl ist immer die gespeicherte.

## Diagramme

| Frage | Form | Regeln |
| --- | --- | --- |
| Bin ich dran geblieben? | Kalender, 16 Wochen, ein Feld pro Tag | Farbe = Sätze des Tages durch geplante Sätze, heute mit Ring, Legende darunter |
| Ist die Woche ausgewogen? | Balken je Muskel, `geschafft/geplant` | 12px hoch, sortiert nach Anteil, Zahl rechts |
| Werde ich stärker? | Linie je Übung | eine Übung zur Zeit, 3px, nur der letzte Punkt beschriftet, Gewichtswechsel als senkrechte Haarlinie mit neuem Gewicht |
| Wie viel habe ich bewegt? | Säulen je Woche | höchstens 24px breit, eine Farbe, aktuelle Woche beschriftet |
| Körpergewicht (freiwillig) | Linie | eigenes Diagramm, nie zweite Achse |

Gitterlinien `rgb(255 240 225 / .16)`, durchgezogen. Antippen zeigt Wert und Datum. Jedes Diagramm hat eine Tabelle als Alternative, erreichbar über „Als Tabelle". Ein leeres Diagramm sagt, wann es sich füllt: „Nach zwei Einheiten siehst du hier deine Kurve."

## Bildschirme

1. **Körper** (Start): Figur mit Wochenwärme, umdrehbar, drei Beschriftungen (die beiden kältesten Muskeln und der wärmste). Darunter groß die Begrüßung nach Tageszeit mit Namen, als Unterzeile ein Satz zur Lage (Trainingstag, Ruhetag, Pause, Woche voll und so weiter, je zwei bis drei Varianten, wechselt täglich, `src/logic/greeting.ts`), die heutige Einheit und ein Knopf. Die Figur rückt so weit zurück, dass die Kettlebell in ihrer Hand über dem Feld bleibt.
2. **Plan**: Programm, Woche als Liste, Ferien, darunter die nächsten Einheiten. Antippen zeigt Übungen, Gewichte und Zielbereiche, bei geplanten Tagen auch „Nur dieses Mal verschieben“.
3. **Training**: durchgehende Wärmelinie, am aktuellen Stand am heißesten, Figur, Name, Satz, Gewicht, Wiederholungen mit Minus und Plus, „Fertig". In der Pause ersetzt der Countdown die Wiederholungen im selben Bedienfeld, die Figur zeigt schon die nächste Übung.
4. **Abschluss**: Aufwärmen der Muskeln, Dauer, bewegtes Gewicht, Bestwerte, „Wie schwer war es?".
5. **Fortschritt**: Karten in der Reihenfolge der Tabelle oben.
6. **Einrichtung und Einstellungen**: Schritt für Schritt, jeweils eine Frage pro Bildschirm. Die Figur steht kalt dahinter.

Rundentraining: Eine Runde steht als zweispaltige Liste im Feld, die Figur geht sie der Reihe nach durch, Antippen hält eine Übung fest. Ein Tipp auf „Runde fertig“ erfasst alle Übungen.

In den Ferien steht oben „Ferien“ statt der Woche, bei Pause „Pause bis …“ mit „Trotzdem trainieren“.

## Verboten

Verläufe in Text, Großbuchstaben-Labels über Überschriften, Emojis, Konfetti, farbige Schatten an Karten, zweite Akzentfarbe, Gedankenstriche in der Oberfläche, `transition: all`, Hover-Effekte ohne `(hover: hover)`, gesperrtes Zoomen.
