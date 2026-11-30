const test = require('node:test')
const assert = require('node:assert/strict')
const { actualizarClasificaciones } = require('../services/clasificacionesWorker')

test('sincroniza la temporada recibida fuera de la solicitud HTTP', async () => {
  const llamado = []
  const resultado = await actualizarClasificaciones(async anio => {
    llamado.push(anio)
    return { temporada: anio }
  }, () => 2027)
  assert.deepEqual(llamado, ['2027'])
  assert.deepEqual(resultado, { temporada: '2027' })
})

test('propaga errores de sincronización para que el worker gestione el reintento', async () => {
  await assert.rejects(
    actualizarClasificaciones(async () => { throw new Error('Sin red') }, () => 2027),
    /Sin red/
  )
})
