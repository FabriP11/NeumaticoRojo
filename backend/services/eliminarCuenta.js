// Limpieza de datos privados asociados a una cuenta.
// El controlador abre una transacción antes de llamar a esta función.
const TABLAS_ASOCIADAS = Object.freeze([
  'notificaciones_enviadas_telegram',
  'telegram_vinculaciones',
  'pruebas_correo',
  'notificaciones_enviadas',
  'preferencias_notificaciones',
  'sesiones_usuarios'
])

async function eliminarDatosCuenta (conexion, idUsuario) {
  if (!Number.isInteger(idUsuario) || idUsuario < 1) {
    throw new TypeError('Identificador de usuario inválido')
  }

  for (const tabla of TABLAS_ASOCIADAS) {
    try {
      // Los nombres de tabla son constantes de este módulo, nunca entradas del usuario.
      await conexion.execute(`DELETE FROM ${tabla} WHERE id_usuario = ?`, [idUsuario])
    } catch (error) {
      // Algunas instalaciones antiguas todavía no tienen todas las migraciones.
      if (error.code !== 'ER_NO_SUCH_TABLE') throw error
    }
  }

  const [resultado] = await conexion.execute(
    'DELETE FROM usuarios WHERE id_usuario = ?', [idUsuario]
  )
  if (resultado.affectedRows !== 1) {
    const error = new Error('La cuenta ya no existe')
    error.code = 'CUENTA_NO_ENCONTRADA'
    throw error
  }
}

module.exports = { eliminarDatosCuenta, TABLAS_ASOCIADAS }
