const test = require('node:test')
const assert = require('node:assert/strict')
const { interpretarArgumentos, comprobarBaseLocal } = require('../scripts/importar-temporadas')
const { obtenerPasos, ejecutarControladorInterno } = require('../services/importacionesLocales')

test('sin --ejecutar solo prepara el plan de importación', () => {
  assert.deepEqual(interpretarArgumentos(['2027','2027']), {
    desde: 2027, hasta: 2027, ejecutar: false, hastaPaso: null
  })
})

test('acepta importación parcial hasta calendario', () => {
  const args = interpretarArgumentos(['2027','2027','--hasta-paso','calendario','--ejecutar'])
  assert.equal(args.ejecutar, true)
  assert.deepEqual(obtenerPasos(args.hastaPaso).map(p => p.nombre), [
    'escuderias','pilotos','calendario'
  ])
})

test('rechaza rangos, flags y pasos inválidos', () => {
  assert.throws(() => interpretarArgumentos(['2026']), /inicio y fin/)
  assert.throws(() => interpretarArgumentos(['2027','2026']), /inicio y fin/)
  assert.throws(() => interpretarArgumentos(['2020','2032']), /inicio y fin/)
  assert.throws(() => interpretarArgumentos(['2027','2027','--desconocido']), /inválido/)
  assert.throws(() => obtenerPasos('desconocido'), /desconocido/)
})

test('bloquea Railway y hosts remotos incluso con --ejecutar', () => {
  assert.throws(() => comprobarBaseLocal({ DB_NAME: 'railway', DB_HOST: 'localhost' }), /neumaticorojo/)
  assert.throws(() => comprobarBaseLocal({ DB_NAME: 'neumaticorojo', DB_HOST: 'servidor.remoto' }), /local/)
  assert.throws(() => comprobarBaseLocal({ NODE_ENV: 'production', DB_NAME: 'neumaticorojo', DB_HOST: 'localhost' }), /producción/)
  assert.doesNotThrow(() => comprobarBaseLocal({ DB_NAME: 'neumaticorojo', DB_HOST: '127.0.0.1' }))
})

test('el adaptador interno recibe temporada y reporta la respuesta', async () => {
  const datos = await ejecutarControladorInterno(async (req, res) => {
    assert.equal(req.query.temporada, '2027')
    return res.json({ mensaje: 'Importada' })
  }, 2027)
  assert.equal(datos.mensaje, 'Importada')
})

test('el adaptador detiene la importación cuando falla un paso', async () => {
  await assert.rejects(
    ejecutarControladorInterno(async (_, res) => res.status(409).json({ mensaje: 'Faltan participantes' }), 2027),
    /Faltan participantes.*409/
  )
})
