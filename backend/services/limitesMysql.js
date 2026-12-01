const { createHmac } = require('node:crypto')

class LimitesMysql {
  constructor (ambito, { obtenerPool = () => require('../models/db'), ahora = Date.now, secreto = process.env.JWT_SECRET } = {}) {
    if (!/^[a-z_]{1,32}$/.test(ambito) || !secreto) throw new Error('Configuración de límites MySQL inválida')
    this.ambito = ambito
    this.prefix = `nr:${ambito}:`
    this.obtenerPool = obtenerPool
    this.ahora = ahora
    this.secreto = secreto
    this.localKeys = false
  }
  init (opciones) { this.windowMs = opciones.windowMs }
  clave (key) { return createHmac('sha256', this.secreto).update(`nr-limites-v1:${this.ambito}:${key}`).digest('hex') }
  async increment (key) {
    const clave = this.clave(key)
    const ahora = this.ahora()
    const expira = ahora + this.windowMs
    const conexion = await this.obtenerPool().getConnection()
    try {
      await conexion.beginTransaction()
      await conexion.execute(
        `INSERT INTO limites_solicitudes (ambito, clave_hash, cantidad, expira_ms) VALUES (?, ?, 1, ?)
         ON DUPLICATE KEY UPDATE cantidad = IF(expira_ms <= ?, 1, cantidad + 1), expira_ms = IF(expira_ms <= ?, ?, expira_ms)`,
        [this.ambito, clave, expira, ahora, ahora, expira]
      )
      const [filas] = await conexion.execute('SELECT cantidad, expira_ms FROM limites_solicitudes WHERE ambito = ? AND clave_hash = ?', [this.ambito, clave])
      await conexion.commit()
      return { totalHits: Number(filas[0].cantidad), resetTime: new Date(Number(filas[0].expira_ms)) }
    } catch (error) {
      await conexion.rollback().catch(() => {})
      throw error
    } finally { conexion.release() }
  }
  async decrement (key) {
    await this.obtenerPool().execute('UPDATE limites_solicitudes SET cantidad = IF(cantidad > 0, cantidad - 1, 0) WHERE ambito = ? AND clave_hash = ? AND expira_ms > ?', [this.ambito, this.clave(key), this.ahora()])
  }
  async resetKey (key) {
    await this.obtenerPool().execute('DELETE FROM limites_solicitudes WHERE ambito = ? AND clave_hash = ?', [this.ambito, this.clave(key)])
  }
}
function opcionesLimitesMysql (ambito) {
  if (process.env.LIMITES_MYSQL !== 'true') return {}
  return { store: new LimitesMysql(ambito), passOnStoreError: false }
}
async function limpiarLimites (pool, ahora = Date.now()) {
  await pool.execute('DELETE FROM limites_solicitudes WHERE expira_ms <= ? LIMIT 10000', [ahora])
}
module.exports = { LimitesMysql, opcionesLimitesMysql, limpiarLimites }
