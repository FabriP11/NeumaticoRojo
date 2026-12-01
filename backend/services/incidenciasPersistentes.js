const TIPOS = new Set(['api_5xx', 'api_429', 'api_lenta', 'proveedor', 'recordatorios'])
const DIA = 86400000
function crearPersistencia ({ obtenerPool = () => require('../models/db'), ahora = Date.now, maxPendientes = 20 } = {}) {
  let pendientes = 0
  let ultimoAviso = -Infinity
  function registrar (tipo) {
    if (!TIPOS.has(tipo) || pendientes >= maxPendientes) return Promise.resolve(false)
    pendientes++
    return Promise.resolve().then(async () => {
      await obtenerPool().execute('INSERT INTO incidencias_operativas (tipo, momento_ms) VALUES (?, ?)', [tipo, ahora()])
      return true
    }).catch(() => {
      if (ahora() - ultimoAviso >= 30 * 60 * 1000) {
        ultimoAviso = ahora()
        console.warn('No se pudo persistir una incidencia operativa')
      }
      return false
    }).finally(() => { pendientes-- })
  }
  async function resumen (local) {
    try {
      const pool = obtenerPool()
      const [contadores, eventos] = await Promise.all([
        pool.execute('SELECT tipo, COUNT(*) AS cantidad FROM incidencias_operativas WHERE momento_ms >= ? GROUP BY tipo', [ahora() - 600000]),
        pool.execute('SELECT tipo, momento_ms FROM incidencias_operativas ORDER BY momento_ms DESC, id DESC LIMIT 25')
      ])
      const valores = Object.fromEntries([...TIPOS].map(t => [t, 0]))
      for (const fila of contadores[0]) if (TIPOS.has(fila.tipo)) valores[fila.tipo] = Number(fila.cantidad)
      return { ...local, contadores: valores, eventos: eventos[0].map(e => ({ tipo: e.tipo, fecha: new Date(Number(e.momento_ms)).toISOString() })), instancia: 'compartida', persistente: true }
    } catch (_) { return { ...local, persistenciaNoDisponible: true } }
  }
  return { registrar, resumen }
}
async function limpiarOperativa (pool, ahora = Date.now()) {
  await pool.execute('DELETE FROM incidencias_operativas WHERE momento_ms < ? LIMIT 10000', [ahora - 30 * DIA])
}
module.exports = { crearPersistencia, limpiarOperativa }
