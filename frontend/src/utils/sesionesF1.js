// Convertir las fechas y horas UTC de la API
function crearFechaUTC(fecha, hora) {
  if (!fecha || !hora) return null;

  const horaTexto = String(hora).trim();

  const horaConZona = /(?:Z|[+-]\d{2}:\d{2})$/i.test(horaTexto)
    ? horaTexto
    : `${horaTexto}Z`;

  const resultado = new Date(`${fecha}T${horaConZona}`);

  return Number.isNaN(resultado.getTime()) ? null : resultado;
}

// Construir todas las sesiones del Gran Premio
function obtenerSesiones(carrera) {
  const definiciones = [
    ["FirstPractice", "Práctica libre 1", "FP1"],
    ["SecondPractice", "Práctica libre 2", "FP2"],
    ["ThirdPractice", "Práctica libre 3", "FP3"],
    ["SprintQualifying", "Clasificación Sprint", "SQ"],
    ["SprintShootout", "Clasificación Sprint", "SQ"],
    ["Qualifying", "Clasificación", "Q"],
    ["Sprint", "Carrera Sprint", "SPR"],
    ["Carrera", "Carrera", "GP"],
  ];

  const tieneSprintQualifying = Boolean(carrera.SprintQualifying);

  const sesiones = [];

  for (const [clave, nombre, abreviatura] of definiciones) {
    // Evitar duplicar la clasificación Sprint
    if (clave === "SprintShootout" && tieneSprintQualifying) {
      continue;
    }

    const datosSesion =
      clave === "Carrera"
        ? {
            date: carrera.date,
            time: carrera.time,
          }
        : carrera[clave];

    if (!datosSesion?.date) {
      continue;
    }

    const inicio = crearFechaUTC(datosSesion.date, datosSesion.time);

    sesiones.push({
      id: clave,
      nombre,
      abreviatura,
      inicio,
      fecha: datosSesion.date,
    });
  }

  // Ordenar cronológicamente
  sesiones.sort((a, b) => {
    const fechaA = a.inicio?.getTime() ?? Date.parse(`${a.fecha}T12:00:00Z`);

    const fechaB = b.inicio?.getTime() ?? Date.parse(`${b.fecha}T12:00:00Z`);

    return fechaA - fechaB;
  });

  return sesiones;
}

export { crearFechaUTC, obtenerSesiones };
