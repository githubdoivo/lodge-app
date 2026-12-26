// page not found: written by ~/bin/lost-page. The theme and the language chosen in the app, or the browser's.
(function () {
  var d = document.documentElement, theme = null, lang = null;
  try { theme = localStorage.getItem("theme"); lang = localStorage.getItem("lang"); } catch (e) {}
  if (theme === "dark" || theme === "light") d.dataset.theme = theme;
  if (!(lang || navigator.language || "").toLowerCase().startsWith("pt")) return;
  d.lang = "pt"; document.title = "Página Não Encontrada · lodgedoivo";
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelector("h1").textContent = "porta errada";
    document.querySelector(".why").textContent = "Este endereço não existe, ou mudou de sítio.";
    document.querySelector("a").textContent = "Voltar ao lodge";
  });
})();
