async function limpiar () {
  const pool = require('../models/db')
  if (process.env.PERSISTENCIA_OPERATIVA_MYSQL === 'true') await require('./incidenciasPersistentes').limpiarOperativa(pool)
  if (process.env.LIMITES_MYSQL === 'true') await require('./limitesMysql').limpiarLimites(pool)
}
function iniciarLimpiezaOperativa () {
  if (process.env.PERSISTENCIA_OPERATIVA_MYSQL !== 'true' && process.env.LIMITES_MYSQL !== 'true') return
  const revisar = () => limpiar().catch(() => console.warn('Limpieza operativa no disponible'))
  void revisar()
  const intervalo = setInterval(revisar, 60 * 60 * 1000)
  intervalo.unref()
}
module.exports = { iniciarLimpiezaOperativa }
