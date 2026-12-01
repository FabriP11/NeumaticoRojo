// Ejecutar antes de renderizar React. Compatible con CSP script-src 'self'.
(function () {
  let oscuro = true;
  try { oscuro = localStorage.getItem("nr-tema") !== "claro"; } catch { /* modo oscuro por defecto */ }
  document.documentElement.classList.toggle("dark", oscuro);
  document.documentElement.style.colorScheme = oscuro ? "dark" : "light";
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", oscuro ? "#101116" : "#f4f5f8");
})();
