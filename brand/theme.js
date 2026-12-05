// Darstellung: immer heller Modus (Dark Mode ist abgeschaltet, Wunsch der Lehrkraft:
// auf Handys und Tablets nicht gut lesbar). Ohne defer im <head> einbinden.
// Ersatz für ältere iPads (Safari < 14): replaceChildren nachrüsten
(function () {
  function ersetzeKinder() { while (this.firstChild) this.removeChild(this.firstChild); this.append.apply(this, arguments); }
  [window.Element, window.Document, window.DocumentFragment].forEach(function (K) {
    if (K && K.prototype && !K.prototype.replaceChildren && K.prototype.append) K.prototype.replaceChildren = ersetzeKinder;
  });
})();
(function () {
  var KEY = 'wwb-theme';
  try { localStorage.removeItem(KEY); } catch (e) {}   // alte Einstellung „dunkel“ vergessen
  function lesen() { return 'light'; }
  function setzen() { document.documentElement.dataset.theme = 'light'; }
  setzen(lesen());
  window.wwbTheme = {
    get: lesen,
    set: function () { setzen(); if (ersatz) ersatz(); }
  };

  /* Ersatz für ältere Browser ohne CSS light-dark() (z. B. Safari unter iPadOS < 17.5):
     Dort wären Flächen durchsichtig und Schrift dunkel auf dunklem Grund. Wir setzen in
     Stylesheets, <style>-Blöcken und style-Attributen die passende Farbe direkt ein. */
  var ersatz = null;
  var kann = false;
  try { kann = !!(window.CSS && CSS.supports && CSS.supports('color', 'light-dark(#000, #fff)')); } catch (e) {}
  try { if (localStorage.getItem('wwb-ld-test') === '1') kann = false; } catch (e) {}   // nur zum Testen
  if (kann) return;

  function dunkel() { return false; }   // immer hell
  // light-dark(a, b) → a oder b (auch mit Klammern darin, z. B. rgb(...))
  function aufloesen(txt) {
    if (!txt || txt.indexOf('light-dark(') < 0) return txt;
    var wahl = dunkel() ? 1 : 0, aus = '', i = 0, k;
    while ((k = txt.indexOf('light-dark(', i)) >= 0) {
      aus += txt.slice(i, k);
      var j = k + 11, tiefe = 1, teile = [], start = j;
      for (; j < txt.length && tiefe > 0; j++) {
        var c = txt[j];
        if (c === '(') tiefe++;
        else if (c === ')') { tiefe--; if (tiefe === 0) teile.push(txt.slice(start, j)); }
        else if (c === ',' && tiefe === 1) { teile.push(txt.slice(start, j)); start = j + 1; }
      }
      aus += aufloesen((teile[wahl] || teile[0] || '').trim());
      i = j;
    }
    return aus + txt.slice(i);
  }
  var original = new WeakMap(), geholt = {};
  function stilBlock(st) {
    if (!original.has(st)) { if (st.textContent.indexOf('light-dark(') < 0) return; original.set(st, st.textContent); }
    var neu = aufloesen(original.get(st));
    if (st.textContent !== neu) st.textContent = neu;
  }
  function attribut(el) {
    var s = el.getAttribute('style');
    if (s && s.indexOf('light-dark(') >= 0) { el.setAttribute('data-ld-style', s); el.setAttribute('style', aufloesen(s)); }
    else if (el.hasAttribute('data-ld-style') && !s) el.removeAttribute('data-ld-style');
  }
  function verlinkt(link) {
    if (link.dataset.ldFertig) return;
    var href = link.href;
    if (!href || new URL(href, location.href).origin !== location.origin) return;
    link.dataset.ldFertig = '1';
    var p = geholt[href] || (geholt[href] = fetch(href).then(function (r) { return r.text(); }));
    p.then(function (txt) {
      if (txt.indexOf('light-dark(') < 0) return;
      var st = document.createElement('style');
      st.setAttribute('data-ld-von', href);
      original.set(st, txt);
      st.textContent = aufloesen(txt);
      link.parentNode.insertBefore(st, link.nextSibling);
      link.disabled = true;
      kopfHell();
    }).catch(function () {});
  }
  /* Bereiche mit „color-scheme: light“ (hellgelbe Kopfblase) bleiben hell: dort die hellen Werte der Farbvariablen setzen */
  var HELL = 'header.kopf > .wrap';
  function kopfHell() {
    var alt = document.getElementById('ld-hell');
    var vars = {}, texte = [];
    document.querySelectorAll('style').forEach(function (st) { if (original.has(st)) texte.push(original.get(st)); });
    texte.forEach(function (t) {
      var re = /(--[\w-]+)\s*:\s*light-dark\(/g, m;
      while ((m = re.exec(t))) {
        var j = re.lastIndex, tiefe = 1, start = j;
        for (; j < t.length && tiefe > 0; j++) { if (t[j] === '(') tiefe++; else if (t[j] === ')') tiefe--; else if (t[j] === ',' && tiefe === 1) break; }
        vars[m[1]] = aufloesen(t.slice(start, j).trim());
      }
    });
    var css = '';
    if (dunkel()) { css = HELL + '{'; for (var k in vars) if (['--rand', '--rand2', '--blase'].indexOf(k) < 0) css += k + ':' + vars[k] + ';'; css += '}'; }
    if (!alt) { alt = document.createElement('style'); alt.id = 'ld-hell'; (document.head || document.documentElement).appendChild(alt); }
    if (alt.textContent !== css) alt.textContent = css;
  }
  function alles() {
    var i, l = document.querySelectorAll('link[rel~="stylesheet"]');
    for (i = 0; i < l.length; i++) verlinkt(l[i]);
    var s = document.querySelectorAll('style');
    for (i = 0; i < s.length; i++) stilBlock(s[i]);
    var a = document.querySelectorAll('[style*="light-dark("]');
    for (i = 0; i < a.length; i++) attribut(a[i]);
    kopfHell();
  }
  ersatz = function () {
    // bei Wechsel Hell/Dunkel: style-Attribute aus dem Original neu auflösen, Stylesheets neu berechnen
    var a = document.querySelectorAll('[data-ld-style]');
    for (var i = 0; i < a.length; i++) a[i].setAttribute('style', aufloesen(a[i].getAttribute('data-ld-style')));
    var s = document.querySelectorAll('style');
    for (i = 0; i < s.length; i++) stilBlock(s[i]);
    kopfHell();
  };
  new MutationObserver(function (liste) {
    for (var n = 0; n < liste.length; n++) {
      var m = liste[n];
      if (m.type === 'attributes') { attribut(m.target); continue; }
      for (var k = 0; k < m.addedNodes.length; k++) {
        var e = m.addedNodes[k];
        if (e.nodeType !== 1) continue;
        if (e.tagName === 'STYLE') stilBlock(e);
        else if (e.tagName === 'LINK') verlinkt(e);
        if (e.getAttribute('style')) attribut(e);
        if (e.querySelectorAll) { var inn = e.querySelectorAll('[style*="light-dark("]'); for (var q = 0; q < inn.length; q++) attribut(inn[q]); }
      }
    }
  }).observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
  alles();
  document.addEventListener('DOMContentLoaded', alles);
})();
