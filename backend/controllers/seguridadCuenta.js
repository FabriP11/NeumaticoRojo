const bcrypt = require('bcryptjs')
const pool = require('../models/db')
const { generarToken, hashToken, tokenValido, contrasenaValida, ahoraUnix, MINUTO } = require('../utils/tokensCuenta')
const { enviarCorreoCuenta } = require('../services/correosCuenta')

const MENSAJE_NEUTRO = 'Si el correo está registrado, recibirás un enlace con instrucciones.'

function errorBD (error) {
  // No imprimir parámetros SQL, direcciones de correo ni tokens.
  console.error('Seguridad de cuenta:', error.code || error.name || 'Error')
}

async function solicitarRecuperacion (req, res) {
  const correo = typeof req.body?.correo === 'string' ? req.body.correo.trim().toLowerCase() : ''
  if (correo.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    return res.status(400).json({ mensaje: 'Ingresá un correo válido' })
  }
  // Misma respuesta para cuentas existentes e inexistentes.
  try {
    const [usuarios] = await pool.execute('SELECT id_usuario FROM usuarios WHERE correo = ? LIMIT 1', [correo])
    if (usuarios.length) {
      const idUsuario = usuarios[0].id_usuario
      const [vigentes] = await pool.execute(
        'SELECT creado_unix FROM recuperacion_contrasenas WHERE id_usuario = ? LIMIT 1', [idUsuario]
      )
      const ahora = ahoraUnix()
      if (!vigentes.length || Number(vigentes[0].creado_unix) + 15 * MINUTO <= ahora) {
        const token = generarToken()
        const huella = hashToken(token)
        await pool.execute(
          `INSERT INTO recuperacion_contrasenas (id_usuario, token_hash, expira_unix, creado_unix)
           VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE
           token_hash = VALUES(token_hash), expira_unix = VALUES(expira_unix), creado_unix = VALUES(creado_unix)`,
          [idUsuario, huella, ahora + 30 * MINUTO, ahora]
        )
        try {
          await enviarCorreoCuenta(correo, 'recuperacion', token)
        } catch (error) {
          // Eliminar solo el token que falló, nunca uno creado en paralelo.
          await pool.execute('DELETE FROM recuperacion_contrasenas WHERE id_usuario = ? AND token_hash = ?', [idUsuario, huella])
          throw error
        }
      }
    }
    return res.json({ mensaje: MENSAJE_NEUTRO })
  } catch (error) {
    errorBD(error)
    return res.json({ mensaje: MENSAJE_NEUTRO })
  }
}

async function restablecerContrasena (req, res) {
  const { token, contrasena } = req.body || {}
  if (!tokenValido(token) || !contrasenaValida(contrasena)) {
    return res.status(400).json({ mensaje: 'Enlace inválido o contraseña fuera de los límites (8 caracteres, máximo 72 bytes)' })
  }
  let conexion
  try {
    conexion = await pool.getConnection()
    await conexion.beginTransaction()
    const [filas] = await conexion.execute(
      'SELECT id_usuario, expira_unix FROM recuperacion_contrasenas WHERE token_hash = ? LIMIT 1 FOR UPDATE',
      [hashToken(token)]
    )
    if (!filas.length || Number(filas[0].expira_unix) <= ahoraUnix()) {
      await conexion.rollback()
      return res.status(400).json({ mensaje: 'Enlace inválido o vencido' })
    }
    const idUsuario = filas[0].id_usuario
    const hash = await bcrypt.hash(contrasena, 12)
    const [resultado] = await conexion.execute(
      'UPDATE usuarios SET contrasena_hash = ? WHERE id_usuario = ?', [hash, idUsuario]
    )
    if (resultado.affectedRows !== 1) throw new Error('No existe el usuario')
    await conexion.execute('DELETE FROM recuperacion_contrasenas WHERE id_usuario = ?', [idUsuario])
    // Invalida TODAS las sesiones activas tras recuperar contraseña.
    await conexion.execute('DELETE FROM sesiones_usuarios WHERE id_usuario = ?', [idUsuario])
    await conexion.commit()
    return res.json({ mensaje: 'Contraseña actualizada. Iniciá sesión nuevamente.' })
  } catch (error) {
    if (conexion) { try { await conexion.rollback() } catch {} }
    errorBD(error)
    return res.status(503).json({ mensaje: 'No se pudo actualizar la contraseña' })
  } finally { conexion?.release() }
}

async function estadoVerificacion (req, res) {
  try {
    const [filas] = await pool.execute(
      'SELECT id_usuario FROM verificacion_correos WHERE id_usuario = ? LIMIT 1', [req.idUsuario]
    )
    return res.json({ verificado: filas.length > 0 })
  } catch (error) {
    errorBD(error)
    return res.status(503).json({ mensaje: 'No se pudo consultar la verificación' })
  }
}

async function solicitarVerificacion (req, res) {
  try {
    const [filas] = await pool.execute('SELECT correo FROM usuarios WHERE id_usuario = ? LIMIT 1', [req.idUsuario])
    if (!filas.length) return res.status(401).json({ mensaje: 'Cuenta no encontrada' })
    const [verificados] = await pool.execute('SELECT id_usuario FROM verificacion_correos WHERE id_usuario = ?', [req.idUsuario])
    if (verificados.length) return res.json({ mensaje: 'Tu correo ya está verificado' })
    const [vigentes] = await pool.execute(
      'SELECT creado_unix FROM tokens_verificacion_correos WHERE id_usuario = ?', [req.idUsuario]
    )
    const ahora = ahoraUnix()
    if (vigentes.length && Number(vigentes[0].creado_unix) + 5 * MINUTO > ahora) {
      return res.json({ mensaje: 'Ya solicitaste un enlace. Revisá tu correo o esperá unos minutos.' })
    }
    const token = generarToken()
    const huella = hashToken(token)
    await pool.execute(
      `INSERT INTO tokens_verificacion_correos (id_usuario, token_hash, expira_unix, creado_unix)
       VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE
       token_hash=VALUES(token_hash), expira_unix=VALUES(expira_unix), creado_unix=VALUES(creado_unix)`,
      [req.idUsuario, huella, ahora + 60 * MINUTO, ahora]
    )
    try {
      await enviarCorreoCuenta(filas[0].correo, 'verificacion', token)
    } catch (error) {
      await pool.execute('DELETE FROM tokens_verificacion_correos WHERE id_usuario = ? AND token_hash = ?', [req.idUsuario, huella])
      throw error
    }
    return res.json({ mensaje: 'Te enviamos un enlace para verificar tu correo' })
  } catch (error) {
    errorBD(error)
    return res.status(503).json({ mensaje: 'No se pudo enviar el correo. Intentá más tarde.' })
  }
}

async function verificarCorreo (req, res) {
  const { token } = req.body || {}
  if (!tokenValido(token)) return res.status(400).json({ mensaje: 'Enlace inválido' })
  let conexion
  try {
    conexion = await pool.getConnection()
    await conexion.beginTransaction()
    const [filas] = await conexion.execute(
      'SELECT id_usuario, expira_unix FROM tokens_verificacion_correos WHERE token_hash = ? FOR UPDATE',
      [hashToken(token)]
    )
    if (!filas.length || Number(filas[0].expira_unix) <= ahoraUnix()) {
      await conexion.rollback()
      return res.status(400).json({ mensaje: 'Enlace inválido o vencido' })
    }
    await conexion.execute('INSERT IGNORE INTO verificacion_correos (id_usuario) VALUES (?)', [filas[0].id_usuario])
    await conexion.execute('DELETE FROM tokens_verificacion_correos WHERE id_usuario = ?', [filas[0].id_usuario])
    await conexion.commit()
    return res.json({ mensaje: 'Correo verificado correctamente' })
  } catch (error) {
    if (conexion) { try { await conexion.rollback() } catch {} }
    errorBD(error)
    return res.status(503).json({ mensaje: 'No se pudo verificar el correo' })
  } finally { conexion?.release() }
}
module.exports = { solicitarRecuperacion, restablecerContrasena, estadoVerificacion, solicitarVerificacion, verificarCorreo }
