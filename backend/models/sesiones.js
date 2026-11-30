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
    `SELECT id_sesion
     FROM sesiones_usuarios
     WHERE id_sesion = ?
       AND id_usuario = ?
       AND expira_unix > ?
     LIMIT 1`,
    [idSesion, idUsuario, Math.floor(Date.now() / 1000)]
  )
}

function eliminarSesion (idSesion, idUsuario) {
  return db.execute(
    `DELETE FROM sesiones_usuarios
     WHERE id_sesion = ? AND id_usuario = ?`,
    [idSesion, idUsuario]
  )
}

module.exports = {
  crearSesion,
  buscarSesionActiva,
  eliminarSesion
}
