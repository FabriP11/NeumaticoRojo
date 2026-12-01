const test = require('node:test')
const assert = require('node:assert/strict')
const { prepararCorreoCuenta, urlPublica } = require('../services/correosCuenta')

function conEntorno (valor, accion) {
  const anterior = process.env.NODE_ENV
  const anteriorUrl = process.env.PUBLIC_SITE_URL
  try {
    process.env.NODE_ENV = valor
    delete process.env.PUBLIC_SITE_URL
    accion()
  } finally {
    if (anterior === undefined) delete process.env.NODE_ENV
    else process.env.NODE_ENV = anterior
    if (anteriorUrl === undefined) delete process.env.PUBLIC_SITE_URL
    else process.env.PUBLIC_SITE_URL = anteriorUrl
  }
}

test('en desarrollo los enlaces abren el frontend local', () => {
  conEntorno('development', () => {
    assert.equal(urlPublica(), 'http://localhost:5173')
    assert.match(prepararCorreoCuenta('verificacion', 'TOKEN_EJEMPLO').html, /http:\/\/localhost:5173\/verificar-correo\?token=TOKEN_EJEMPLO/)
  })
})

test('en producción usa el dominio verificado', () => {
  conEntorno('production', () => {
    assert.equal(urlPublica(), 'https://neumaticorojo.com')
    assert.match(prepararCorreoCuenta('recuperacion', 'TOKEN_EJEMPLO').html, /https:\/\/neumaticorojo.com\/restablecer-contrasena\?token=TOKEN_EJEMPLO/)
  })
})

test('verificación y recuperación conservan duración, botón y versión texto', () => {
  conEntorno('production', () => {
    const verificar = prepararCorreoCuenta('verificacion', 'abc123')
    const recuperar = prepararCorreoCuenta('recuperacion', 'abc123')
    assert.match(verificar.subject, /Verificá tu correo/)
    assert.match(verificar.html, /60 minutos/)
    assert.match(verificar.text, /verificar-correo\?token=abc123/)
    assert.match(recuperar.subject, /Recuperá tu contraseña/)
    assert.match(recuperar.html, /30 minutos/)
    assert.match(recuperar.text, /restablecer-contrasena\?token=abc123/)
    assert.match(recuperar.html, /CUENTA · SEGURIDAD/)
    assert.match(verificar.html, /Si el botón no funciona/)
  })
})

test('los tokens se escapan dentro del HTML y en la URL', () => {
  conEntorno('production', () => {
    const html = prepararCorreoCuenta('verificacion', '\"<unsafe>&').html
    assert.doesNotMatch(html, /\?token="<unsafe>/)
    assert.match(html, /%3Cunsafe%3E%26/)
  })
})
