// Runs in <head> before the page paints. The preview link of a new look: ?look=next loads
// css/look-next.css on top of the live look and remembers it on this device; ?look=live goes back.
// Nobody else sees it, and it changes nothing for anyone who did not ask.
(function () {
  var q = new URLSearchParams(location.search).get('look'), on = false;
  try {
    if (q === 'next') localStorage.setItem('look', 'next');
    if (q === 'live') localStorage.removeItem('look');
    on = localStorage.getItem('look') === 'next';
  } catch (e) { on = q === 'next'; }
  if (!on) return;
  var l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = '/css/look-next.css';
  document.head.appendChild(l);
  document.documentElement.dataset.look = 'next';
  // its own icon and Home Screen card: the red house with one window lit
  document.addEventListener('DOMContentLoaded', function () {
    [['icon', '/icons/next/icon.svg'], ['apple-touch-icon', '/icons/next/icon-180.png'], ['manifest', '/manifest-next.json']].forEach(function (x) {
      document.querySelectorAll('link[rel="' + x[0] + '"]').forEach(function (n) { n.removeAttribute('type'); n.removeAttribute('sizes'); n.href = x[1]; });
    });
  });
  document.documentElement.dataset.room = /settings/.test(location.pathname) ? 'settings' : 'home';
})();
