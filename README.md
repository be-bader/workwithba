# workwithba

Interaktive Lernpfade für Schülerinnen und Schüler am Otto-Hahn-Gymnasium Nagold – zuerst Französisch.
Veröffentlicht über den Cloudflare-Worker „workwithba“ unter https://workwithba.party/ (automatisch bei jedem Push auf `main`).
Regeln für neue Lernpfade: `CLAUDE.md`.

## Struktur

```
index.html          Startseite: drei große Kategorien (RUBRIKEN: VKL, Französisch, Reli), darunter aus KURSE Klassen, Themen, Kacheln und Suche
impressum.html      Impressum und Datenschutz (Link im Fuß jeder Seite)
404.html            Fehlerseite
brand/brand.css     gemeinsames Design (Trikolore: Bleu #000091, Weiß, Rouge #E1000F; hell/dunkel)
brand/theme.js      Hell/Dunkel-Umschaltung (nur im Browser gespeichert)
brand/vkl.js        VKL-Bausteine: Vorlesen (Sprachausgabe des Geräts), Mischen, Quiz-Ablauf, Speicher
brand/vkl.css       VKL-Design: Farbwelt Magenta–Rot–Orange, große Knöpfe, Bildkarten, Lesehilfen
brand/reli.css      Reli-Design: Farbwelt Orange–Gold, Stationen, Auswahlfragen, Merke- und Heftkästen
brand/lernpfad.css  Design für Lernpfade im Sprechblasen-Look der Startseite (français in Blau; Navigation, Merksatz, Übungen)
brand/sprechblasen.js  Hintergrund-Sprechblasen und handgezeichnete Umrisse („kritzeln“) für Startseite und Lernpfade
tools/lernpfad_anpassen.py  passt neue Atelier-Lernpfade an (Design, QR-Code, Impressum im Fuß)
tools/audio_erzeugen.py     erzeugt Audiodateien mit natürlicher Stimme (Piper, offline) für hörbasierte Lernpfade
brand/qr.js         QR-Code oben rechts auf jeder Seite (führt auf die Seite unter workwithba.party)
brand/belohnung.js  Baguettes (Français), Brezeln (VKL) bzw. Kerzen (Reli) sammeln: Zähler, Wertung, Abschlusskarte
brand/fonts/       workwithba Hand (dünnere Patrick Hand) und Comic Relief (OFL, selbst gehostet) – Handschrift für Überschriften (auf Apple-Geräten Noteworthy)
wrangler.jsonc      Cloudflare-Worker „workwithba“ (nur statische Dateien, kein Build)
.assetsignore       interne Dateien, die nicht ausgeliefert werden
Franzoesisch6/      Lernpfade Französisch Klasse 6 (je eine HTML-Datei)
Reli/7/             Religion Klasse 7: konfessionen.html (Warum gibt es verschiedene Konfessionen? – Kirchenbaum-Puzzle, Überblick, Schisma 1054), kirchenbaum.jpg (Bild dazu)
Franzoesisch/       Lernpfade Französisch, nach Stufe:
  KS1-2/            Kursstufe 1–2: objektpronomen.html (Les pronoms compléments, en et y), relativpronomen.html (Les pronoms relatifs), jeu-paris.html (Pixel-Spiel zur Wiederholung der Zeiten in Paris: Hauptquest + 5 Nebenquests inkl. Brücke mit Resten vom Nagolder Weihnachtsmarkt (Verkaufsgespräch ordnen, dann ist der Weg zum Eiffelturm frei), Marktstand mit Mengenangaben, Mohammad auf der Bank (Wochenende: passé composé und Futur), Grammatik-Helfer Maurice unter dem Eiffelturm (zeigt in den Aufgaben die Regel, dafür weniger Croissants), Katze, Croissants)
  10/               Klasse 10: objektpronomen.html (Les pronoms compléments, en et y), relativpronomen.html (Les pronoms relatifs), subjonctif-formes.html (Subjonctif: Bildung, Wiederholung), subjonctif-indicatif.html (Subjonctif oder Indicatif, B1), zeiten-verben.html (Wiederholung der Zeiten présent bis conditionnel passé, si-Sätze, Bedeutung wichtiger Verben, Heftaufschrieb), jeu-port-mignon.html (Pixel-Spiel zur Wiederholung: Hauptquest mit Lesetext zur Fête de la Musique + 2 Nebenquests)
VKL/                Lernpfade für die Vorbereitungsklasse, nach Niveau:
  Einstufung/       einstufungstest.html (Einstufungstest Deutsch A1.1 bis B1: sechs Bereiche gestaffelt, Abbruch-Regel, Auswertung für die Lehrkraft mit Niveau je Bereich, Lücken, passenden Lernpfaden, Schreibprobe und Gesprächsleitfaden)
  A1.1/             Einstieg (Niveau A1.1): buchstaben-lesen.html (Buchstaben-Kombinationen), verben-lesen.html (17 Verben, ich – du – er/sie), lebensmittel.html (Lebensmittel hören, schreiben, Sätze nachsprechen mit Aufnahme), konjugation-singular.html (gehen, machen, haben, arbeiten mit ich – du – er/sie/es: Endungen, Formen, Sätze, Geschichte), koerperteile.html (Körperteile wiederholen: Kopf, Bauch, Hals … Rücken mit Artikel, Singular und Plural; Figur mit markiertem Körperteil), personalpronomen-hoeren.html (alle Personalpronomen und Verbformen über das Hören, für Lernende, die noch kaum lesen; Audiodateien in audio/personalpronomen/, erzeugt mit tools/audio_erzeugen.py)
  A1/               Niveau A1
  A1.2/             Niveau A1.2: verben-praesens.html (12 neue Verben im Präsens mit allen Personen: Pronomen, Verbformen, Lückensätze, Lesetext, eigene Sätze ins Heft), perfekt-regelmaessig.html (Perfekt mit regelmäßigen Verben: haben + ge…t, einfache Sprache, nur Deutsch, Heftaufschrieb, Lückensätze, Sätze bauen, Lesetext, Abschlusstest), vokabeln-stadt-land.html (Wortschatz „Stadt und Land“ wiederholen, Übersetzung auf Englisch: hören, Bedeutung, der/die/das, Gegenteile, Wörter schreiben, Lückensätze, Abschlusstest, ca. 20 min)
  A2-B1/            Niveau A2 bis B1: wort-challenge.html (Synonyme, Ausbildung, Berufe), satzbau.html (Verbstellung in Haupt- und Nebensätzen), spiel-weihnachtsmarkt.html (Pixel-Spiel zur Wiederholung auf dem Weihnachtsmarkt: Einkaufen, Wintervokabular, Synonyme, Verb auf Platz 2; acht Aufgaben in beliebiger Reihenfolge, Rentier, Schneemann mit Karotte zum Benennen, Extra bei Emil: Schulwörter mit Artikel, 3 Easter Eggs, Brezeln)
  Rechtschreibung/   Rechtschreibung für deutsche Muttersprachler: das-dass.html (das oder dass? Ersatzprobe, Übungen, Heftaufschrieb)
```

Jedes Fach/jede Klasse bekommt einen eigenen Ordner. Die Adresse ist der Pfad ohne `.html`,
z. B. `/Franzoesisch6/bonjour`.

## Neuen Lernpfad hinzufügen

1. HTML-Datei in den passenden Ordner legen.
2. In `index.html` in `KURSE` (mit `rubrik`: `vkl` oder `franzoesisch`) unter `seiten` eintragen (`titel`, `text`, `datei` ohne `.html`).
3. Committen und pushen – Cloudflare veröffentlicht automatisch.

## Cloudflare einrichten (einmalig)

1. Im Cloudflare-Dashboard: Workers & Pages → Erstellen → Worker aus Git-Repository importieren → `be-bader/workwithba`.
2. Produktionszweig `main`, kein Build-Befehl, Deploy-Befehl `npx wrangler deploy`.
3. Nach dem Domainkauf: Worker → Einstellungen → Domains & Routen → eigene Domain hinzufügen.
