// Diagnóstico administrativo de solo lectura. No publica correos, IP ni secretos.
const pool = require('../models/db')
const incidencias = require('../services/incidencias')

async function resumen (req, res) {
  res.set('Cache-Control', 'private, no-store, max-age=0')
  try {
    const [db] = await pool.execute('SELECT 1 AS ok')
    const [cache] = await pool.execute('SELECT COUNT(*) AS cantidad, MAX(guardado_ms) AS ultimo_ms FROM jolpica_cache')
    const [notificaciones] = await pool.execute(
      `SELECT estado, COUNT(*) AS cantidad FROM notificaciones_enviadas
       WHERE ultimo_intento >= UTC_TIMESTAMP() - INTERVAL 24 HOUR
       GROUP BY estado`
    )
    res.json({
      consultadoEn: new Date().toISOString(),
      mysql: db[0]?.ok === 1 ? 'conectado' : 'no disponible',
      cacheJolpica: {
        entradas: Number(cache[0]?.cantidad || 0),
        ultimoGuardado: cache[0]?.ultimo_ms ? new Date(Number(cache[0].ultimo_ms)).toISOString() : null
      },
      notificacionesUltimas24h: notificaciones.map(r => ({
        estado: String(r.estado), cantidad: Number(r.cantidad)
      })),
      workers: {
        recordatoriosHabilitados: process.env.RECORDATORIOS_HABILITADOS === 'true',
        clasificacionesHabilitadas: process.env.NODE_ENV === 'production' && process.env.SINCRONIZAR_CLASIFICACIONES !== 'false',
        telegramConfigurado: Boolean(process.env.TELEGRAM_BOT_TOKEN),
        alertasHabilitadas: process.env.ALERTAS_ADMIN_HABILITADAS === 'true'
      },
      incidencias: incidencias.resumen()
    })
  } catch (_) {
    incidencias.registrar('api_5xx')
    res.status(503).json({ mensaje: 'No se pudo consultar el diagnóstico del servidor' })
  }
}
module.exports = { resumen }
