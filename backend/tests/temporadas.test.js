const test = require('node:test')
const assert = require('node:assert/strict')
const { temporadaActual, temporadaPorDefecto } = require('../config/temporadas')

test('2027 inicia con el cambio de año en Argentina, no con UTC', () => {
  assert.equal(temporadaActual(new Date('2027-01-01T02:59:59Z')), 2026)
  assert.equal(temporadaActual(new Date('2027-01-01T03:00:00Z')), 2027)
})

test('temporada por defecto es la del año argentino actual', () => {
  assert.equal(temporadaPorDefecto(), String(temporadaActual()))
})

test('modelos de favoritos reciben temporada seleccionada, sin año fijo', async () => {
  const rutaDb = require.resolve('../models/db')
  const anterior = require.cache[rutaDb]
  const llamadas = []
  require.cache[rutaDb] = {
    id: rutaDb,
    filename: rutaDb,
    loaded: true,
    exports: {
      execute: async (sql, params) => {
        llamadas.push({ sql, params })
        return [[{ temporada: 2026 }], []]
      }
    }
  }

  try {
    const modelo = require('../models/favoritos')
    await modelo.ultimaTemporadaParticipaciones(2027)
    await modelo.opcionesPilotos(2027)
    await modelo.opcionesEscuderias(2027)
    assert.deepEqual(llamadas[0].params, [2027])
    assert.deepEqual(llamadas[1].params, [2027, 2027])
    assert.deepEqual(llamadas[2].params, [2027])
    // Compatibilidad con el controlador de avatar que no pasa temporada.
    await modelo.opcionesPilotos()
    assert.match(llamadas[3].sql, /MAX\(anio\)/)
    assert.deepEqual(llamadas[4].params, [2026, 2026])
  } finally {
    if (anterior) require.cache[rutaDb] = anterior
    else delete require.cache[rutaDb]
    delete require.cache[require.resolve('../models/favoritos')]
    delete require.cache[require.resolve('../models/auth')]
  }
})

test('frontend incluye 2027 conservando 2020', async () => {
  const { temporadasHasta, obtenerTemporadaActual } = await import('../../frontend/src/utils/temporadas.js')
  assert.equal(temporadasHasta(2027)[0], '2027')
  assert.equal(temporadasHasta(2027).at(-1), '2020')
  assert.equal(obtenerTemporadaActual(new Date('2027-01-01T02:59:59Z')), '2026')
  assert.equal(obtenerTemporadaActual(new Date('2027-01-01T03:00:00Z')), '2027')
})
