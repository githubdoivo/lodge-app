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
  document.documentElement.dataset.room = /settings/.test(location.pathname) ? 'settings' : 'home';
})();
