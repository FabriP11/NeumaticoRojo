import { MINUTO } from "./cachePublica.js";

// Utilizamos los resúmenes reales del backend para habilitar una sesión.
// No alcanza con que aparezca en el calendario ni con que haya pasado su horario.
export function hayPodio(datos, tipo) {
  return (
    Array.isArray(datos?.resultados?.[tipo]) &&
    datos.resultados[tipo].length > 0
  );
}

// Evitar pedir resultados de prácticas antes de que puedan estar publicados.
// Se asumen 60 min para FP1/FP2/FP3 y 45 min para clasificación sprint,
// más 5 minutos de margen desde el final previsto de cada sesión.
export function puedeConsultarPracticas(carrera, ahora = Date.now()) {
  if (!carrera) return false;
  const sesiones = [
    [carrera.FirstPractice, 60],
    [carrera.SecondPractice, 60],
    [carrera.ThirdPractice, 60],
    [carrera.SprintQualifying || carrera.SprintShootout, 45],
  ];
  const cierres = sesiones.flatMap(([sesion, minutos]) => {
    if (!sesion?.date || !sesion?.time) return [];
    const hora = String(sesion.time).trim();
    const horaUTC = /(?:Z|[+-]\d{2}:\d{2})$/i.test(hora) ? hora : `${hora}Z`;
    const inicio = Date.parse(`${sesion.date}T${horaUTC}`);
    return Number.isFinite(inicio) ? [inicio + (minutos + 5) * MINUTO] : [];
  });
  // Si faltan horarios no consultar un fin de semana futuro.
  const fechaGP = Date.parse(`${carrera.date}T00:00:00Z`);
  return cierres.length ? ahora >= Math.min(...cierres) : !Number.isFinite(fechaGP) || ahora >= fechaGP - 3 * 86400000;
}


// El calendario no implica que una sesión ya se haya disputado.
export function puedeConsultarResultados(carrera, ahora = Date.now()) {
  if (!carrera) return false;
  const sesiones = [carrera.Qualifying, carrera.Sprint, carrera];
  const fechas = sesiones.flatMap(s => {
    if (!s?.date || !s.time) return [];
    const hora = /(?:Z|[+-]\d{2}:\d{2})$/i.test(s.time) ? s.time : s.time + "Z";
    const inicio = Date.parse(`${s.date}T${hora}`);
    return Number.isFinite(inicio) ? [inicio] : [];
  });
  if (fechas.length) return ahora >= Math.min(...fechas);
  const fechaGP = Date.parse(`${carrera.date}T00:00:00Z`);
  return !Number.isFinite(fechaGP) || ahora >= fechaGP;
}
