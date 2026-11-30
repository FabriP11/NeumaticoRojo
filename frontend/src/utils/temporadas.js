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
