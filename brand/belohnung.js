// Belohnungen sammeln: Baguettes bzw. Croissants (Français), Brezeln (VKL) oder Kerzen (Reli).
// Einbinden im <head>: <script src="/brand/belohnung.js"></script> (ohne defer, vor dem Seitenskript).
//
// Belohnung.start({ art: 'baguette' | 'croissant' | 'brezel' | 'kerze', name: 'eindeutiger-name', gruppen: { stationId: maxPunkte, … } })
// Belohnung.punkte(wert, fehler, loesungGesehen)  → Punkte für eine Aufgabe:
//     erster Versuch richtig = wert · nach einem Fehler = halber Wert (abgerundet) · sonst bzw. mit Lösung = 0
// Belohnung.gutschrift(gruppe, schluessel, punkte) → bestes Ergebnis je Aufgabe wird gespeichert;
//     je Gruppe höchstens deren Maximum (bei zufällig gezogenen Aufgaben kann man so „auffüllen“).
// Belohnung.bilanz()   → Abschlusskarte: gesammelt von möglich.
// Belohnung.loeschen() → alles zurücksetzen.
// Fortschritt nur im Browser (localStorage), keine Datenerhebung.
(function () {
  'use strict';
  var TEXT = {
    baguette: { zeichen: '🥖', eins: 'baguette', viele: 'baguettes', lang: 'fr',
      titel: function (h, m) { return 'Tu as collecté ' + h + ' ' + (h === 1 ? 'baguette' : 'baguettes') + ' sur ' + m + ' possibles !'; },
      ansporn: function (m, h) { return 'Dans ce parcours, tu peux collecter jusqu’à <b>' + m + ' baguettes</b> ! ' + (h ? 'Tu en as déjà ' + h + '. ' : '') + 'Plus l’exercice est difficile (★, ★★, ★★★), plus il y a de baguettes.'; },
      lob: ['Continue, chaque baguette compte ! 💪', 'Bien joué ! 👍', 'Bravo, quelle boulangerie ! 🎉', 'Parfait ! Tu es le roi / la reine de la baguette ! 👑'],
      regel: 'Bonne réponse du premier coup : toutes les baguettes. Après une erreur : la moitié. Avec la solution : aucune.',
      zu: 'Fermer', etikett: 'Baguettes collectées' },
    brezel: { zeichen: '🥨', eins: 'Brezel', viele: 'Brezeln', lang: 'de',
      titel: function (h, m) { return 'Du hast ' + h + ' von ' + m + ' Brezeln gesammelt!'; },
      ansporn: function (m, h) { return 'In diesem Lernpfad kannst du bis zu <b>' + m + ' Brezeln</b> sammeln! ' + (h ? 'Du hast schon ' + h + '. ' : '') + 'Je schwerer die Aufgabe (★, ★★, ★★★), desto mehr Brezeln gibt es.'; },
      lob: ['Weiter so – jede Brezel zählt! 💪', 'Gut gemacht! 👍', 'Super, eine ganze Bäckerei! 🎉', 'Perfekt! Alle Brezeln gesammelt! 👑'],
      regel: 'Beim ersten Versuch richtig: alle Brezeln. Nach einem Fehler: die Hälfte. Mit Lösung: keine.',
      zu: 'Schließen', etikett: 'Gesammelte Brezeln' },
    croissant: { zeichen: '🥐', eins: 'croissant', viele: 'croissants', lang: 'fr',
      titel: function (h, m) { return 'Tu as collecté ' + h + ' ' + (h === 1 ? 'croissant' : 'croissants') + ' sur ' + m + ' possibles !'; },
      ansporn: function (m, h) { return 'Dans ce jeu, tu peux collecter jusqu’à <b>' + m + ' croissants</b> ! ' + (h ? 'Tu en as déjà ' + h + '. ' : '') + 'Plus la tâche est difficile (★, ★★, ★★★), plus il y a de croissants.'; },
      lob: ['Continue, chaque croissant compte ! 💪', 'Bien joué ! 👍', 'Bravo, quel petit-déjeuner ! 🎉', 'Parfait ! Tu es le roi / la reine du croissant ! 👑'],
      regel: 'Bonne réponse du premier coup : tous les croissants. Après une erreur : la moitié. Avec la solution : aucun.',
      zu: 'Fermer', etikett: 'Croissants collectés' },
    kerze: { zeichen: '🕯️', eins: 'Kerze', viele: 'Kerzen', lang: 'de',
      titel: function (h, m) { return 'Du hast ' + h + ' von ' + m + ' Kerzen angezündet!'; },
      ansporn: function (m, h) { return 'In diesem Lernpfad kannst du bis zu <b>' + m + ' Kerzen</b> anzünden! ' + (h ? 'Du hast schon ' + h + '. ' : '') + 'Je schwerer die Aufgabe (★, ★★, ★★★), desto mehr Kerzen gibt es.'; },
      lob: ['Weiter so – jede Kerze zählt! 💪', 'Gut gemacht! 👍', 'Super, das leuchtet! ✨', 'Perfekt! Alle Kerzen brennen! 🌟'],
      regel: 'Beim ersten Versuch richtig: alle Kerzen. Nach einem Fehler: die Hälfte. Mit Lösung: keine.',
      zu: 'Schließen', etikett: 'Angezündete Kerzen' }
  };
  var cfg = null, daten = {}, t = TEXT.baguette, badge = null, zahl = null;

  function laden() { try { daten = JSON.parse(localStorage.getItem(cfg.schluessel) || '{}') || {}; } catch (e) { daten = {}; } }
  function speichern() { try { localStorage.setItem(cfg.schluessel, JSON.stringify(daten)); } catch (e) {} }
  function gruppeSumme(g) {
    var d = daten[g] || {}, s = 0;
    Object.keys(d).forEach(function (k) { s += d[k]; });
    return Math.min(s, cfg.gruppen[g] || 0);
  }
  function stand() {
    var hat = 0, max = 0;
    Object.keys(cfg.gruppen).forEach(function (g) { hat += gruppeSumme(g); max += cfg.gruppen[g]; });
    return { hat: hat, max: max };
  }

  function stil() {
    if (document.getElementById('belohnung-stil')) return;
    var s = document.createElement('style');
    s.id = 'belohnung-stil';
    s.textContent =
      '.belohnung{position:fixed;left:max(6px,env(safe-area-inset-left));top:max(6px,env(safe-area-inset-top));z-index:1100;display:flex;align-items:center;gap:.25rem;' +
      'padding:.15rem .55rem;border-radius:999px;background:#fff7cc;color:#2c3645;border:1px solid #f2b700;' +
      'box-shadow:0 2px 6px rgb(0 0 0 / .25);font:600 .8rem/1.2 var(--schrift,system-ui);cursor:pointer}' +
      '.belohnung .bz{font-size:1rem}' +
      '.belohnung.hupf{animation:bl-hupf .5s;transform-origin:left center}' +
      '@keyframes bl-hupf{30%{transform:scale(1.18) rotate(-4deg)}60%{transform:scale(.96)}}' +
      '.bl-plus{position:fixed;left:14px;top:34px;z-index:1101;font:700 1.15rem/1 var(--schrift,system-ui);color:#f2b700;' +
      'text-shadow:0 1px 2px rgb(0 0 0 / .45);pointer-events:none;animation:bl-flieg 1.1s ease-out forwards}' +
      '@keyframes bl-flieg{from{opacity:1;transform:translateY(0)}to{opacity:0;transform:translateY(24px)}}' +
      '.bl-schleier{position:fixed;inset:0;z-index:60;background:rgb(10 14 24 / .6);display:flex;align-items:center;justify-content:center;padding:16px}' +
      '.bl-karte{max-width:460px;width:100%;background:#fff7cc;color:#2c3645;border:2px solid #f2b700;border-radius:28px 36px 30px 24px;' +
      'padding:22px 24px;text-align:center;box-shadow:0 10px 40px rgb(0 0 0 / .4)}' +
      '.bl-karte h2{font-family:var(--hand,inherit);font-weight:400;font-size:1.7rem;margin:.2rem 0 .6rem;color:#2c3645}' +
      '.bl-karte .bl-reihe{font-size:1.9rem;letter-spacing:.1rem;line-height:1.3;word-break:break-all;margin:.4rem 0}' +
      '.bl-karte .bl-leer{opacity:.25;filter:grayscale(1)}' +
      '.bl-karte p{margin:.5rem 0}.bl-karte .bl-klein{font-size:.9rem;color:#5b6170}' +
      '.bl-karte button{margin-top:10px;font:inherit;padding:.5rem 1.2rem;border-radius:999px;border:0;background:#2c3645;color:#ffd600;cursor:pointer}' +
      '.bl-ansporn{display:flex;gap:12px;align-items:flex-start;margin:14px 0;padding:12px 16px;border-radius:16px 20px 18px 14px;' +
      'background:#fff7cc;color:#2c3645;border:1.5px solid #f2b700}' +
      '.bl-ansporn .uk{margin-top:.4rem}.bl-ansporn .bz{font-size:2rem;line-height:1}.bl-ansporn p{margin:.15rem 0;color:#2c3645}.bl-ansporn .bl-klein{font-size:.88rem;color:#5b6170}' +
      '@media (prefers-reduced-motion: reduce){.belohnung.hupf,.bl-plus{animation:none}.bl-plus{display:none}}' +
      '@media print{.belohnung,.bl-plus{display:none!important}}';
    document.head.appendChild(s);
  }
  function badgeBauen() {
    if (badge) return;
    badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'belohnung';
    badge.lang = t.lang;
    badge.title = t.regel;
    badge.innerHTML = '<span class="bz" aria-hidden="true">' + t.zeichen + '</span><span class="bl-zahl"></span>';
    zahl = badge.querySelector('.bl-zahl');
    badge.addEventListener('click', function () { B.bilanz(); });
    var hin = function () { document.body.appendChild(badge); malen(); };
    if (document.body) hin(); else document.addEventListener('DOMContentLoaded', hin);
  }
  function malen() {
    if (!zahl) return;
    var s = stand();
    zahl.textContent = s.hat + ' / ' + s.max;
    badge.setAttribute('aria-label', t.etikett + ': ' + s.hat + ' / ' + s.max);
  }

  var B = {
    start: function (o) {
      t = TEXT[o.art] || TEXT.baguette;
      cfg = { schluessel: 'wwb-belohnung-' + o.name, gruppen: o.gruppen || {} };
      laden(); stil(); badgeBauen(); malen();
    },
    punkte: function (wert, fehler, loesung) {
      if (loesung) return 0;
      if (!fehler) return wert;
      if (fehler === 1) return Math.floor(wert / 2);
      return 0;
    },
    gutschrift: function (gruppe, schluessel, punkte) {
      if (!cfg || !(gruppe in cfg.gruppen)) return 0;
      var vorher = gruppeSumme(gruppe);
      var d = daten[gruppe] || (daten[gruppe] = {});
      if ((d[schluessel] || 0) < punkte) { d[schluessel] = punkte; speichern(); }
      var neu = gruppeSumme(gruppe) - vorher;
      malen();
      if (neu > 0 && badge) {
        badge.classList.remove('hupf'); void badge.offsetWidth; badge.classList.add('hupf');
        var p = document.createElement('span');
        p.className = 'bl-plus'; p.setAttribute('aria-hidden', 'true');
        p.textContent = '+' + neu + ' ' + t.zeichen;
        (badge.parentNode || document.body).appendChild(p);
        setTimeout(function () { p.remove(); }, 1200);
      }
      return neu;
    },
    stand: function () { return cfg ? stand() : { hat: 0, max: 0 }; },
    bilanz: function () {
      if (!cfg) return;
      var s = stand(), anteil = s.max ? s.hat / s.max : 0;
      var stufe = anteil >= 1 ? 3 : anteil >= .75 ? 2 : anteil >= .4 ? 1 : 0;
      var zeigen = Math.min(s.max, 40), voll = s.max ? Math.round(zeigen * anteil) : 0;
      var alt = document.querySelector('.bl-schleier'); if (alt) alt.remove();
      var w = document.createElement('div');
      w.className = 'bl-schleier';
      w.lang = t.lang;
      w.innerHTML = '<div class="bl-karte" role="dialog" aria-modal="true" aria-labelledby="bl-titel">' +
        '<h2 id="bl-titel"></h2><div class="bl-reihe" aria-hidden="true"></div><p class="bl-lob"></p>' +
        '<p class="bl-klein"></p><button type="button"></button></div>';
      w.querySelector('h2').textContent = t.titel(s.hat, s.max);
      w.querySelector('.bl-reihe').innerHTML = new Array(voll + 1).join(t.zeichen) +
        '<span class="bl-leer">' + new Array(zeigen - voll + 1).join(t.zeichen) + '</span>';
      w.querySelector('.bl-lob').textContent = t.lob[stufe];
      w.querySelector('.bl-klein').textContent = t.regel;
      var zu = w.querySelector('button');
      zu.textContent = t.zu;
      var schliessen = function () { w.remove(); document.removeEventListener('keydown', esc); if (badge) badge.focus(); };
      var esc = function (e) { if (e.key === 'Escape') schliessen(); };
      zu.addEventListener('click', schliessen);
      w.addEventListener('click', function (e) { if (e.target === w) schliessen(); });
      document.addEventListener('keydown', esc);
      document.body.appendChild(w);
      zu.focus();
    },
    // Ansporn für den ersten Abschnitt: wie viele Baguettes/Brezeln möglich sind und wie gezählt wird
    // opt.uk: zusätzliche ukrainische Zeile (VKL A1.1) · opt.kurz: ohne Zählregel (z. B. in Spielen)
    hinweis: function (opt) {
      if (!cfg) return null;
      var s = stand(), d = document.createElement('div');
      d.className = 'bl-ansporn'; d.lang = t.lang;
      d.innerHTML = '<span class="bz" aria-hidden="true">' + t.zeichen + '</span><div><p>' + t.ansporn(s.max, s.hat) + '</p>' + (opt && opt.kurz ? '' : '<p class="bl-klein">' + t.regel + '</p>') +
        (opt && opt.uk ? '<p class="uk" lang="uk">Тут ти можеш зібрати до ' + s.max + ' брецелів (кренделів) 🥨. Правильно з першого разу – усі брецелі, після однієї помилки – половина, з підказкою – жодного.</p>' : '') +
        '</div>';
      return d;
    },
    // Zähler in ein anderes Element hängen (z. B. ins Spielfeld im Vollbild, damit er sichtbar bleibt)
    verankern: function (el) { if (badge && el && badge.parentNode !== el) el.appendChild(badge); },
    loeschen: function () { daten = {}; speichern(); malen(); }
  };
  window.Belohnung = B;
})();
