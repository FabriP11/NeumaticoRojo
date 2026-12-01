const test = require('node:test')
const assert = require('node:assert/strict')
const noCachePrivada = require('../middlewares/noCachePrivada')

function cabeceras (ruta) {
  const valores = {}
  let avanzo = false
  noCachePrivada({ path: ruta }, {
    setHeader (nombre, valor) { valores[nombre] = valor }
  }, () => { avanzo = true })
  return { valores, avanzo }
}

test('rechaza caché privada en sesión, favoritos y notificaciones', () => {
  for (const ruta of [
    '/api/usuario-actual', '/api/login', '/api/logout', '/api/registro',
    '/api/mi-avatar', '/api/mi-cuenta', '/api/correo-verificado',
    '/api/solicitar-verificacion-correo', '/api/verificar-correo',
    '/api/recuperar-contrasena', '/api/restablecer-contrasena', '/api/mis-favoritos', '/api/resumen-favoritos',
    '/api/notificaciones/preferencias', '/api/notificaciones/correo/prueba',
    '/api/importar-resultados', '/api/admin/resumen'
  ]) {
    const { valores, avanzo } = cabeceras(ruta)
    assert.equal(valores['Cache-Control'], 'private, no-store, max-age=0')
    assert.equal(avanzo, true)
  }
})

test('conserva la caché en los datos públicos', () => {
  for (const ruta of ['/api/carreras', '/api/resultados', '/api/opciones-favoritos']) {
    const { valores, avanzo } = cabeceras(ruta)
    assert.deepEqual(valores, {})
    assert.equal(avanzo, true)
  }
})
