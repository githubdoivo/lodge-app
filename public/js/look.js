// Runs in <head> before the page paints. The red house is everyone's look (Ivo, 24 Dec 2026). ?look=old brings the painted
// cottage back and remembers it on this device; ?look=next (or live) returns to the house. css/look-next.css only speaks to data-look="next".
(function () {
  var q = new URLSearchParams(location.search).get('look'), old = false;
  try {
    if (q === 'old') localStorage.setItem('look', 'old');
    if (q === 'next' || q === 'live') localStorage.removeItem('look');
    old = localStorage.getItem('look') === 'old';
  } catch (e) { old = q === 'old'; }
  if (old) return;
  document.documentElement.dataset.look = 'next';
  document.documentElement.dataset.room = /settings/.test(location.pathname) ? 'settings' : 'home';
})();
addEventListener("touchstart", () => {}, { passive: true });   // own-controls: an iPhone lets a button answer the finger only when the page listens
