const test = require('node:test')
const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const observabilidad = require('../middlewares/observabilidad')
test('registra errores sin exponer datos personales ni URL completa', () => {
  const mensajes = []; const original = console.warn
  console.warn = mensaje => mensajes.push(mensaje)
  try {
    const res = new EventEmitter(); res.statusCode = 500
    const req = { method: 'GET', path: '/api/buscar?q=token123', route: { path: '/api/buscar' }, ip: '127.0.0.1' }
    observabilidad(req, res, () => {})
    res.emit('finish')
    assert.equal(mensajes.length, 1)
    assert.equal(JSON.parse(mensajes[0]).ruta, '/api/buscar')
    assert.ok(!mensajes[0].includes('token123'))
    assert.ok(!mensajes[0].includes('127.0.0.1'))
  } finally { console.warn = original }
})
