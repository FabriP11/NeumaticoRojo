const sesiones = require('../models/sesiones')
const {
  COOKIE_ACCESO, COOKIE_RECUERDO, DURACION_ACCESO, DURACION_RECUERDO,
  INTERVALO_RENOVACION, ahoraUnix, esAdministrador, leerCredencial,
  mismaSesion, enviarCredencial, recuerdoVigente
} = require('../services/sesionPersistente')

function rechazar (res) {
  return res.status(401).json({ mensaje: 'La sesión no es válida, expiró o fue revocada' })
}

async function requerirSesion (req, res, next) {
  const acceso = leerCredencial(req.cookies?.[COOKIE_ACCESO], 'acceso')
  let recuerdo = leerCredencial(req.cookies?.[COOKIE_RECUERDO], 'recuerdo')
  if (acceso && !mismaSesion(acceso, recuerdo)) recuerdo = null
  const credencial = acceso || recuerdo
  if (!credencial) return rechazar(res)

  try {
    const buscar = () => sesiones.buscarSesionActiva(credencial.jti, credencial.id_usuario)
    const [filas] = await buscar()
    let fila = filas[0]
    if (!fila) return rechazar(res)

    const ahora = ahoraUnix()
    let expiraBD = Number(fila.expira_unix)
    if (!Number.isInteger(expiraBD) || expiraBD <= ahora) return rechazar(res)
    const administrador = esAdministrador(fila.rol)
    const datos = { jti: credencial.jti, id_usuario: credencial.id_usuario, rol: fila.rol }

    if (administrador) {
      // Nunca establecer una sesión administrativa a partir de un recuerdo.
      // Una cuenta recientemente promovida necesita autenticarse de nuevo.
      if (!acceso || acceso.persistente || !esAdministrador(acceso.rol)) return rechazar(res)
      req.idUsuario = datos.id_usuario
      return next()
    }

    const legado = acceso && acceso.tipo_sesion === undefined
    const recuerdoValido = recuerdoVigente(recuerdo, expiraBD, ahora)
    if (!acceso && !recuerdoValido) return rechazar(res)

    if (legado || recuerdoValido) {
      const debeRenovar = expiraBD - ahora <= DURACION_RECUERDO - INTERVALO_RENOVACION
      if (debeRenovar) {
        const nuevaExpiracion = ahora + DURACION_RECUERDO
        const [actualizado] = await sesiones.renovarSesion(datos.jti, datos.id_usuario, expiraBD, nuevaExpiracion)
        if (actualizado.affectedRows === 1) {
          expiraBD = nuevaExpiracion
        } else {
          // Si la revocación ganó la carrera no se reabre la sesión.
          const [actuales] = await buscar()
          fila = actuales[0]
          if (!fila || esAdministrador(fila.rol)) return rechazar(res)
          expiraBD = Number(fila.expira_unix)
          if (!Number.isInteger(expiraBD) || expiraBD <= ahora || expiraBD < nuevaExpiracion - 120) return rechazar(res)
        }
      }

      const renovarRecuerdo = legado || debeRenovar || recuerdo?.exp !== expiraBD
      if (renovarRecuerdo) {
        enviarCredencial(res, datos, 'recuerdo', expiraBD)
      }
      if (legado || !acceso || acceso.exp - ahora <= 24 * 60 * 60) {
        enviarCredencial(res, datos, 'acceso', Math.min(expiraBD, ahora + DURACION_ACCESO), true)
      }
    }
    // Una credencial de acceso sin la cookie de recuerdo NO puede obtener
    // una sesión de larga duración (salvo los JWT válidos de la versión anterior).
    req.idUsuario = datos.id_usuario
    next()
  } catch (error) {
    console.error('Error al verificar sesión:', error.message)
    return res.status(500).json({ mensaje: 'No se pudo verificar la sesión' })
  }
}

module.exports = requerirSesion
