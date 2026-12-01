const { temporadaActual } = require('../config/temporadas')
const { conBloqueoMysql } = require('./bloqueoMysql')
const incidencias = require('./incidencias')

const INTERVALO_MS = 15 * 60 * 1000

async function actualizarClasificaciones (sincronizar, obtenerAnio = temporadaActual) {
  // Se carga al ejecutar, no al importar el worker en pruebas aisladas.
  const ejecutar = sincronizar || require('../controllers/importaciones/clasificaciones').sincronizarClasificaciones
  const anio = String(obtenerAnio())
  return ejecutar(anio)
}

function iniciarClasificacionesWorker () {
  let ocupado = false
  async function revisar () {
    if (ocupado) return
    ocupado = true
    try {
      await conBloqueoMysql('neumaticorojo:clasificaciones', actualizarClasificaciones)
    } catch (error) {
      // No interrumpir el servidor web si falla Jolpica o MySQL.
      console.warn('Clasificaciones: actualización automática no disponible:', error.message)
      incidencias.registrar('proveedor')
    } finally {
      ocupado = false
    }
  }

  void revisar()
  const intervalo = setInterval(revisar, INTERVALO_MS)
  return () => clearInterval(intervalo)
}

module.exports = { actualizarClasificaciones, iniciarClasificacionesWorker, INTERVALO_MS }
