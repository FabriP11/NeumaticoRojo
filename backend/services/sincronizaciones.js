function fechaISO (valor) {
  const ms = Number(valor)
  return Number.isSafeInteger(ms) && ms > 0 && ms <= 8640000000000000
    ? new Date(ms).toISOString() : null
}
async function sincronizaciones (pool, anio) {
  if (process.env.PERSISTENCIA_OPERATIVA_MYSQL !== 'true') return []
  try {
    const [filas] = await pool.execute(
      `SELECT anio, actualizado_ms FROM sincronizaciones_clasificaciones ${anio == null ? 'ORDER BY anio DESC' : 'WHERE anio = ?'}`,
      anio == null ? [] : [anio]
    )
    return filas.map(f => ({ temporada: Number(f.anio), actualizadoEn: fechaISO(f.actualizado_ms) }))
  } catch (_) {
    return [] // no inventar fecha si MySQL o la migración no están disponibles
  }
}
module.exports = { fechaISO, sincronizaciones }
