# Gesamtplan (Entwurf, noch nicht freigegeben)

Keine persönlichen Angaben in diese Datei: Der Code soll später öffentlich auf GitHub liegen.

## Programm „Aufbau"

Ziel: Muskelaufbau mit Schwerpunkt Schultern, oberer Rücken, obere Brust und Arme. 3 Einheiten je 20 Minuten: 3 Minuten Aufwärmen, dann 12 Sätze in Übungspaaren (A1, B1, A2, B2, ...). Sätze enden 1 bis 3 Wiederholungen vor dem Muskelversagen.

| Einheit | Paar 1 (je 3 Sätze) | Paar 2 (je 3 Sätze) |
| --- | --- | --- |
| A Schultern und Zug | Klimmzüge 5-10, Liegestütze mit erhöhten Füßen 10-20 | Kettlebell-Press einarmig 8-15, Seitheben 12-20 |
| B Beine und Rumpf | Bulgarian Split Squat 8-15, Plank mit Durchziehen 8-12 | Einbeiniges Kreuzheben 8-15, Swing 15-20 |
| C Rücken, Brust und Arme | Rudern einarmig 10-20, Liegestütze mit erhöhten Füßen 10-20 | Bizeps-Curls 8-15, Trizepsstrecken über Kopf 10-15 |

- Wochen 1-4: 3 Einheiten. Wochen 5-8: optional vierte Einheit D (Klimmzüge, Press, Seitheben, Curls). Woche 9: halbe Satzzahl.
- Steigerung: Erreichen alle Sätze das obere Ende, kommt das nächste vorhandene Gewicht. Fehlt es, wird die Variante schwerer (langsamer, Pause unten, einbeinig).
- Ersatzgewicht: Reichen die Kettlebells nicht, schlägt die App Kurzhanteln vor, sofern eingetragen.
- Optional: 4-Minuten-Finisher.

## App

- Einrichtung: Name, Level, Gewichte, Zusatzgeräte, Trainingstage, Tage mit anderem Sport.
- Einheiten haben eine feste Reihenfolge, die nächste offene ist immer dran. Beine möglichst nicht am Tag vor anderem Sport.
- Bereiche: Start, Plan, Fortschritt, Einstellungen.
- Trainingsmodus: Fertig je Satz, tatsächliche Wiederholungen, Pausentimer mit Ton, Erklärung, Bildschirm bleibt an, Abschlussfrage leicht/passend/schwer.
- Fortschritt: Jahreskalender, Wochenserie, Kurve je Übung, Bestwerte, Sätze je Muskel, bewegtes Gewicht, freiwillig Körpergewicht.
- Daten nur lokal auf dem Gerät, Backup-Export und -Import, Kalender-Export der Termine.
- Technik: React, Vite, Three.js, PWA mit Offline-Betrieb, später GitHub Pages.

## Reihenfolge

1. 3D-Test: Figur beim Swing
2. Einrichtung, Plan und Terminlogik
3. Trainingsmodus mit allen Übungen
4. Fortschritt und Statistik
5. Test auf iPhone und Android, danach Veröffentlichung nach Freigabe
