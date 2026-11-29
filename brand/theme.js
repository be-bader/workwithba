// Hell/Dunkel: liest die Wahl aus localStorage („wwb-theme“: auto | light | dark)
// und setzt data-theme auf <html>. Ohne defer im <head> einbinden.
(function () {
  var KEY = 'wwb-theme';
  function lesen() { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } }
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
