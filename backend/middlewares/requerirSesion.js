const jwt = require('jsonwebtoken')
const sesiones = require('../models/sesiones')

async function requerirSesion (req, res, next) {
  const token = req.cookies?.nr_sesion

  if (!token) {
    return res.status(401).json({
      mensaje: 'Debés iniciar sesión'
    })
  }

  let datos

  try {
    datos = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256']
    })
  } catch {
    return res.status(401).json({
      mensaje: 'La sesión no es válida o expiró'
    })
  }

  if (
    !Number.isInteger(datos.id_usuario) ||
    datos.id_usuario < 1 ||
    typeof datos.jti !== 'string'
  ) {
    return res.status(401).json({
      mensaje: 'Sesión inválida'
    })
  }

  try {
    const [filas] = await sesiones.buscarSesionActiva(
      datos.jti,
      datos.id_usuario
    )

    if (filas.length === 0) {
      return res.status(401).json({
        mensaje: 'La sesión fue cerrada o revocada'
      })
    }

    req.idUsuario = datos.id_usuario
    next()
  } catch (error) {
    console.error('Error al verificar sesión:', error.message)

    return res.status(500).json({
      mensaje: 'No se pudo verificar la sesión'
    })
  }
}

module.exports = requerirSesion
