// Calendarios compartidos por recordatorios de correo y Telegram.
// En diciembre, la próxima temporada puede estar anunciada pero sin carreras en Jolpica.
const INTERVALO_AVISO_MS = 30 * 60 * 1000
const ultimosAvisos = new Map()

function temporadasRecordatorios (ahora) {
  const actual = ahora.getUTCFullYear()
  return ahora.getUTCMonth() === 11 ? [actual, actual + 1] : [actual]
}

function avisarCalendario (temporada, error, { avisar = console.warn, reloj = Date.now } = {}) {
  const mensaje = String(error?.message || error)
  const clave = `${temporada}:${mensaje}`
  const instante = reloj()
  const ultimo = ultimosAvisos.get(clave)
  if (ultimo !== undefined && instante - ultimo < INTERVALO_AVISO_MS) return
  ultimosAvisos.set(clave, instante)
  // Evitar crecimiento sin límite del registro de avisos.
  if (ultimosAvisos.size > 30) ultimosAvisos.delete(ultimosAvisos.keys().next().value)
  avisar(`Recordatorios: calendario ${temporada} no disponible: ${mensaje}`)
}

async function obtenerSesionesRecordatorios ({
  ahora = new Date(), consultarCalendario, avisar = console.warn, reloj = Date.now
} = {}) {
  if (typeof consultarCalendario !== 'function') throw new TypeError('Falta consultarCalendario')
  const anioActual = ahora.getUTCFullYear()
  const temporadas = temporadasRecordatorios(ahora)
  const agendas = await Promise.allSettled(temporadas.map(temporada =>
    consultarCalendario(temporada, { permitirVacio: temporada > anioActual })
  ))
  const sesiones = []
  agendas.forEach((resultado, indice) => {
    if (resultado.status === 'rejected') {
      avisarCalendario(temporadas[indice], resultado.reason, { avisar, reloj })
    } else {
      sesiones.push(...resultado.value)
    }
  })
  if (!sesiones.length) throw new Error('No se pudo consultar el calendario para los recordatorios')
  return sesiones.sort((a, b) => a.inicio - b.inicio)
}

module.exports = { temporadasRecordatorios, obtenerSesionesRecordatorios, avisarCalendario }
