const test = require('node:test')
const assert = require('node:assert/strict')
const { validarConsulta } = require('../utils/validarComparativas')

test('admite temporadas razonables y categorías conocidas', () => {
  assert.deepEqual(validarConsulta({ temporada: '2026', categoria: 'pilotos' }), { temporada: 2026, categoria: 'pilotos' })
  assert.deepEqual(validarConsulta({ temporada: '2020', categoria: 'escuderias' }), { temporada: 2020, categoria: 'escuderias' })
  assert.equal(validarConsulta({ temporada: '2100', categoria: 'pilotos' }), null)
  assert.equal(validarConsulta({ temporada: '2026 OR 1=1', categoria: 'pilotos' }), null)
  assert.equal(validarConsulta({ temporada: '2026', categoria: 'usuarios' }), null)
})
