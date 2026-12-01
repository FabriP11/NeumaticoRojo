// Medir respuestas lentas/errores sin registrar IP, correo, token ni query string.
function observabilidad (req, res, next) {
  const inicio = process.hrtime.bigint()
  res.once('finish', () => {
    const duracionMs = Math.round(Number(process.hrtime.bigint() - inicio) / 1e6)
    const incidencias = require('../services/incidencias')
    if (res.statusCode >= 500) incidencias.registrar('api_5xx')
    else if (res.statusCode === 429) incidencias.registrar('api_429')
    else if (duracionMs >= 1500) incidencias.registrar('api_lenta')
    if (res.statusCode < 500 && duracionMs < 1500) return
    const ruta = typeof req.route?.path === 'string' ? req.route.path : 'sin-ruta'
    console.warn(JSON.stringify({
      evento: 'api_respuesta', metodo: req.method,
      ruta, estado: res.statusCode, duracionMs
    }))
  })
  next()
}
module.exports = observabilidad
