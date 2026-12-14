// Gemeinsame Bausteine für VKL-Lernpfade (Deutsch als Zweitsprache).
// Einbinden im <head> nach theme.js: <script src="/brand/vkl.js"></script>
// Stellt window.VKL bereit: Vorlesen, Mischen, Speicher, Elemente bauen, Quiz-Ablauf.
(function () {
  'use strict';
  var V = {};

  // ---------- Vorlesen (Sprachausgabe des Geräts, keine externen Dienste) ----------
  V.kannSprechen = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  var stimme = null, STIMME_KEY = 'wwb-stimme-de';
  // Gute Stimmen zuerst, künstliche Spaß-Stimmen (Apple „Eloquence“: Eddy, Flo, Oma, Opa, Reed, Rocko,
  // Sandy, Shelley …) nie automatisch – sie sprechen deutsche Wörter roboterhaft und oft falsch aus.
  var SCHLECHT = /\b(eddy|flo|grandma|grandpa|oma|opa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|fred|kathy)\b/i;
  var GUT = /(premium|enhanced|erweitert|natural|neural|online)/i;
  var BEKANNT = /(anna|petra|markus|yannick|helena|martin|katja|hedda|conrad|amala|killian|seraphina|florian|louisa|vicki|google deutsch)/i;
  function punkte(s, lang) {
    var l = (s.lang || '').replace('_', '-').toLowerCase(), p = 0;
    if (l === lang.toLowerCase()) p += 10; else if (l.slice(0, 2) === lang.slice(0, 2).toLowerCase()) p += 4; else return -1;
    if (SCHLECHT.test(s.name)) p -= 100;
    if (GUT.test(s.name)) p += 30;
    if (BEKANNT.test(s.name)) p += 20;
    return p;
  }
  function besteStimme(lang) {
    var alle = (V.kannSprechen && speechSynthesis.getVoices()) || [], best = null, bp = -1;
    alle.forEach(function (s) { var p = punkte(s, lang); if (p > bp) { bp = p; best = s; } });
    return best;
  }
  V.deutscheStimmen = function () {
    var alle = (V.kannSprechen && speechSynthesis.getVoices()) || [];
    return alle.filter(function (s) { return /^de/i.test(s.lang || ''); })
      .sort(function (a, b) { return punkte(b, 'de-DE') - punkte(a, 'de-DE'); });
  };
  function stimmeWaehlen() {
    if (!V.kannSprechen) return;
    var gewaehlt = null;
    try { gewaehlt = localStorage.getItem(STIMME_KEY); } catch (e) {}
    var alle = speechSynthesis.getVoices() || [];
    stimme = (gewaehlt && alle.find(function (s) { return s.voiceURI === gewaehlt || s.name === gewaehlt; })) || besteStimme('de-DE');
    if (V.stimmenWahlAuffrischen) V.stimmenWahlAuffrischen();
  }
  if (V.kannSprechen) {
    stimmeWaehlen();
    try { speechSynthesis.addEventListener('voiceschanged', stimmeWaehlen); }
    catch (e) { speechSynthesis.onvoiceschanged = stimmeWaehlen; }
    setTimeout(stimmeWaehlen, 500); setTimeout(stimmeWaehlen, 1500);   // Safari meldet Stimmen manchmal spät
  }
  // Text für die Sprachausgabe aufbereiten: Zeichen, die sonst mitgesprochen würden, entfernen.
  V.ausspracheText = function (t) {
    return String(t)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}]/gu, ' ')   // Emojis
      .replace(/_{2,}/g, ' … ')
      .replace(/\s*(=|→|⇒|->)\s*/g, ': ')
      .replace(/\s*↔\s*/g, ', ')
      .replace(/\s*\/\s*/g, ' oder ')
      .replace(/\s+[–—-]\s+/g, ', ')
      .replace(/[„“"«»]/g, '')
      .replace(/\s+/g, ' ').trim();
  };
  V.sprechen = function (text, tempo) {
    if (!V.kannSprechen || !text) return false;
    try {
      speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(V.ausspracheText(text));
      u.lang = 'de-DE';
      if (!stimme) stimmeWaehlen();
      if (stimme) { u.voice = stimme; u.lang = stimme.lang; }
      u.rate = tempo || 0.75;
      speechSynthesis.speak(u);
      return true;
    } catch (e) { return false; }
  };
  // Kleine Stimmenauswahl im Fuß der Seite (nur wenn das Gerät mehrere deutsche Stimmen hat)
  V.stimmenWahlAuffrischen = function () {
    var ort = document.querySelector('footer .wrap');
    if (!ort || V.ohneVorlesen) return;   // Seiten ohne Vorlesen: VKL.ohneVorlesen = true
    var stimmen = V.deutscheStimmen(), box = document.getElementById('stimmenwahl');
    if (stimmen.length < 2) { if (box) box.remove(); return; }
    if (!box) {
      box = V.el('p', { id: 'stimmenwahl', class: 'stimmenwahl' }, V.el('label', { for: 'stimme-sel' }, '🔊 Stimme zum Vorlesen: '),
        V.el('select', { id: 'stimme-sel' }), ' ',
        V.el('button', { type: 'button', onclick: function () { V.sprechen('Hallo! Ich lese dir die Wörter vor: Apfel, Schule, Brezel.'); } }, '▶ Probe'));
      box.querySelector('select').addEventListener('change', function (e) {
        try { localStorage.setItem(STIMME_KEY, e.target.value); } catch (x) {}
        stimmeWaehlen();
        V.sprechen('Hallo! So klinge ich.');
      });
      ort.insertBefore(box, ort.firstChild);
    }
    var sel = box.querySelector('select');
    sel.replaceChildren.apply(sel, stimmen.map(function (s) {
      var o = V.el('option', { value: s.voiceURI || s.name }, s.name.replace(/\s*\(.*\)$/, '') + ' (' + s.lang + ')');
      if (stimme && (s.voiceURI === stimme.voiceURI)) o.selected = true;
      return o;
    }));
  };
  if (V.kannSprechen) document.addEventListener('DOMContentLoaded', function () { stimmeWaehlen(); });

  // Vorlesen in einer anderen Sprache (z. B. Ukrainisch für Erklärungen), Stimme des Geräts.
  // V.sprechenIn('Привіт', 'uk-UA') → true, wenn das Gerät eine passende Stimme kennt.
  V.stimmeFuer = function (lang) {
    if (!V.kannSprechen) return null;
    var st = besteStimme(lang);
    return st && punkte(st, lang) >= 0 ? st : null;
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

  // Ukrainischen Text für die Sprachausgabe aufbereiten: Wörter mit lateinischen Buchstaben
  // (deutsche Beispiele) weglassen, weil die ukrainische Stimme sie falsch liest.
  V.ukAusspracheText = function (t) {
    return String(t)
      .replace(/<[^>]*>/g, ' ')
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{20E3}]/gu, ' ')   // Emojis
      .replace(/[A-Za-zÄÖÜäöüßÀ-ÿ'’\-]*[A-Za-zÄÖÜäöüßÀ-ÿ][A-Za-zÄÖÜäöüßÀ-ÿ'’\-]*/g, ' ')   // lateinische Wörter
      .replace(/[„“"«»‚‘]\s*[„“"«»‚‘]/g, ' ')        // leere Anführungszeichen
      .replace(/[\s()=→⇒·\/–—,:;<>-]*[\s()=→⇒·\/–—,:;<>-]/g, function (lauf) {   // Zeichenfolgen ohne Wort dazwischen
        if (/:/.test(lauf)) return ': ';
        if (/[,=→⇒·\/–—;()-]/.test(lauf)) return ', ';
        return ' ';
      })
      .replace(/^[\s,.:;!?]+/, '')
      .replace(/[\s,:;]+([.!?])/g, '$1')
      .replace(/[\s,:;]+$/, '')
      .replace(/\.(?=[!?])/g, '')
      .replace(/\s+/g, ' ').trim();
  };
  // Ukrainische Erklärungen anklickbar machen (VKL A1.1): Wer auf einen Text mit class="uk" tippt
  // (oder auf ein Element mit data-uk), hört ihn auf Ukrainisch. Nochmals tippen = Stopp.
  // Eigene gesprochene Fassung: data-sprechen="…" (z. B. deutsche Wörter in kyrillischer Umschrift).
  // Ohne ukrainische Stimme erscheint unten ein Hinweis.
  var UK_SEL = '.uk, [data-uk]', ukAktiv = null, ukHinweisZeit = 0;
  function ukZiel(start) {
    var z = start && start.closest ? start.closest(UK_SEL) : null;
    if (!z || z.closest('button, a, select, input, summary, label')) return null;
    return z;
  }
  function ukAufhoeren() {
    if (ukAktiv) ukAktiv.classList.remove('uk-spricht');
    ukAktiv = null;
  }
  function ukHinweis() {
    var h = document.getElementById('uk-hinweis');
    if (!h) {
      h = V.el('p', { id: 'uk-hinweis', class: 'uk-hinweis', role: 'status', 'aria-live': 'polite' });
      document.body.appendChild(h);
    }
    h.textContent = 'Auf diesem Gerät gibt es vielleicht keine ukrainische Stimme. · На цьому пристрої, можливо, немає українського голосу.';
    h.classList.add('zeigen');
    clearTimeout(ukHinweisZeit);
    ukHinweisZeit = setTimeout(function () { h.classList.remove('zeigen'); }, 6000);
  }
  V.ukVorlesen = function (z) {
    if (!V.kannSprechen) { ukHinweis(); return; }
    if (ukAktiv === z) { speechSynthesis.cancel(); ukAufhoeren(); return; }
    var text = z.getAttribute('data-sprechen') || V.ukAusspracheText(z.textContent);
    if (!text) return;
    var st = V.stimmeFuer('uk-UA');
    try {
      speechSynthesis.cancel();
      ukAufhoeren();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = 'uk-UA';
      if (st) u.voice = st;
      u.rate = 0.9;
      u.onend = u.onerror = function () { if (ukAktiv === z) ukAufhoeren(); };
      ukAktiv = z;
      z.classList.add('uk-spricht');
      speechSynthesis.speak(u);
    } catch (e) { ukAufhoeren(); }
    if (!st) ukHinweis();
  };
  function ukMarkieren(wurzel) {
    var liste = wurzel.querySelectorAll ? wurzel.querySelectorAll(UK_SEL) : [];
    var alle = [];
    if (wurzel.matches && wurzel.matches(UK_SEL)) alle.push(wurzel);
    for (var i = 0; i < liste.length; i++) alle.push(liste[i]);
    alle.forEach(function (z) {
      if (z.hasAttribute('data-uk-knopf') || !ukZiel(z)) return;
      z.setAttribute('data-uk-knopf', '');
      z.setAttribute('role', 'button');
      z.setAttribute('tabindex', '0');
      if (!z.getAttribute('lang')) z.setAttribute('lang', 'uk');
      z.setAttribute('title', 'Натисни, щоб послухати українською');
    });
  }
  V.ukAnklickbar = function () {
    if (V.ukAn) return;
    V.ukAn = true;
    document.documentElement.classList.add('uk-anklickbar');
    document.addEventListener('click', function (e) {
      var z = ukZiel(e.target);
      if (z) V.ukVorlesen(z);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var z = ukZiel(e.target);
      if (z && z === e.target) { e.preventDefault(); V.ukVorlesen(z); }
    });
    function los() {
      ukMarkieren(document.body);
      if (window.MutationObserver) new MutationObserver(function (m) {
        m.forEach(function (x) { for (var i = 0; i < x.addedNodes.length; i++) if (x.addedNodes[i].nodeType === 1) ukMarkieren(x.addedNodes[i]); });
      }).observe(document.body, { childList: true, subtree: true });
    }
    if (document.body) los(); else document.addEventListener('DOMContentLoaded', los);
  };

  // Kurzer Hinweis für die Startseite eines Lernpfads (selbst auch anklickbar)
  V.ukTipp = function () {
    return V.el('p', { class: 'uk uk-tipp' }, 'Натисни на український текст – і його прочитають уголос українською.');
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
            if (a.loesung && !V.ohneVorlesen) V.sprechen(a.loesung);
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
