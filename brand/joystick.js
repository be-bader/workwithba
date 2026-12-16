/* Joystick für die Pixelspiele auf Handy und Tablet (ersetzt das Steuerkreuz).
   Einbinden im <head>: <script src="/brand/joystick.js"></script>
   HTML: <div class="joystick" aria-hidden="true"><span class="knauf"></span></div>
   Skript: Joystick.an(element, function (richtung) { … })
     richtung ist '' (steht) oder z. B. 'haut', 'droite', 'haut gauche' (8 Richtungen, wie die Pfeiltasten).
     Der Rückruf kommt nur bei einem Richtungswechsel – so läuft die Figur nach einem Gespräch nicht von allein weiter.
   Rückgabe: { loslassen() } setzt den Joystick zurück (z. B. bei blur).
   Daumen auf die Fläche legen und schieben; die ganze Fläche zählt, der Knauf folgt dem Daumen.
   Pointer-Events, auf alten iPads (iOS 12) Touch-Events. Kein Scrollen, kein Zoomen auf der Fläche. */
(function () {
  var CSS =
    '.joystick { position: relative; width: 136px; height: 136px; border-radius: 50%; flex: none;' +
    /* auf der hellen Inhaltsfläche: dunkles Blaugrau; im Vollbild (über dem Spiel): durchscheinend weiß */
    ' background: radial-gradient(circle, rgb(44 54 69 / .06) 0, rgb(44 54 69 / .18) 100%);' +
    ' border: 2px solid rgb(44 54 69 / .5); color: #2c3645;' +
    ' touch-action: none; -ms-touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }' +
    '.joystick::before, .joystick::after { content: ""; position: absolute; left: 50%; top: 50%; pointer-events: none;' +
    ' border: 7px solid transparent; opacity: .55; }' +
    /* kleine Pfeilspitzen in alle vier Richtungen als Hinweis */
    '.joystick::before { margin-left: -7px; top: 6px; border-bottom-color: currentColor; }' +
    '.joystick::after { margin-left: -7px; top: auto; bottom: 6px; border-top-color: currentColor; }' +
    '.joystick .knauf { position: absolute; left: 50%; top: 50%; width: 60px; height: 60px; margin: -30px 0 0 -30px; border-radius: 50%; pointer-events: none;' +
    ' background: radial-gradient(circle at 38% 32%, #ffe680 0, #f2b700 60%, #c99400 100%); border: 2px solid rgb(255 255 255 / .85);' +
    ' box-shadow: 0 3px 8px rgb(0 0 0 / .35); transition: transform .12s ease-out; }' +
    '.joystick.aktiv .knauf { transition: none; }' +
    '.joystick.aktiv { border-color: rgb(44 54 69 / .8); }' +
    '.joystick .seiten { position: absolute; left: 0; right: 0; top: 0; bottom: 0; pointer-events: none; }' +
    '.joystick .seiten::before, .joystick .seiten::after { content: ""; position: absolute; top: 50%; margin-top: -7px; border: 7px solid transparent; opacity: .55; }' +
    '.joystick .seiten::before { left: 6px; border-right-color: currentColor; }' +
    '.joystick .seiten::after { right: 6px; border-left-color: currentColor; }' +
    '#spielfeld.plein .pave .joystick { color: #fff; border-color: rgb(255 255 255 / .6);' +
    ' background: radial-gradient(circle, rgb(255 255 255 / .12) 0, rgb(255 255 255 / .30) 100%); backdrop-filter: blur(2px); -webkit-backdrop-filter: blur(2px); }' +
    '#spielfeld.plein .pave .joystick.aktiv { border-color: rgb(255 255 255 / .9); }' +
    '@media (orientation: landscape) { body.tactile #spielfeld.plein .pave .joystick { width: 124px; height: 124px; } }';

  function stilEinfuegen() {
    if (document.getElementById('joystick-stil')) return;
    var s = document.createElement('style');
    s.id = 'joystick-stil';
    s.textContent = CSS;
    document.head.appendChild(s);
  }
  stilEinfuegen();

  var NAMEN = ['droite', 'bas droite', 'bas', 'bas gauche', 'gauche', 'haut gauche', 'haut', 'haut droite'];

  function an(el, rueckruf) {
    var knauf = el.querySelector('.knauf');
    if (!el.querySelector('.seiten')) { var sp = document.createElement('span'); sp.className = 'seiten'; el.insertBefore(sp, el.firstChild); }
    var finger = null, richtung = '', mitte = null;

    function setzeRichtung(r) { if (r !== richtung) { richtung = r; rueckruf(r); } }
    function knaufAuf(x, y) { if (knauf) knauf.style.transform = 'translate(' + x + 'px,' + y + 'px)'; }

    function bewegen(cx, cy) {
      var dx = cx - mitte.x, dy = cy - mitte.y, d = Math.sqrt(dx * dx + dy * dy);
      var max = mitte.r * 0.62, tot = mitte.r * 0.22;
      var k = d > max ? max / d : 1;
      knaufAuf(dx * k, dy * k);
      if (d < tot) { setzeRichtung(''); return; }
      // 8 Sektoren zu je 45°: gerade Richtungen sind etwas breiter (je 50°), damit geradeaus laufen leicht fällt
      var w = Math.atan2(dy, dx) * 180 / Math.PI; if (w < 0) w += 360;
      var i = Math.floor((w + 22.5) / 45) % 8, rest = (w + 22.5) % 45;
      if (i % 2 === 1) { if (rest < 2.5) i = i - 1; else if (rest > 42.5) i = (i + 1) % 8; }
      setzeRichtung(NAMEN[i]);
    }
    function start(id, cx, cy) {
      if (finger !== null) return false;
      var r = el.getBoundingClientRect();
      mitte = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
      finger = id; el.classList.add('aktiv');
      bewegen(cx, cy);
      return true;
    }
    function ende(id) {
      if (finger === null || (id !== undefined && id !== finger)) return;
      finger = null; el.classList.remove('aktiv'); knaufAuf(0, 0); setzeRichtung('');
    }

    if (window.PointerEvent) {
      el.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (start(e.pointerId, e.clientX, e.clientY)) { try { el.setPointerCapture(e.pointerId); } catch (x) {} }
      });
      el.addEventListener('pointermove', function (e) { if (e.pointerId === finger) { e.preventDefault(); bewegen(e.clientX, e.clientY); } });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (ev) { el.addEventListener(ev, function (e) { ende(e.pointerId); }); });
      // iOS Safari: zusätzlich die Touch-Events stoppen, damit die Seite nie scrollt oder zoomt
      ['touchstart', 'touchmove'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false }); });
    } else {
      el.addEventListener('touchstart', function (e) {
        e.preventDefault();
        var t = e.changedTouches[0]; if (t) start(t.identifier, t.clientX, t.clientY);
      }, { passive: false });
      el.addEventListener('touchmove', function (e) {
        e.preventDefault();
        [].forEach.call(e.changedTouches, function (t) { if (t.identifier === finger) bewegen(t.clientX, t.clientY); });
      }, { passive: false });
      ['touchend', 'touchcancel'].forEach(function (ev) {
        el.addEventListener(ev, function (e) { [].forEach.call(e.changedTouches, function (t) { ende(t.identifier); }); });
      });
    }
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    return { loslassen: function () { ende(); } };
  }

  window.Joystick = { an: an };
})();
