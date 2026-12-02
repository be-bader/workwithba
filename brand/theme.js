// Hell/Dunkel: liest die Wahl aus localStorage („wwb-theme“: auto | light | dark)
// und setzt data-theme auf <html>. Ohne defer im <head> einbinden.
(function () {
  var KEY = 'wwb-theme';
  // iPads (auch iPadOS, das sich als Mac ausgibt) starten immer hell, solange niemand selbst etwas gewählt hat
  var IPAD = /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var STANDARD = IPAD ? 'light' : 'auto';
  function lesen() { try { return localStorage.getItem(KEY) || STANDARD; } catch (e) { return STANDARD; } }
  function setzen(w) {
    if (w === 'light' || w === 'dark') document.documentElement.dataset.theme = w;
    else delete document.documentElement.dataset.theme;
  }
  setzen(lesen());
  window.wwbTheme = {
    get: lesen,
    set: function (w) { try { localStorage.setItem(KEY, w); } catch (e) {} setzen(w); }
  };
})();
