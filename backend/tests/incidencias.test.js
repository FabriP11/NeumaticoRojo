const test = require('node:test')
const assert = require('node:assert/strict')
const { crearMonitor } = require('../services/incidencias')

test('registra incidencias sin almacenar IP, correo o URL', () => {
  let instante = Date.parse('2026-12-01T12:00:00Z')
  const monitor = crearMonitor({ ahora: () => instante, avisar: () => {} })
  monitor.registrar('api_5xx')
  monitor.registrar('api_429')
  monitor.registrar('desconocida')
  const salida = monitor.resumen()
  assert.equal(salida.contadores.api_5xx, 1)
  assert.equal(salida.contadores.api_429, 1)
  assert.equal(salida.eventos.length, 2)
  assert.ok(!JSON.stringify(salida).includes('usuario'))
  instante += 11 * 60 * 1000
  assert.equal(monitor.resumen().contadores.api_5xx, 0)
})

test('emite como máximo una alerta de 5xx por media hora', async () => {
  let instante = 100_000_000
  const enviadas = []
  const monitor = crearMonitor({ ahora: () => instante, avisar: (tipo, cantidad) => enviadas.push([tipo, cantidad]) })
  for (let i = 0; i < 10; i++) monitor.registrar('api_5xx')
  await Promise.resolve()
  assert.deepEqual(enviadas, [['api_5xx', 5]])
  instante += 31 * 60 * 1000
  for (let i = 0; i < 5; i++) monitor.registrar('api_5xx')
  await Promise.resolve()
  assert.deepEqual(enviadas, [['api_5xx', 5], ['api_5xx', 5]])
})
