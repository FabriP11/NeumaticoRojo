import { TEMPORADA_ACTUAL } from "./temporadas.js";

// Únicamente consultas públicas. Nunca persistir sesión, datos privados ni mutaciones.
export const MINUTO = 60 * 1000;
export const HORA = 60 * MINUTO;
export const DIA = 24 * HORA;
export const VIDA_CACHE = 20 * DIA;
export const META_PUBLICA = { persist: true };

export function esTemporadaHistorica(temporada) {
  return Number(temporada) < Number(TEMPORADA_ACTUAL);
}

// Los GP pasados se consolidan 24 h después del inicio.
// Sus resultados siguen revalidándose para incorporar correcciones posteriores.
export function esGPConsolidado(carrera) {
  if (!carrera?.date) return false;
  const hora = String(carrera.time || "").trim();
  const horaUTC = hora
    ? /(?:Z|[+-]\d{2}:\d{2})$/i.test(hora) ? hora : `${hora}Z`
    : "23:59:59Z";
  const salida = Date.parse(`${carrera.date}T${horaUTC}`);
  return Number.isFinite(salida) && Date.now() > salida + 24 * HORA;
}

export function vigenciaCalendario(temporada, datos) {
  // Un calendario vacío, provisional o complementado se revalida aunque cambie el año.
  if (!datos?.carreras?.length || datos.fuente === "OpenF1" || datos.fuente === "Jolpica/OpenF1") return 30 * MINUTO;
  return esTemporadaHistorica(temporada) ? Infinity : 30 * MINUTO;
}
