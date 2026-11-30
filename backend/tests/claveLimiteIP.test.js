const test = require('node:test')
const assert = require('node:assert/strict')
const claveLimiteIP = require('../middlewares/claveLimiteIP')

function solicitud (ipReal, ipExpress = '10.0.0.5') {
  return {
    get: nombre => (nombre === 'X-Real-IP' ? ipReal : undefined),
    ip: ipExpress,
    socket: { remoteAddress: ipExpress }
  }
}

test('identifica correctamente las IP de los visitantes', () => {
  const anterior = process.env.NODE_ENV

  try {
    process.env.NODE_ENV = 'production'

    const usuario1 = claveLimiteIP(solicitud('203.0.113.10'))
    const usuario2 = claveLimiteIP(solicitud('198.51.100.20'))

    // Visitantes diferentes tienen contadores independientes
    assert.notEqual(usuario1, usuario2)

    // El mismo visitante conserva su identificador
    assert.equal(usuario1, claveLimiteIP(solicitud('203.0.113.10')))

    // Una cabecera inválida utiliza la IP de Express
    assert.equal(
      claveLimiteIP(solicitud('IP-invalida')),
      claveLimiteIP(solicitud(undefined))
    )

    // En desarrollo no confía en X-Real-IP
    process.env.NODE_ENV = 'development'

    assert.equal(
      claveLimiteIP(solicitud('203.0.113.10')),
      claveLimiteIP(solicitud(undefined))
    )
  } finally {
    if (anterior === undefined) {
      delete process.env.NODE_ENV
    } else {
      process.env.NODE_ENV = anterior
    }
  }
})
