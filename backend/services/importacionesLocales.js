// Ejecución administrativa interna: utiliza los controladores existentes,
// sin hacer peticiones HTTP ni modificar las protecciones de las rutas públicas.
const PASOS = Object.freeze([
  ['escuderias', '../controllers/importaciones/escuderias', 'importarEscuderias'],
  ['pilotos', '../controllers/importaciones/pilotos', 'importarPilotos'],
  ['calendario', '../controllers/importaciones/calendario', 'importarCalendario'],
  ['participaciones', '../controllers/importaciones/participaciones', 'importarParticipaciones'],
  ['sesiones', '../controllers/importaciones/sesiones', 'importarSesiones'],
  ['resultados', '../controllers/importaciones/resultados', 'importarResultados'],
  ['clasificaciones', '../controllers/importaciones/clasificaciones', 'importarClasificaciones']
].map(([nombre, ruta, exportacion]) => ({ nombre, ruta, exportacion })))

function obtenerPasos (hastaPaso) {
  if (!hastaPaso) return PASOS
  const indice = PASOS.findIndex(paso => paso.nombre === hastaPaso)
  if (indice < 0) {
    throw new Error('Paso desconocido: ' + hastaPaso)
  }
  return PASOS.slice(0, indice + 1)
}

// Sustituto mínimo de res para reutilizar las operaciones ya implementadas.
// No escucha peticiones, no acepta cookies y no expone endpoints nuevos.
async function ejecutarControladorInterno (controlador, temporada) {
  let resultado = null
  const res = {
    statusCode: 200,
    status (codigo) {
      this.statusCode = codigo
      return this
    },
    json (datos) {
      resultado = { status: this.statusCode, datos }
      return this
    }
  }
  await controlador({ query: { temporada: String(temporada) } }, res)
  if (!resultado) throw new Error('La importación terminó sin respuesta')
  if (resultado.status >= 400) {
    const motivo = resultado.datos?.mensaje || 'Error en la importación'
    throw new Error(`${motivo} (estado ${resultado.status})`)
  }
  return resultado.datos
}

async function importarTemporadas ({ desde, hasta, hastaPaso, pausaMs = 2000, onPaso = () => {} }) {
  const pasos = obtenerPasos(hastaPaso)
  for (let temporada = desde; temporada <= hasta; temporada++) {
    for (const paso of pasos) {
      const modulo = require(paso.ruta)
      const controlador = modulo[paso.exportacion]
      if (typeof controlador !== 'function') {
        throw new Error(`No existe el controlador para ${paso.nombre}`)
      }
      const resultado = await ejecutarControladorInterno(controlador, temporada)
      onPaso({ temporada, paso: paso.nombre, resultado })
      if (pausaMs > 0) await new Promise(resolve => setTimeout(resolve, pausaMs))
    }
  }
}

module.exports = { obtenerPasos, ejecutarControladorInterno, importarTemporadas }
