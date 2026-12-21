#!/usr/bin/env python3
"""Audiodateien (natürliche Stimme) für einen hörbasierten Lernpfad erzeugen.

Die Seite liefert mit ?texte die Liste aller Texte, die sie abspielen kann
(Funktion alleTexte() im Seitenskript, Dateiname = Sprache + Prüfsumme des Textes).
Dieses Skript ruft die Seite in Chrome (headless) auf, erzeugt fehlende Dateien mit
Piper (offline, https://github.com/OHF-Voice/piper1-gpl) und löscht nicht mehr benötigte.

Benötigt: pip install piper-tts · ffmpeg · google-chrome
Stimmen (von https://huggingface.co/rhasspy/piper-voices):
  de_DE-thorsten-high.onnx (+ .onnx.json)          Deutsch
  uk_UA-ukrainian_tts-medium.onnx (+ .onnx.json)   Ukrainisch (Sprecherin 0 = Lada)

Aufruf (im Hauptordner des Repos):
  python3 tools/audio_erzeugen.py VKL/A1.1/personalpronomen-hoeren.html --stimmen /pfad/zu/stimmen [--pruefen]

--pruefen (braucht pip install faster-whisper): jede Datei wird von einer Spracherkennung
nachgehört. Piper klingt bei jedem Durchgang etwas anders; erkennt die Spracherkennung den Text
nicht, werden bis zu 6 Fassungen erzeugt und die am besten verständliche behalten.
"""
import argparse, difflib, html, http.server, json, os, re, socketserver, subprocess, sys, tempfile, threading, wave
from functools import partial

DE_STIMME = 'de_DE-thorsten-high'
UK_STIMME = 'uk_UA-ukrainian_tts-medium'


def texte_holen(seite):
    class Leise(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = partial(Leise, directory=os.getcwd())
    with socketserver.TCPServer(('127.0.0.1', 0), handler) as srv:
        threading.Thread(target=srv.serve_forever, daemon=True).start()
        url = f'http://127.0.0.1:{srv.server_address[1]}/{seite}?texte'
        dom = subprocess.run(['google-chrome', '--headless=new', '--no-sandbox', '--disable-gpu',
                              '--autoplay-policy=no-user-gesture-required', '--mute-audio',
                              '--virtual-time-budget=5000', '--dump-dom', url],
                             capture_output=True, text=True, timeout=120).stdout
        srv.shutdown()
    m = re.search(r'<pre id="texte-json">(.*?)</pre>', dom, re.S)
    if not m:
        sys.exit('Keine Textliste gefunden – hat die Seite einen Fehler?')
    return json.loads(html.unescape(m.group(1)))


def uk_vorbereiten(t):
    t = t.lower().replace('«', '').replace('»', '').replace('„', '').replace('“', '')
    t = re.sub(r'\s+[–—-]\s+', ', ', t)
    return t


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('seite', help='z. B. VKL/A1.1/personalpronomen-hoeren.html')
    ap.add_argument('--stimmen', required=True, help='Ordner mit den Piper-Stimmen (.onnx)')
    ap.add_argument('--neu', action='store_true', help='alle Dateien neu erzeugen')
    ap.add_argument('--pruefen', action='store_true', help='mit Spracherkennung nachhören, beste Fassung behalten')
    a = ap.parse_args()

    from piper import PiperVoice, SynthesisConfig
    liste = texte_holen(a.seite)
    ordner = os.path.dirname(liste[0]['datei'].lstrip('/'))
    os.makedirs(ordner, exist_ok=True)
    stimmen = {'de': PiperVoice.load(os.path.join(a.stimmen, DE_STIMME + '.onnx')),
               'uk': PiperVoice.load(os.path.join(a.stimmen, UK_STIMME + '.onnx'))}
    # Varianten je Versuch: (length_scale, noise_scale, noise_w_scale)
    VARIANTEN = {
        'de_kurz': [(1.3, .4, .5), (1.25, .5, .6), (1.3, .33, .4), (1.2, .6, .7), (1.35, .45, .5), (1.25, .4, .4)],
        'de':      [(1.15, .667, .8), (1.15, .5, .6), (1.2, .6, .7), (1.1, .45, .6), (1.15, .55, .5), (1.2, .4, .6)],
        'uk':      [(1.05, .5, .6), (1.0, .667, .8), (1.1, .45, .6), (1.05, .6, .7), (1.0, .4, .5), (1.1, .55, .6)],
    }

    def config(art, k):
        ls, ns, nw = VARIANTEN[art][k]
        return SynthesisConfig(length_scale=ls, noise_scale=ns, noise_w_scale=nw, speaker_id=0 if art == 'uk' else None)

    hoerer = None
    if a.pruefen:
        import numpy as np
        from faster_whisper import WhisperModel
        modell = WhisperModel('small', device='cpu', compute_type='int8')

        def norm(t):
            return ' '.join(re.sub(r"[^\wäöüßа-яіїєґ' ]", ' ', t.lower().replace('-', ' ')).split())

        def hoerer(datei, lang, soll):
            roh = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', datei, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'],
                                 capture_output=True).stdout
            segs, _ = modell.transcribe(np.frombuffer(roh, np.float32), language=lang, beam_size=5)
            ist = ''.join(x.text for x in segs)
            return difflib.SequenceMatcher(None, norm(soll), norm(ist)).ratio(), ist.strip()

    def mp3(wav, ziel, vorne=120):
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', wav, '-af', f'adelay={vorne},apad=pad_dur=0.12',
                        '-ac', '1', '-ar', '22050', '-codec:a', 'libmp3lame', '-q:a', '5', ziel], check=True)

    neu = 0
    unsicher = []
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, 't.wav')
        for e in liste:
            ziel = e['datei'].lstrip('/')
            if os.path.exists(ziel) and not a.neu:
                continue
            text = e['text']
            if e['lang'] == 'uk':
                text = uk_vorbereiten(text)
                if re.search(r'\d', text):
                    print('Achtung, Ziffern im ukrainischen Text (werden nicht gesprochen):', text)
            elif not re.search(r'[.!?]$', text):
                text += '.'
            art = 'uk' if e['lang'] == 'uk' else ('de' if len(text.split()) > 2 else 'de_kurz')
            beste = None
            for k in range(len(VARIANTEN[art]) if hoerer else 1):
                kandidat = os.path.join(tmp, f'k{k}.mp3')
                with wave.open(wav, 'wb') as w:
                    stimmen[e['lang']].synthesize_wav(text, w, syn_config=config(art, k))
                mp3(wav, kandidat)
                if not hoerer:
                    beste = (1, kandidat, ''); break
                wert, gehoert = hoerer(kandidat, e['lang'], e['text'])
                if not beste or wert > beste[0]:
                    beste = (wert, kandidat, gehoert)
                if wert >= .999:
                    break
            os.replace(beste[1], ziel)
            if hoerer and beste[0] < .999:
                unsicher.append(f"{os.path.basename(ziel)}\t{e['text']!r} → gehört: {beste[2]!r} ({beste[0]:.2f})")
            neu += 1
        stille = os.path.join(ordner, 'stille.mp3')
        if not os.path.exists(stille):
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=22050:cl=mono',
                            '-t', '0.2', '-codec:a', 'libmp3lame', '-q:a', '9', stille], check=True)
    gebraucht = {os.path.basename(e['datei']) for e in liste} | {'stille.mp3', 'texte.json'}
    weg = [f for f in os.listdir(ordner) if f.endswith('.mp3') and f not in gebraucht]
    for f in weg:
        os.remove(os.path.join(ordner, f))
    # Übersicht Datei → Text (zum Nachschauen, wird nicht von der Seite gebraucht)
    with open(os.path.join(ordner, 'texte.json'), 'w', encoding='utf-8') as f:
        json.dump({os.path.basename(e['datei']): e['text'] for e in liste}, f, ensure_ascii=False, indent=0, sort_keys=True)
    if unsicher:
        print('Nicht sicher erkannt (bitte anhören):')
        print('\n'.join(unsicher))
    print(f'{len(liste)} Texte, {neu} neu erzeugt, {len(weg)} gelöscht → {ordner}')


if __name__ == '__main__':
    main()
