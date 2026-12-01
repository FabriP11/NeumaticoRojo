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
  // Si el calendario no informa los horarios, conservar el comportamiento anterior.
  return !cierres.length || ahora >= Math.min(...cierres);
}

