# Projekt „workwithba“ – Lernpfade Otto-Hahn-Gymnasium Nagold

Interaktive Lernpfade (je eine HTML-Datei, alles inline) für das Otto-Hahn-Gymnasium Nagold (Gymnasium BW).
Erstes Fach: Französisch. Sprache der Seiten: Deutsch mit französischen Inhalten, du-Ansprache.
Cloudflare veröffentlicht automatisch von `main`: https://workwithba.party/ (Worker „workwithba“). Adressen ohne `.html`. QR-Codes und Links immer mit workwithba.party.
Aufbau: `README.md`.

## Gestaltung
- Design angelehnt an die französische Flagge: Bleu #000091, Weiß, Rouge #E1000F. Zentral in `brand/brand.css`, keine eigenen Grundfarben in den Seiten.
- Jede Seite: im `<head>` `<script src="/brand/theme.js"></script>` (ohne defer) und `<script src="/brand/qr.js" defer></script>` (QR-Code oben rechts zur eigenen Adresse; nicht auf der 404-Seite), auf Startseite und Lernpfaden zusätzlich `<script src="/brand/sprechblasen.js" defer></script>` (Hintergrund-Blasen und gezeichnete Umrisse), nach dem `<style>`-Block `<link rel="stylesheet" href="/brand/brand.css">`, oben `<div class="tricolore" aria-hidden="true"></div>` (Ausnahme: Startseite ohne Trikolore-Leiste).
- Startseite im Sprechblasen-Stil mit einem Farbkonzept: Grund dunkles Blaugrau; français in Blautönen, vkl auf der Startseite in Magenta–Rot–Orange, reli in Orange–Gold, Gelb als Akzent (Kopf-Sprechblase hellgelb #fff7cc mit gelben Linien, Titel „workwithba“ dort im Blaugrau des Grundes). Hintergrund: gezeichnete Sprechblasen in diesen Farben. Kopf, Kategorien, Bereiche und Kacheln als handgezeichnete Sprechblasen (Skript „kritzeln“ in `brand/sprechblasen.js`, feine Doppellinie; Grundstile in brand.css). Nur die großen Überschriften (h1, h2) und die Texte in den Hintergrundblasen in Handschrift, alles andere in Aptos (`--hand`: Noteworthy auf Apple-Geräten, sonst die selbst gehostete, ähnliche „workwithba Hand“ aus `brand/fonts` (dünnere Fassung von Patrick Hand, OFL, erzeugt mit `tools/schrift_verduennen.py`; Überschriften nicht fett), damit Handy und Computer gleich aussehen; für Kyrillisch Comic Relief (OFL). Keine Windows-Handschriften wie Ink Free/Segoe Print). Kategorienamen klein (vkl, français, reli).
- Schrift: Aptos Light (Fließtext `font-weight: 300`, Überschriften 600), zentral über `--schrift` in brand.css. Aptos nicht als Datei einbinden (Lizenz) – sie greift, wo sie installiert ist, sonst Segoe UI / Systemschrift.
- Farben in Seiten mit `light-dark(hell,dunkel)` bzw. den Variablen aus brand.css.
- Keine externen Dienste (keine Google Fonts, kein CDN, kein Tracking). Neue Dienste nur nach Ergänzung in `impressum.html`.
- Im Fuß jeder Seite: `<p class="rechtl"><a href="/impressum">Impressum · Datenschutz</a></p>`.
- Lernpfade im gleichen Look wie die Startseite (`brand/lernpfad.css`): dunkles Blaugrau mit Hintergrund-Blasen, Kopf als hellgelbe Sprechblase (Titel in Handschrift), Inhaltsflächen (`main > article`, `.panel`, `.navgroup`) als gezeichnete Sprechblasen in der Fachfarbe. Französisch in Blautönen (Standard in lernpfad.css), VKL in Magenta–Rot–Orange (vkl.css), Reli in Orange–Gold (`brand/reli.css`, Muster: `Reli/7/konfessionen.html` mit Puzzle). Reli Klasse 7: Schüler 12–13 Jahre; je Stunde ein Thema (Konfessionen: zuerst Überblick und Schisma 1054, Reformation erst in späteren Stunden). Farbleiste oben (`.tricolore`) im Verlauf des Fachs (`--streifen`). Merksätze (`.rule`) mit gelbem Akzent.
- Startseite: drei große Kategorien in `RUBRIKEN` (VKL, Französisch, Reli). Reli in Orange (#d9661a, Verlauf Orange → Gold), Ordner `Reli/7` usw. Neuer Lernpfad: Eintrag in `KURSE` in `index.html` mit passender `rubrik`, README-Liste ergänzen.

## Didaktik
- Phasen: Einstieg/Wiederholen → Entdecken → Festhalten (Heftaufschrieb mit Musterlösung) → Üben (★/★★/★★★, Tipps, Lösungen).
- Antwortreihenfolge nie fest; Prüf-Logik über Werte, nicht über Positionen.
- Français: keine Prüf-Knöpfe je Lücke – alle Lücken einer Étape bzw. eines Abschnitts (Merksatz, Übungen) mit einem Knopf „Tout vérifier“ prüfen; leere Lücken zählen nicht als Versuch; Rückmeldung je Lücke; Enter springt zur nächsten Lücke; „Voir la solution“ nach zwei Fehlversuchen.
- Französisch: Vokabeln mit Artikel, Aussprachehilfen, typische Fehler als Rückmeldung.
- Französisch, Eingaben prüfen (Klasse 10): ç = c und alle Apostroph-Varianten (’ ‘ ` ´ ') gelten als gleich; Accents (é, è, ê, à, ù, î …) müssen stimmen. Groß-/Kleinschreibung und Satzzeichen am Ende egal.
- Fortschritt nur im Browser (localStorage), keine Datenerhebung, keine echten Schülernamen.
- Belohnungen in jedem Lernpfad: Français sammelt Baguettes 🥖, VKL Brezeln 🥨 (`brand/belohnung.js`, im `<head>` vor dem Seitenskript). Wert je Aufgabe nach Schwierigkeit (★ = 1, ★★ = 2, ★★★ = 3; Merksatz-Lücke 1, Test final 2–3). Erster Versuch richtig = voller Wert, nach einem Fehler die Hälfte (abgerundet), danach oder mit angezeigter Lösung 0. `Belohnung.start({art, name, gruppen})` mit dem Maximum je Station, `Belohnung.gutschrift(gruppe, schluessel, Belohnung.punkte(wert, fehler, loesung))`, am Ende `Belohnung.bilanz()` (gesammelt von möglich). Zähler klein oben links in der Ecke. Im ersten Abschnitt jedes Lernpfads `Belohnung.hinweis()` als Ansporn (wie viele möglich sind und wie gezählt wird). Bei VKL-Quiz reicht `belohnung: {gruppe, wert}` in `VKL.quiz`. Reli ohne Belohnungen (Wunsch der Lehrkraft; Art „kerze“ steht in belohnung.js bereit, falls später gewünscht).

- Spiele (Pixel-Abenteuer, Muster `Franzoesisch/10/jeu-port-mignon.html`): Canvas 320 × 180 mit 16-px-Kacheln, eigene Pixelgrafik im Code, Steuerung Pfeile/WASD + Leertaste/E, auf Tablet Steuerkreuz + A. Eine Hauptquest (Stationen nacheinander freigeschaltet) und 1–2 Nebenquests. Aufgabentypen gemischt (Auswahl, Lücken, Satz bauen, Zuordnen, freie Antwort mit Mustern), Smalltalk-Dialoge, Antworten auf Französisch. Baguettes über belohnung.js, Aide-mémoire auf Deutsch. Personen frei erfunden. Spiele mit Passwort sperren (nur SHA-256-Hash mit Präfix im Code, Freischaltung im Browser gespeichert, `noindex`); Passwörter der Spiele (Port-Mignon, Paris) kennt die Lehrkraft. Kursstufen-Spiel `Franzoesisch/KS1-2/jeu-paris.html`: Zeiten-Wiederholung, Croissants 🥐 statt Baguettes (Art „croissant“ in belohnung.js).

## VKL (Vorbereitungsklasse) – Niveaustufen
Ordner `VKL/A1.1`, `VKL/A1`, `VKL/A2-B1`. Viele Lernende sprechen Ukrainisch. Maßstab sind die bisherigen Unterrichtsmaterialien der Lehrkraft:
- **A1.1** (Einstieg, auch Alphabetisierung): Bilder/Emojis, Vorlesen per Sprachausgabe (`speechSynthesis`, `de-DE`, langsam), ukrainische Übersetzung zu jedem Wort. Kurze Alltagsverben und -wörter, nur ich – du – er/sie, Sätze aus 2–3 Wörtern. Lautgruppen lesen (ei, sch, ch, au, ie, eu, sp, st …). Nur Auswahlaufgaben mit großen Knöpfen, kein freies Schreiben.
- **A1**: Präsens mit allen Personen (auch wir/ihr/sie Plural), sein/haben, Modalverben, Vokalwechsel (nimmst, isst). Nomen → Pronomen, Singular/Plural. Lückensätze mit eingetippter Form, kurze Lesetexte mit Verständnisfragen, erste eigene Sätze. Hilfen auf Deutsch und Ukrainisch.
- **A2–B1**: einsprachig Deutsch, keine Übersetzungshilfen. Wortschatz im Kontext (Synonyme und Bedeutungsnuancen), Themen Schule, Alltag, Ausbildung und Berufe, Berufsorientierung. Längere Aufgabensätze und Lesetexte.
- Farbwelt VKL: Magenta–Rot–Orange wie die Kategorie vkl auf der Startseite (Magenta #be185d, Himbeer #e11d48, Orange #f97316, Sonnengelb #fbbf24), zentral in `brand/vkl.css`; falsche Antworten bleiben rot, richtige grün.
- Technik: `brand/vkl.js` (Vorlesen, Mischen, Quiz mit Wiederholung bei Fehlern, Speicher) und `brand/vkl.css` nach `lernpfad.css` einbinden; Muster: `VKL/A1.1/buchstaben-lesen.html`, `VKL/A1.1/verben-lesen.html`.
- In VKL-Lernpfaden keine echten Namen von Lernenden (Beispielpersonen frei erfinden), keine Namensabfrage und kein Ergebnis-Export mit Namen; Fortschritt nur im Browser.

## Prüfen und Veröffentlichen
- Lokal mit `python3 -m http.server` prüfen: keine JS-Fehler, Desktop 1280 px und Handy 390 px ohne seitliches Scrollen.
- Alle Änderungen nach der Prüfung automatisch auf `main` committen und pushen, ohne vorher nachzufragen; danach Live-Adresse prüfen.
