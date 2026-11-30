// QR-Code oben rechts auf jeder Seite: führt auf genau diese Seite unter https://workwithba.party.
// Ohne externe Dienste: der Code wird hier im Browser berechnet (Byte-Modus, Fehlerkorrektur M, Version 1–10).
// Einbinden im <head>: <script src="/brand/qr.js" defer></script>. Antippen vergrößert den Code (z. B. für den Beamer).
(function () {
  'use strict';
  var BASIS = 'https://workwithba.party';

  // ---------- QR-Encoder ----------
  var EC_PRO_BLOCK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
  var BLOECKE      = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
  var AUSRICHTUNG  = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
                      [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  function rohModule(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) { var n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  }
  function datenCodewoerter(v) { return Math.floor(rohModule(v) / 8) - EC_PRO_BLOCK[v] * BLOECKE[v]; }

  // Galois-Feld GF(256) für Reed-Solomon
  function gfMal(x, y) {
    var z = 0;
    for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; }
    return z & 0xFF;
  }
  function rsDivisor(grad) {
    var r = []; for (var i = 0; i < grad - 1; i++) r.push(0); r.push(1);
    var wurzel = 1;
    for (i = 0; i < grad; i++) {
      for (var j = 0; j < r.length; j++) { r[j] = gfMal(r[j], wurzel); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      wurzel = gfMal(wurzel, 0x02);
    }
    return r;
  }
  function rsRest(daten, divisor) {
    var r = divisor.map(function () { return 0; });
    daten.forEach(function (b) {
      var f = b ^ r.shift(); r.push(0);
      divisor.forEach(function (c, i) { r[i] ^= gfMal(c, f); });
    });
    return r;
  }

  function utf8(text) {
    var s = unescape(encodeURIComponent(text)), b = [];
    for (var i = 0; i < s.length; i++) b.push(s.charCodeAt(i));
    return b;
  }

  function erzeugen(text) {
    var bytes = utf8(text), v;
    for (v = 1; v <= 10; v++) {
      var laengenBits = v < 10 ? 8 : 16;
      if (4 + laengenBits + bytes.length * 8 <= datenCodewoerter(v) * 8) break;
    }
    if (v > 10) return null;

    // Bitstrom
    var bits = [];
    function an(wert, n) { for (var i = n - 1; i >= 0; i--) bits.push((wert >>> i) & 1); }
    an(4, 4); an(bytes.length, v < 10 ? 8 : 16);
    bytes.forEach(function (b) { an(b, 8); });
    var kap = datenCodewoerter(v) * 8;
    an(0, Math.min(4, kap - bits.length));
    an(0, (8 - bits.length % 8) % 8);
    for (var pad = 0xEC; bits.length < kap; pad ^= 0xEC ^ 0x11) an(pad, 8);
    var daten = [];
    for (var i = 0; i < bits.length; i += 8) {
      var b = 0; for (var k = 0; k < 8; k++) b = (b << 1) | bits[i + k]; daten.push(b);
    }

    // Blöcke + Fehlerkorrektur, verschränkt
    var anzahl = BLOECKE[v], ecLen = EC_PRO_BLOCK[v], roh = Math.floor(rohModule(v) / 8);
    var kurze = anzahl - roh % anzahl, kurzLen = Math.floor(roh / anzahl);
    var divisor = rsDivisor(ecLen), bloecke = [];
    for (i = 0, k = 0; i < anzahl; i++) {
      var dat = daten.slice(k, k + kurzLen - ecLen + (i < kurze ? 0 : 1));
      k += dat.length;
      var ec = rsRest(dat, divisor);
      if (i < kurze) dat.push(0);
      bloecke.push(dat.concat(ec));
    }
    var alle = [];
    for (i = 0; i < bloecke[0].length; i++) {
      bloecke.forEach(function (bl, j) { if (i !== kurzLen - ecLen || j >= kurze) alle.push(bl[i]); });
    }

    // Matrix
    var n = v * 4 + 17, m = [], fest = [];
    for (i = 0; i < n; i++) { m.push(new Array(n).fill(false)); fest.push(new Array(n).fill(false)); }
    function setze(x, y, w) { m[y][x] = w; fest[y][x] = true; }

    for (i = 0; i < n; i++) { setze(6, i, i % 2 === 0); setze(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (p) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), x = p[0] + dx, y = p[1] + dy;
        if (x >= 0 && x < n && y >= 0 && y < n) setze(x, y, d !== 2 && d !== 4);
      }
    });
    var pos = AUSRICHTUNG[v], np = pos.length;
    for (i = 0; i < np; i++) for (var j = 0; j < np; j++) {
      if ((i === 0 && j === 0) || (i === 0 && j === np - 1) || (i === np - 1 && j === 0)) continue;
      for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++)
        setze(pos[i] + dx, pos[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    function formatBits(maske) {
      var d = (0 << 3) | maske, r = d; // Fehlerkorrektur M = 00
      for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var b = ((d << 10) | r) ^ 0x5412;
      for (i = 0; i <= 5; i++) setze(8, i, ((b >>> i) & 1) === 1);
      setze(8, 7, ((b >>> 6) & 1) === 1); setze(8, 8, ((b >>> 7) & 1) === 1); setze(7, 8, ((b >>> 8) & 1) === 1);
      for (i = 9; i < 15; i++) setze(14 - i, 8, ((b >>> i) & 1) === 1);
      for (i = 0; i < 8; i++) setze(n - 1 - i, 8, ((b >>> i) & 1) === 1);
      for (i = 8; i < 15; i++) setze(8, n - 15 + i, ((b >>> i) & 1) === 1);
      setze(8, n - 8, true);
    }
    formatBits(0);
    if (v >= 7) {
      var r = v; for (i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      var vb = (v << 12) | r;
      for (i = 0; i < 18; i++) {
        var bit = ((vb >>> i) & 1) === 1, a = n - 11 + i % 3, c = Math.floor(i / 3);
        setze(a, c, bit); setze(c, a, bit);
      }
    }

    // Daten im Zickzack eintragen
    var idx = 0;
    for (var rechts = n - 1; rechts >= 1; rechts -= 2) {
      if (rechts === 6) rechts = 5;
      for (var vert = 0; vert < n; vert++) for (j = 0; j < 2; j++) {
        var x = rechts - j, hoch = ((rechts + 1) & 2) === 0, y = hoch ? n - 1 - vert : vert;
        if (!fest[y][x] && idx < alle.length * 8) { m[y][x] = ((alle[idx >>> 3] >>> (7 - (idx & 7))) & 1) === 1; idx++; }
      }
    }

    function maskieren(mk) {
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        if (fest[y][x]) continue;
        var inv;
        switch (mk) {
          case 0: inv = (x + y) % 2 === 0; break;
          case 1: inv = y % 2 === 0; break;
          case 2: inv = x % 3 === 0; break;
          case 3: inv = (x + y) % 3 === 0; break;
          case 4: inv = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: inv = x * y % 2 + x * y % 3 === 0; break;
          case 6: inv = (x * y % 2 + x * y % 3) % 2 === 0; break;
          default: inv = ((x + y) % 2 + x * y % 3) % 2 === 0;
        }
        if (inv) m[y][x] = !m[y][x];
      }
    }
    function strafe() {
      var s = 0, x, y, dunkel = 0;
      function zeile(get) {
        var p = 0;
        for (var a = 0; a < n; a++) {
          var lauf = 1;
          while (a + 1 < n && get(a + 1) === get(a)) { lauf++; a++; }
          if (lauf >= 5) p += lauf - 2;
        }
        for (a = 0; a + 10 < n + 4; a++) {
          var muster = [1, 0, 1, 1, 1, 0, 1], ok = true;
          for (var q = 0; q < 7; q++) if ((a + q < n ? get(a + q) : false) !== (muster[q] === 1)) { ok = false; break; }
          if (!ok) continue;
          var vor = true, nach = true;
          for (q = 1; q <= 4; q++) { if (a - q >= 0 && get(a - q)) vor = false; if (a + 6 + q < n && get(a + 6 + q)) nach = false; }
          if (vor || nach) p += 40;
        }
        return p;
      }
      for (y = 0; y < n; y++) s += zeile(function (a) { return m[y][a]; });
      for (x = 0; x < n; x++) s += zeile(function (a) { return m[a][x]; });
      for (y = 0; y < n - 1; y++) for (x = 0; x < n - 1; x++) {
        var c = m[y][x];
        if (c === m[y][x + 1] && c === m[y + 1][x] && c === m[y + 1][x + 1]) s += 3;
      }
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) if (m[y][x]) dunkel++;
      s += Math.floor(Math.abs(dunkel * 20 - n * n * 10) / (n * n)) * 10;
      return s;
    }
    var beste = 0, min = Infinity;
    for (var mk = 0; mk < 8; mk++) {
      maskieren(mk); formatBits(mk);
      var p = strafe(); if (p < min) { min = p; beste = mk; }
      maskieren(mk);
    }
    maskieren(beste); formatBits(beste);
    return m;
  }

  function svg(m, titel) {
    var n = m.length, rand = 4, g = n + 2 * rand, pfad = '';
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++)
      if (m[y][x]) pfad += 'M' + (x + rand) + ' ' + (y + rand) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + g + ' ' + g + '" shape-rendering="crispEdges" role="img" aria-label="' + titel + '">' +
      '<rect width="' + g + '" height="' + g + '" fill="#fff"/><path d="' + pfad + '" fill="#000"/></svg>';
  }

  // ---------- Adresse dieser Seite ----------
  function adresse() {
    var p = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
    return BASIS + (p || '/');
  }
  window.wwbQr = { erzeugen: erzeugen, svg: svg, adresse: adresse };

  // ---------- Einbauen ----------
  function einbauen() {
    if (document.querySelector('.qr-ecke')) return;
    var url = adresse(), m = erzeugen(url);
    if (!m) return;
    var kurz = url.replace(/^https:\/\//, '');
    var bild = svg(m, 'QR-Code zu ' + kurz);

    var knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'qr-ecke';
    knopf.title = 'QR-Code zu dieser Seite – antippen zum Vergrößern';
    knopf.setAttribute('aria-label', 'QR-Code zu dieser Seite vergrößern');
    knopf.innerHTML = bild;

    var gross = document.createElement('div');
    gross.className = 'qr-gross';
    gross.hidden = true;
    gross.setAttribute('role', 'dialog');
    gross.setAttribute('aria-modal', 'true');
    gross.setAttribute('aria-label', 'QR-Code zu dieser Seite');
    gross.innerHTML = '<div class="qr-karte">' + bild + '<p>' + kurz + '</p><button type="button">Schließen</button></div>';

    function zu() { gross.hidden = true; knopf.focus(); }
    knopf.addEventListener('click', function () { gross.hidden = false; gross.querySelector('button').focus(); });
    gross.addEventListener('click', function (e) { if (e.target === gross || e.target.tagName === 'BUTTON') zu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !gross.hidden) zu(); });

    var ziel = document.querySelector('header.kopf .wrap') || document.querySelector('header') || document.body;
    ziel.insertBefore(knopf, ziel.firstChild);
    document.body.appendChild(gross);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', einbauen);
  else einbauen();
})();
