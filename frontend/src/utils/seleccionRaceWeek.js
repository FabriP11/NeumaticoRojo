import { diaCalendarioArgentina } from "./raceWeekPresentacion.js";
import { crearFechaUTC } from "./sesionesF1.js";

export function seleccionarCarreras(carrerasOrdenadas, ahora) {
  // Obtener inicio de la semana actual
  // tomando como referencia Argentina
  const hoyArgentina = diaCalendarioArgentina(new Date(ahora));

  const diaSemana = new Date(hoyArgentina).getUTCDay();

  const diferenciaLunes = (diaSemana + 6) % 7;

  const inicioSemana = hoyArgentina - diferenciaLunes * 24 * 60 * 60 * 1000;

  const finSemana = inicioSemana + 7 * 24 * 60 * 60 * 1000;

  // La selección inicial sigue siendo automática, como hasta ahora.
  const carreraSemana = carrerasOrdenadas.find((evento) => {
    const fechaCarrera =
      crearFechaUTC(evento.date, evento.time) ||
      new Date(`${evento.date}T12:00:00Z`);
    const diaCarrera = diaCalendarioArgentina(fechaCarrera);
    return diaCarrera >= inicioSemana && diaCarrera < finSemana;
  });

  const proximaCarrera = carrerasOrdenadas.find((evento) => {
    const fechaCarrera =
      crearFechaUTC(evento.date, evento.time) ||
      new Date(`${evento.date}T23:59:59Z`);
    return fechaCarrera.getTime() >= ahora;
  });

  // Si terminó la temporada, mostrar su último Gran Premio.
  const carreraPorDefecto =
    carreraSemana || proximaCarrera || carrerasOrdenadas.at(-1);

  return { carreraSemana, proximaCarrera, carreraPorDefecto, diaSemana };
}

// Las flechas recorren primero las rondas y solo cruzan de vista en los extremos.
export function navegacionRaceWeek(indice, total, anteriorTemporada = false, siguienteTemporada = false) {
  if (indice < 0 || indice >= total) return { anterior: null, siguiente: null };
  return {
    anterior: indice > 0 ? "gp" : anteriorTemporada ? "temporada" : null,
    siguiente: indice < total - 1 ? "gp" : siguienteTemporada ? "temporada" : null,
  };
}
