"""Erzeugt „workwithba Hand“: eine dünnere Fassung von Patrick Hand (OFL, Patrick Wagesreiter).
Die Umrisse werden um d Einheiten (von 1000) nach innen versetzt, Hinting wird entfernt.
Nach OFL braucht die veränderte Schrift einen eigenen Namen; Lizenz: brand/fonts/OFL-PatrickHand.txt.
Aufruf: python3 tools/schrift_verduennen.py PatrickHand-Regular.ttf brand/fonts/workwithbaHand-Regular.woff 14
(PatrickHand-Regular.ttf aus github.com/google/fonts, Ordner ofl/patrickhand)"""
import sys, math
from fontTools.ttLib import TTFont
src, dst, d = sys.argv[1], sys.argv[2], float(sys.argv[3])
f = TTFont(src); glyf = f['glyf']
print('upm', f['head'].unitsPerEm)
for name in f.getGlyphOrder():
    g = glyf[name]
    if g.isComposite() or g.numberOfContours <= 0: continue
    coords = g.coordinates; ends = g.endPtsOfContours; start = 0; new = list(coords)
    for e in ends:
        pts = [coords[i] for i in range(start, e + 1)]; n = len(pts)
        for k in range(n):
            px, py = pts[k - 1]; cx, cy = pts[k]; nx, ny = pts[(k + 1) % n]
            # Normalen der beiden angrenzenden Kanten (rechts der Laufrichtung = Füllseite)
            def nrm(ax, ay, bx, by):
                dx, dy = bx - ax, by - ay; l = math.hypot(dx, dy) or 1
                return dy / l, -dx / l
            n1 = nrm(px, py, cx, cy); n2 = nrm(cx, cy, nx, ny)
            bx, by = n1[0] + n2[0], n1[1] + n2[1]; bl = math.hypot(bx, by)
            if bl < 1e-6: bx, by = n1
            else:
                bx, by = bx / bl, by / bl
                cosh = max(0.5, bx * n1[0] + by * n1[1])  # Gehrungsgrenze
                bx, by = bx / cosh, by / cosh
            new[start + k] = (round(cx + d * bx), round(cy + d * by))
        start = e + 1
    g.coordinates[:] = new
    g.recalcBounds(glyf)
# eigener Name (OFL: Reserved Font Name nicht verwenden)
for rec in f['name'].names:
    if rec.nameID in (1, 3, 4, 6, 16):
        s = rec.toUnicode()
        s = s.replace('Patrick Hand', 'workwithba Hand').replace('PatrickHand', 'workwithbaHand')
        rec.string = s
# Hinting passt nicht mehr zu den neuen Umrissen -> entfernen
for t in ('fpgm', 'prep', 'cvt ', 'hdmx', 'LTSH', 'VDMX'):
    if t in f: del f[t]
for name in f.getGlyphOrder():
    g = glyf[name]
    if hasattr(g, 'program'): g.program = __import__('fontTools.ttLib.tables.ttProgram', fromlist=['Program']).Program(); g.program.fromBytecode(b'')
f.flavor = 'woff'
f.save(dst)
