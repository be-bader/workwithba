// Gemeinsame Bausteine für VKL-Lernpfade (Deutsch als Zweitsprache).
// Einbinden im <head> nach theme.js: <script src="/brand/vkl.js"></script>
// Stellt window.VKL bereit: Vorlesen, Mischen, Speicher, Elemente bauen, Quiz-Ablauf.
(function () {
  'use strict';
  var V = {};

  // ---------- Vorlesen (Sprachausgabe des Geräts, keine externen Dienste) ----------
  V.kannSprechen = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  var stimme = null;
  function stimmeWaehlen() {
    if (!V.kannSprechen) return;
    var alle = speechSynthesis.getVoices() || [];
    stimme = alle.find(function (s) { return /^de[-_]DE/i.test(s.lang); }) ||
             alle.find(function (s) { return /^de/i.test(s.lang); }) || null;
  }
  if (V.kannSprechen) {
    stimmeWaehlen();
    if ('onvoiceschanged' in speechSynthesis) speechSynthesis.onvoiceschanged = stimmeWaehlen;
  }
  V.sprechen = function (text, tempo) {
    if (!V.kannSprechen || !text) return false;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'de-DE';
      if (stimme) u.voice = stimme;
      u.rate = tempo || 0.72;
      speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  };

  // Vorlesen in einer anderen Sprache (z. B. Ukrainisch für Erklärungen), Stimme des Geräts.
  // V.sprechenIn('Привіт', 'uk-UA') → true, wenn das Gerät eine passende Stimme kennt.
  V.stimmeFuer = function (lang) {
    if (!V.kannSprechen) return null;
    var kurz = lang.slice(0, 2).toLowerCase(), alle = speechSynthesis.getVoices() || [];
    return alle.find(function (s) { return s.lang && s.lang.replace('_', '-').toLowerCase() === lang.toLowerCase(); }) ||
           alle.find(function (s) { return s.lang && s.lang.slice(0, 2).toLowerCase() === kurz; }) || null;
  };
  V.sprechenIn = function (text, lang, tempo) {
    if (!V.kannSprechen || !text) return false;
    var st = V.stimmeFuer(lang);
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = lang;
      if (st) u.voice = st;
      u.rate = tempo || 0.9;
      speechSynthesis.speak(u);
    } catch (e) { return false; }
    return !!st;
  };
  // Knopf „🔊 Слухати“ für ukrainische Erklärungen. Fehlt die ukrainische Stimme, erscheint ein Hinweis.
  V.hoerKnopfUk = function (text) {
    if (!V.kannSprechen) return null;
    var hinweis = V.el('span', { class: 'hinweis-ton', style: 'display:block', 'aria-live': 'polite' });
    var knopf = V.el('button', { type: 'button', class: 'hoeren', lang: 'uk', 'aria-label': 'Послухати пояснення українською',
      onclick: function () {
        var ok = V.sprechenIn(text, 'uk-UA');
        hinweis.textContent = ok ? '' : ' Auf diesem Gerät gibt es vielleicht keine ukrainische Stimme. · На цьому пристрої, можливо, немає українського голосу.';
      } }, '🔊 Слухати українською');
    var stopp = V.el('button', { type: 'button', class: 'hoeren', lang: 'uk', onclick: function () { speechSynthesis.cancel(); } }, '⏹ Стоп');
    return V.el('span', { class: 'uk-hoeren' }, knopf, ' ', stopp, hinweis);
  };

  // ---------- Hilfen ----------
  V.mischen = function (liste) {
    var a = liste.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  V.zufall = function (liste) { return liste[Math.floor(Math.random() * liste.length)]; };

  // el('button', {class: 'x', onclick: fn}, 'Text', kindElement)
  V.el = function (tag, attr) {
    var e = document.createElement(tag);
    if (attr) Object.keys(attr).forEach(function (k) {
      var w = attr[k];
      if (w === null || w === undefined || w === false) return;
      if (k === 'class') e.className = w;
      else if (k === 'html') e.innerHTML = w;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), w);
      else e.setAttribute(k, w === true ? '' : w);
    });
    for (var i = 2; i < arguments.length; i++) {
      var kind = arguments[i];
      if (kind === null || kind === undefined || kind === false) continue;
      e.append(kind instanceof Node ? kind : document.createTextNode(String(kind)));
    }
    return e;
  };

  // Knopf „🔊 Anhören“. Ohne Sprachausgabe wird er nicht angezeigt.
  V.hoerKnopf = function (text, beschriftung) {
    if (!V.kannSprechen) return null;
    return V.el('button', {
      type: 'button', class: 'hoeren',
      'aria-label': (beschriftung || 'Anhören') + ': ' + text,
      onclick: function () { V.sprechen(text); }
    }, '🔊 ' + (beschriftung || 'Anhören'));
  };

  // Fortschritt nur im Browser (localStorage), ohne personenbezogene Daten.
  V.speicher = function (name) {
    var schluessel = 'wwb-' + name, daten = {};
    try { daten = JSON.parse(localStorage.getItem(schluessel) || '{}') || {}; } catch (e) { daten = {}; }
    return {
      lesen: function (k, standard) { return k in daten ? daten[k] : standard; },
      schreiben: function (k, w) {
        daten[k] = w;
        try { localStorage.setItem(schluessel, JSON.stringify(daten)); } catch (e) {}
      },
      loeschen: function () {
        daten = {};
        try { localStorage.removeItem(schluessel); } catch (e) {}
      }
    };
  };

  // Wort mit hervorgehobener Buchstabengruppe, z. B. markieren('Schule', 'sch')
  V.markieren = function (wort, gruppe, klasse) {
    var span = V.el('span', { class: 'wort' });
    var i = gruppe ? wort.toLowerCase().indexOf(gruppe.toLowerCase()) : -1;
    if (i < 0) { span.textContent = wort; return span; }
    span.append(wort.slice(0, i),
      V.el('mark', { class: klasse || 'lg' }, wort.slice(i, i + gruppe.length)),
      wort.slice(i + gruppe.length));
    return span;
  };

  // ---------- Quiz-Ablauf ----------
  // V.quiz(ziel, {
  //   aufgaben: [{ frage: Node|String, vorlesen: 'Text', antworten: [{ text, wert, bild:true, aria }],
  //                richtig: wert, loesung: 'Text, der nach der Antwort vorgelesen/angezeigt wird' }],
  //   ende: function (ersterVersuch, anzahl) {},
  //   belohnung: { gruppe: 's3', wert: 2 }   // optional: Brezeln sammeln (brand/belohnung.js)
  // })
  // Falsche Antwort: Knopf wird rot und gesperrt, man versucht es noch einmal.
  // Gezählt werden nur Aufgaben, die beim ersten Versuch richtig sind.
  V.quiz = function (ziel, opt) {
    var aufgaben = opt.aufgaben, nr = 0, punkte = 0;
    function zeigen() {
      ziel.replaceChildren();
      if (nr >= aufgaben.length) { opt.ende(punkte, aufgaben.length); return; }
      var a = aufgaben[nr], fehler = false, fehlerZahl = 0, fertig = false;
      var kopf = V.el('div', { class: 'quizkopf' },
        V.el('span', { class: 'tag' }, 'Aufgabe ' + (nr + 1) + ' von ' + aufgaben.length),
        V.el('span', { class: 'sterne', 'aria-label': punkte + ' Sterne' }, '⭐ ' + punkte));
      var balken = V.el('div', { class: 'balken', role: 'progressbar',
        'aria-valuemin': 0, 'aria-valuemax': aufgaben.length, 'aria-valuenow': nr },
        V.el('div', { style: 'width:' + (100 * nr / aufgaben.length) + '%' }));
      var frage = V.el('div', { class: 'frage' });
      if (a.frage instanceof Node) frage.append(a.frage); else frage.innerHTML = a.frage;
      if (a.vorlesen) { var hk = V.hoerKnopf(a.vorlesen); if (hk) frage.append(V.el('div', { class: 'mitte' }, hk)); }
      var rueck = V.el('p', { class: 'rueck', 'aria-live': 'polite' });
      var weiter = V.el('button', { type: 'button', class: 'primary gross', hidden: true,
        onclick: function () { nr++; zeigen(); window.scrollTo({ top: ziel.offsetTop - 20, behavior: 'smooth' }); } },
        nr === aufgaben.length - 1 ? 'Fertig ✓' : 'Weiter →');
      var wahl = V.el('div', { class: 'wahl' + (a.antworten.some(function (x) { return x.bild; }) ? ' bilder' : '') });
      V.mischen(a.antworten).forEach(function (x) {
        var b = V.el('button', { type: 'button', class: 'antwort' + (x.bild ? ' bild' : ''), 'aria-label': x.aria || null }, x.text);
        b.addEventListener('click', function () {
          if (fertig || b.disabled) return;
          if (x.wert === a.richtig) {
            fertig = true;
            if (!fehler) punkte++;
            if (opt.belohnung && window.Belohnung) {
              var schluessel = (a.frage instanceof Node ? a.frage.textContent : String(a.frage)) + '|' + a.richtig;
              window.Belohnung.gutschrift(opt.belohnung.gruppe, schluessel, window.Belohnung.punkte(opt.belohnung.wert || 1, fehlerZahl, false));
            }
            b.classList.add('richtig');
            wahl.querySelectorAll('button').forEach(function (k) { k.disabled = true; });
            rueck.className = 'rueck ok';
            rueck.textContent = (fehler ? '✓ Jetzt stimmt es!' : '✓ Richtig! Super!') + (a.loesung ? ' ' + a.loesung : '');
            if (a.loesung) V.sprechen(a.loesung);
            weiter.hidden = false;
            weiter.focus();
          } else {
            fehler = true; fehlerZahl++;
            b.classList.add('falsch');
            b.disabled = true;
            rueck.className = 'rueck nein';
            rueck.textContent = '✗ Noch nicht. Schau genau hin und versuche es noch einmal.';
          }
        });
        wahl.append(b);
      });
      ziel.append(kopf, balken, frage, wahl, rueck, V.el('div', { class: 'aktionen' }, weiter));
      if (a.vorlesen && a.sofortVorlesen) setTimeout(function () { V.sprechen(a.vorlesen); }, 250);
    }
    zeigen();
  };

  // Ergebnis einer Station (gemeinsames Aussehen)
  V.ergebnis = function (ziel, punkte, anzahl, knoepfe) {
    var anteil = punkte / anzahl;
    var lob = anteil >= .9 ? 'Super gemacht! 🎉' : anteil >= .6 ? 'Gut gemacht! 👍' : 'Weiter üben – du schaffst das! 💪';
    ziel.replaceChildren(
      V.el('h2', null, lob),
      V.el('p', { class: 'gross-text' }, punkte + ' von ' + anzahl + ' beim ersten Versuch richtig.'),
      V.el('p', { class: 'sterne-gross', 'aria-hidden': 'true' },
        '⭐'.repeat(Math.max(1, Math.round(anteil * 3))) + '☆'.repeat(3 - Math.max(1, Math.round(anteil * 3)))),
      V.el('div', { class: 'aktionen' }, ...knoepfe));
  };

  window.VKL = V;
})();
