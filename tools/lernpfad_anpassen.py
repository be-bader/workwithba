"""Passt Lernpfade im „Atelier“-Aufbau an das Seiten-Design an:
eigener <style>-Block -> brand.css + lernpfad.css, Trikolore, Kopf mit QR-Code, Fuß mit Impressum.
Aufruf: python3 tools/lernpfad_anpassen.py <datei.html> ...  (mehrfach ausführbar)"""
import re, sys

KOPF = ('<script src="/brand/theme.js"></script><script src="/brand/qr.js" defer></script><script src="/brand/sprechblasen.js" defer></script>'
        '<link rel="stylesheet" href="/brand/brand.css"><link rel="stylesheet" href="/brand/lernpfad.css">')
FUSS = ('<footer><div class="wrap"><p>Ta progression est enregistrée uniquement dans ton navigateur.</p>'
        '<p class="rechtl"><a href="/impressum" lang="de">Impressum · Datenschutz</a></p></div></footer>')

for pfad in sys.argv[1:]:
    s = open(pfad, encoding='utf-8').read()
    if 'lernpfad.css' in s:
        print('schon angepasst:', pfad); continue
    s, n = re.subn(r'<style>.*?</style>', KOPF, s, count=1, flags=re.S); assert n == 1
    m = re.search(r'<header>(.*?)<h1>(.*?)</h1>(.*?)</header>', s, flags=re.S); assert m
    kopf = ('<div class="tricolore" aria-hidden="true"></div><header class="kopf lp"><div class="wrap">'
            '<p class="zurueck"><a href="/#franzoesisch">← Tous les parcours</a></p>'
            f'{m.group(1)}<h1>{m.group(2)}</h1><p class="unter">{m.group(3).strip()}</p></div></header>')
    s = s[:m.start()] + kopf + s[m.end():]
    s, n = re.subn(r'</main>', '</main>' + FUSS, s, count=1); assert n == 1
    open(pfad, 'w', encoding='utf-8').write(s)
    print('angepasst:', pfad)
