// Los datos de sesión, favoritos y notificaciones no deben quedar en cachés.
// Se conservan las políticas de caché de las API deportivas públicas.
const privadas = new Set([
  '/api/login', '/api/logout', '/api/registro',
  '/api/usuario-actual', '/api/mi-avatar', '/api/mi-cuenta',
  '/api/correo-verificado', '/api/solicitar-verificacion-correo',
  '/api/recuperar-contrasena', '/api/restablecer-contrasena', '/api/verificar-correo',
  '/api/mis-favoritos', '/api/resumen-favoritos'
])

function noCachePrivada (req, res, next) {
  const ruta = req.path
  if (privadas.has(ruta) || ruta.startsWith('/api/notificaciones/') ||
      ruta.startsWith('/api/importar-') || ruta.startsWith('/api/admin/')) {
    res.setHeader('Cache-Control', 'private, no-store, max-age=0')
    res.setHeader('Pragma', 'no-cache')
  }
  next()
}

module.exports = noCachePrivada
