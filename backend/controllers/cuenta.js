const bcrypt = require('bcryptjs')
const pool = require('../models/db')
const { eliminarDatosCuenta } = require('../services/eliminarCuenta')

const eliminarCuenta = async (req, res) => {
  const { contrasena, confirmacion } = req.body || {}
  if (typeof contrasena !== 'string' || contrasena.length === 0 ||
      Buffer.byteLength(contrasena, 'utf8') > 72 || confirmacion !== 'ELIMINAR') {
    return res.status(400).json({
      mensaje: 'Ingresá tu contraseña y escribí ELIMINAR para confirmar'
    })
  }

  let conexion
  try {
    conexion = await pool.getConnection()
    await conexion.beginTransaction()

    const [usuarios] = await conexion.execute(
      'SELECT contrasena_hash FROM usuarios WHERE id_usuario = ? LIMIT 1 FOR UPDATE',
      [req.idUsuario]
    )
    if (!usuarios.length) {
      await conexion.rollback()
      return res.status(401).json({ mensaje: 'La cuenta no existe' })
    }

    const valida = await bcrypt.compare(contrasena, usuarios[0].contrasena_hash)
    if (!valida) {
      await conexion.rollback()
      return res.status(403).json({ mensaje: 'Contraseña incorrecta' })
    }

    await eliminarDatosCuenta(conexion, req.idUsuario)
    await conexion.commit()

    res.clearCookie('nr_sesion', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/'
    })
    return res.json({ mensaje: 'Cuenta eliminada correctamente' })
  } catch (error) {
    if (conexion) {
      try { await conexion.rollback() } catch (_) { /* Ya se cerró la transacción */ }
    }
    console.error('No se pudo eliminar la cuenta:', error.code || error.message)
    return res.status(500).json({ mensaje: 'No se pudo eliminar la cuenta' })
  } finally {
    conexion?.release()
  }
}

module.exports = { eliminarCuenta }
