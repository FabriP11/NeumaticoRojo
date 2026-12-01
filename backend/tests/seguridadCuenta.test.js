const test = require('node:test')
const assert = require('node:assert/strict')
const {
  generarToken,
  hashToken,
  tokenValido,
  contrasenaValida
} = require('../utils/tokensCuenta')
const {
  prepararCorreoCuenta,
  urlPublica
} = require('../services/correosCuenta')

test('token aleatorio de un solo uso: longitud y hash estables', () => {
  const a = generarToken()
  const b = generarToken()
  assert.ok(tokenValido(a))
  assert.ok(tokenValido(b))
  assert.notEqual(a, b)
  assert.equal(hashToken(a).length, 64)
  assert.notEqual(hashToken(a), hashToken(b))
  assert.ok(!tokenValido('token-invalido'))
})
test('contraseña mantiene el límite de 72 bytes de bcrypt', () => {
  assert.ok(contrasenaValida('correcta123'))
  assert.ok(!contrasenaValida('1234567'))
  assert.ok(!contrasenaValida('á'.repeat(40)))
})
test('enlaces correctos en desarrollo y producción', () => {
  const entornoAnterior = process.env.NODE_ENV
  const urlAnterior = process.env.PUBLIC_SITE_URL

  try {
    process.env.NODE_ENV = 'development'

    assert.equal(urlPublica(), 'http://localhost:5173')

    process.env.NODE_ENV = 'production'
    process.env.PUBLIC_SITE_URL = 'https://neumaticorojo.com'

    assert.equal(urlPublica(), 'https://neumaticorojo.com')

    const token = generarToken()
    const correo = prepararCorreoCuenta('recuperacion', token)

    assert.ok(correo.html.includes('/restablecer-contrasena?token='))
    assert.ok(correo.text.includes(token))

    const verificar = prepararCorreoCuenta('verificacion', token)
    assert.ok(verificar.text.includes('/verificar-correo?token='))

    process.env.PUBLIC_SITE_URL = 'http://localhost:5173'

    assert.throws(() => urlPublica(), /PUBLIC_SITE_URL/)
  } finally {
    if (entornoAnterior === undefined) {
      delete process.env.NODE_ENV
    } else {
      process.env.NODE_ENV = entornoAnterior
    }

    if (urlAnterior === undefined) {
      delete process.env.PUBLIC_SITE_URL
    } else {
      process.env.PUBLIC_SITE_URL = urlAnterior
    }
  }
})
