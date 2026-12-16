const db = require('./db')

function crearSesion (idSesion, idUsuario, expiraUnix) {
  return db.execute(
    `INSERT INTO sesiones_usuarios
     (id_sesion, id_usuario, expira_unix)
     VALUES (?, ?, ?)`,
    [idSesion, idUsuario, expiraUnix]
  )
}

function buscarSesionActiva (idSesion, idUsuario) {
  return db.execute(
    `SELECT s.id_sesion, s.expira_unix, u.rol
     FROM sesiones_usuarios s
     JOIN usuarios u ON u.id_usuario = s.id_usuario
     WHERE s.id_sesion = ?
       AND s.id_usuario = ?
       AND s.expira_unix > ?
     LIMIT 1`,
    [idSesion, idUsuario, Math.floor(Date.now() / 1000)]
  )
}

// Compare-and-set: no recrear una sesión revocada ni pisar una renovación
// efectuada por otra solicitud concurrente.
function renovarSesion (idSesion, idUsuario, expiraAnterior, expiraNueva) {
  return db.execute(
    `UPDATE sesiones_usuarios SET expira_unix = ?
     WHERE id_sesion = ? AND id_usuario = ?
       AND expira_unix = ? AND expira_unix > ?`,
    [expiraNueva, idSesion, idUsuario, expiraAnterior, Math.floor(Date.now() / 1000)]
  )
}

function eliminarSesion (idSesion, idUsuario) {
  return db.execute(
    `DELETE FROM sesiones_usuarios
     WHERE id_sesion = ? AND id_usuario = ?`,
    [idSesion, idUsuario]
  )
}

module.exports = { crearSesion, buscarSesionActiva, renovarSesion, eliminarSesion }
