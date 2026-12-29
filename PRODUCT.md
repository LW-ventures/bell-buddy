# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Installierbare Web-App (PWA) für iPhone und Android, bedient fast nur am Handy im Hochformat, dazu am Tablet hoch und quer. Desktop muss funktionieren, ist aber nicht das Ziel.

## Stack

delegated: React, TypeScript, Vite, Three.js, zustand, `vite-plugin-pwa`, Vitest, reines CSS mit Variablen. Kein Server, kein Konto. Später GitHub Pages.

## Users

Eine Person, die zu Hause mit Kettlebells anfängt, dazu ein bis zwei Bekannte. Situation: Handy steht oder liegt neben der Matte, Hände sind feucht, der Blick ist ein bis zwei Meter entfernt. Aufgabe: ohne Nachdenken wissen, was jetzt dran ist, und nach 20 Minuten fertig sein.

## Product Purpose

Die App legt einen fertigen Trainingsplan auf die gewünschten Wochentage, führt Satz für Satz durch die Einheit und zeigt, was sich über Wochen verändert. Erfolg heißt: Die Einheiten finden statt, und die Kurven steigen.

## Positioning

Der eigene Körper ist die Statistik. Muskeln, die diese Woche trainiert wurden, sind warm, die anderen kalt.

## Capabilities and constraints

- Programme sind von Hand zusammengestellt und werden regelbasiert angepasst. Kein Generator, keine KI, keine Ernährungs- oder Medizinberatung.
- Fünf Programme: „Aufbau", „Kurz und oft" und „Sparta" für Kraft und Muskeln, „Standfest" und „Rundum standfest" für eine stabile Hüfte. Weitere müssen als Datendatei ergänzt werden können, ohne Bildschirme zu ändern.
- Alle Daten bleiben auf dem Gerät. Der Code darf öffentlich sein, Nutzungsdaten und persönliche Angaben nicht. Beispiele und Tests enthalten keine echten Personen.
- Web-Apps auf dem iPhone können nicht verlässlich vibrieren und ohne Server nicht erinnern. Deshalb Ton am Pausenende und Kalender-Export.
- Jede Kettlebell ist nur einmal vorhanden. Übungen nutzen deshalb eine Kugel und laufen, wo nötig, je Seite.
- Die App heißt „Bell Buddy“, der Name steht im Code an genau einer Stelle (`src/config.ts`).
- Neue Nutzer bekommen eine kurze, überspringbare Einführung auf den echten Bildschirmen und Tipps im ersten Training. Beides lässt sich in den Einstellungen wiederholen.

## Voice

Deutsch, Du-Form, kurze Sätze. Sagt, was ist und was als Nächstes kommt. Kein Trainer-Gebrüll, keine Schuldgefühle nach Pausen, keine Gedankenstriche in der Oberfläche.

## Accessibility

WCAG AA für Text, Bedienung mit Tastatur und Screenreader, `prefers-reduced-motion`, `prefers-reduced-transparency` und `prefers-contrast` werden beachtet. Heiß und kalt stehen nie nur als Farbe da, immer mit Zahl oder Wort.
