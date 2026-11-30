# Projekt „workwithba“ – Lernpfade Otto-Hahn-Gymnasium Nagold

Interaktive Lernpfade (je eine HTML-Datei, alles inline) für das Otto-Hahn-Gymnasium Nagold (Gymnasium BW).
Erstes Fach: Französisch. Sprache der Seiten: Deutsch mit französischen Inhalten, du-Ansprache.
Cloudflare veröffentlicht automatisch von `main`: https://workwithba.party/ (Worker „workwithba“). Adressen ohne `.html`. QR-Codes und Links immer mit workwithba.party.
Aufbau: `README.md`.

## Gestaltung
- Design angelehnt an die französische Flagge: Bleu #000091, Weiß, Rouge #E1000F. Zentral in `brand/brand.css`, keine eigenen Grundfarben in den Seiten.
- Jede Seite: im `<head>` `<script src="/brand/theme.js"></script>` (ohne defer) und `<script src="/brand/qr.js" defer></script>` (QR-Code oben rechts zur eigenen Adresse; nicht auf der 404-Seite), nach dem `<style>`-Block `<link rel="stylesheet" href="/brand/brand.css">`, oben `<div class="tricolore" aria-hidden="true"></div>`.
- Farben in Seiten mit `light-dark(hell,dunkel)` bzw. den Variablen aus brand.css.
- Keine externen Dienste (keine Google Fonts, kein CDN, kein Tracking). Neue Dienste nur nach Ergänzung in `impressum.html`.
- Im Fuß jeder Seite: `<p class="rechtl"><a href="/impressum">Impressum · Datenschutz</a></p>`.
- Startseite: zwei große Kategorien in `RUBRIKEN` (VKL, Französisch). Neuer Lernpfad: Eintrag in `KURSE` in `index.html` mit passender `rubrik`, README-Liste ergänzen.

## Didaktik
- Phasen: Einstieg/Wiederholen → Entdecken → Festhalten (Heftaufschrieb mit Musterlösung) → Üben (★/★★/★★★, Tipps, Lösungen).
- Antwortreihenfolge nie fest; Prüf-Logik über Werte, nicht über Positionen.
- Französisch: Vokabeln mit Artikel, Aussprachehilfen, typische Fehler als Rückmeldung.
- Fortschritt nur im Browser (localStorage), keine Datenerhebung, keine echten Schülernamen.

## Prüfen und Veröffentlichen
- Lokal mit `python3 -m http.server` prüfen: keine JS-Fehler, Desktop 1280 px und Handy 390 px ohne seitliches Scrollen.
- Alle Änderungen nach der Prüfung automatisch auf `main` committen und pushen, ohne vorher nachzufragen; danach Live-Adresse prüfen.
