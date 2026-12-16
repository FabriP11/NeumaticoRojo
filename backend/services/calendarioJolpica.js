const { sesionesCalendario } = require('./recordatoriosHorarios')

async function calendario (temporada, servicioJolpica = require('./jolpicaCache'), { permitirVacio = false } = {}) {
  // En producción, reutilizar el calendario público, incluidos los horarios de OpenF1.
  // Las pruebas y consumidores que inyectan un cliente conservan su aislamiento.
  if (servicioJolpica === require('./jolpicaCache')) {
    const { carreras } = await require('./calendarioTemporadas').consultarCalendario(temporada)
    if (!carreras.length && !permitirVacio) throw new Error('No se devolvió calendario')
    return sesionesCalendario(carreras)
  }
  const respuesta = await servicioJolpica(`https://api.jolpi.ca/ergast/f1/${temporada}.json?limit=100`)
  if (!respuesta.ok) throw new Error(`Jolpica: HTTP ${respuesta.status}`)
  const datos = await respuesta.json()
  const carreras = datos?.MRData?.RaceTable?.Races
  if (!Array.isArray(carreras)) throw new Error('Jolpica no devolvió un calendario válido')
  // La temporada siguiente todavía puede no tener carreras: no es un fallo del proveedor.
  if (!carreras.length && permitirVacio) return []
  if (!carreras.length) throw new Error('Jolpica no devolvió calendario')
  return sesionesCalendario(carreras)
}

module.exports = { calendario }
