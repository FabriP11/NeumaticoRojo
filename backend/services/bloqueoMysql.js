// Impide que varias réplicas de Railway ejecuten simultáneamente una tarea.
// GET_LOCK es por conexión y no necesita tablas ni permisos de escritura.
// El pool debe tener al menos dos conexiones: una conserva el bloqueo mientras
// los servicios existentes utilizan sus propias conexiones MySQL.
const NOMBRES_PERMITIDOS = new Set([
  'neumaticorojo:recordatorios',
  'neumaticorojo:clasificaciones',
  'neumaticorojo:telegram'
])

async function conBloqueoMysql (nombre, tarea, poolInyectado) {
  if (!NOMBRES_PERMITIDOS.has(nombre) || typeof tarea !== 'function') {
    throw new Error('Bloqueo de tarea inválido')
  }

  const pool = poolInyectado || require('../models/db')
  const conexion = await pool.getConnection()
  let adquirido = false
  let destruida = false
  try {
    const [filas] = await conexion.query('SELECT GET_LOCK(?, 0) AS adquirido', [nombre])
    if (filas?.[0]?.adquirido == null) {
      throw new Error('No se pudo comprobar el bloqueo de MySQL')
    }
    adquirido = Number(filas[0].adquirido) === 1
    if (!adquirido) return { ejecutado: false }

    return { ejecutado: true, resultado: await tarea() }
  } finally {
    if (adquirido) {
      try {
        const [filas] = await conexion.query('SELECT RELEASE_LOCK(?) AS liberado', [nombre])
        if (Number(filas?.[0]?.liberado) !== 1) {
          throw new Error('No se confirmó la liberación')
        }
      } catch (_) {
        // Nunca devolver al pool una conexión cuyo bloqueo no pudo liberarse.
        destruida = true
        conexion.destroy()
        console.error('Bloqueo MySQL: se descartó una conexión no verificable')
      }
    }
    if (!destruida) conexion.release()
  }
}

module.exports = { conBloqueoMysql }
