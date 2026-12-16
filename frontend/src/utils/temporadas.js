// Temporadas públicas: lista histórica desde 2020 hasta el año vigente.
export const PRIMERA_TEMPORADA = 2020;
export function obtenerTemporadaActual(fecha = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(fecha);
}
export const TEMPORADA_ACTUAL = obtenerTemporadaActual();
export function temporadasHasta(anio) {
  return Array.from(
    { length: Math.max(1, Number(anio) - PRIMERA_TEMPORADA + 1) },
    (_, indice) => String(Number(anio) - indice),
  );
}
export const TEMPORADAS = temporadasHasta(TEMPORADA_ACTUAL);

export function temporadaSeleccionada(valor) {
  const anio = String(valor ?? "");
  return TEMPORADAS.includes(anio) ? anio : TEMPORADA_ACTUAL;
}

// Una temporada anunciada puede consultarse antes del 1 de enero,
// sin habilitarla en pilotos, escuderías, favoritos ni clasificaciones.
export function temporadasCalendario(fecha = new Date()) {
  const actual = obtenerTemporadaActual(fecha);
  return temporadasHasta(Math.max(Number(actual), 2027));
}
export const TEMPORADAS_CALENDARIO = temporadasCalendario();
export function temporadaCalendarioSeleccionada(valor, fecha = new Date()) {
  const anio = String(valor ?? "");
  return temporadasCalendario(fecha).includes(anio) ? anio : obtenerTemporadaActual(fecha);
}
export function temporadaCalendarioInicial(fecha = new Date()) {
  const actual = obtenerTemporadaActual(fecha);
  return actual === "2026" && fecha >= new Date("2026-12-08T03:00:00Z") ? "2027" : actual;
}
