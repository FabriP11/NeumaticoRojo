// Diagnóstico local opcional: no transmite métricas, URLs ni identificadores.
// No sustituye el algoritmo oficial de web-vitals (LCP/CLS/INP) ni Lighthouse.
export function iniciarDiagnosticoRendimiento() {
  if (new URLSearchParams(window.location.search).get("nr-rendimiento") !== "1") return;
  if (typeof PerformanceObserver === "undefined") return;
  const metricas = { lcpObservadoMs: null, clsObservado: null, interaccionMaximaMs: null, ttfbMs: null };
  const observadores = [];
  let ventanaInicio = null;
  let ultimoCambio = 0;
  let sumaVentana = 0;
  function observar(tipo, procesar, extras = {}) {
    if (!PerformanceObserver.supportedEntryTypes?.includes(tipo)) return;
    const obs = new PerformanceObserver(lista => procesar(lista.getEntries()));
    try { obs.observe({ type: tipo, buffered: true, ...extras }); observadores.push([obs, procesar]); }
    catch { obs.disconnect(); }
  }
  observar("largest-contentful-paint", entradas => {
    for (const e of entradas) metricas.lcpObservadoMs = Math.round(e.startTime);
  });
  observar("layout-shift", entradas => {
    for (const e of entradas) {
      if (e.hadRecentInput) continue;
      if (ventanaInicio === null || e.startTime - ultimoCambio > 1000 || e.startTime - ventanaInicio > 5000) {
        sumaVentana = 0; ventanaInicio = e.startTime;
      }
      sumaVentana += e.value;
      ultimoCambio = e.startTime;
      metricas.clsObservado = Math.max(metricas.clsObservado ?? 0, sumaVentana);
    }
  });
  observar("event", entradas => {
    for (const e of entradas) if (e.interactionId) metricas.interaccionMaximaMs = Math.max(metricas.interaccionMaximaMs ?? 0, e.duration);
  }, { durationThreshold: 16 });
  const nav = performance.getEntriesByType("navigation")[0];
  if (nav) metricas.ttfbMs = Math.round(nav.responseStart);
  function mostrar() {
    for (const [obs, procesar] of observadores) procesar(obs.takeRecords());
    console.table(metricas);
  }
  // Función explícita para consultarlas al terminar una prueba de navegación.
  window.nrRendimiento = mostrar;
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") mostrar();
  });
}
