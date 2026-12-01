// Esta respuesta no mide la disponibilidad en tiempo real de Jolpica.
// Indica únicamente la fecha del último elemento guardado en la caché propia.
const pool = require('../models/db')
const { sincronizaciones } = require('../services/sincronizaciones')
async function estadoDatos (req, res) {
  try {
    const [[jolpica], [temporadas]] = await Promise.all([
      pool.execute('SELECT MAX(guardado_ms) AS ultimo_ms FROM jolpica_cache'),
      pool.execute('SELECT MAX(anio) AS ultimo_anio FROM temporadas')
    ]).then(resultados => resultados.map(r => r[0]))
    const valor = Number(jolpica?.ultimo_ms)
    const ultimaCache = Number.isSafeInteger(valor) && valor > 0
      ? new Date(valor).toISOString() : null
    res.set('Cache-Control', 'public, max-age=60')
    res.json({
      ultimoGuardadoCacheJolpica: ultimaCache,
      ultimaTemporadaImportada: temporadas?.ultimo_anio == null ? null : Number(temporadas.ultimo_anio),
      sincronizacionesClasificaciones: await sincronizaciones(pool),
      advertencia: 'La fecha corresponde a nuestra caché, no a la publicación oficial de resultados.'
    })
  } catch (_) {
    res.status(503).json({ mensaje: 'No se pudo consultar el estado de los datos' })
  }
}
module.exports = { estadoDatos }
