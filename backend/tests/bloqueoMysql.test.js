const test = require('node:test')
const assert = require('node:assert/strict')
const { conBloqueoMysql } = require('../services/bloqueoMysql')

function simulador () {
  const estado = { bloqueos: new Set(), liberaciones: 0, conexiones: 0, descartadas: 0 }
  return {
    estado,
    async getConnection () {
      estado.conexiones++
      return {
        async query (sql, [nombre]) {
          if (sql.startsWith('SELECT GET_LOCK')) {
            if (estado.bloqueos.has(nombre)) return [[{ adquirido: 0 }]]
            estado.bloqueos.add(nombre)
            return [[{ adquirido: 1 }]]
          }
          if (sql.startsWith('SELECT RELEASE_LOCK')) {
            estado.bloqueos.delete(nombre)
            estado.liberaciones++
            return [[{ liberado: 1 }]]
          }
          throw new Error('Consulta inesperada')
        },
        release () { estado.conexiones-- },
        destroy () { estado.descartadas++; estado.conexiones-- }
      }
    }
  }
}

test('ejecuta y libera el bloqueo sin retener conexiones', async () => {
  const pool = simulador()
  const resultado = await conBloqueoMysql('neumaticorojo:recordatorios', async () => 42, pool)
  assert.deepEqual(resultado, { ejecutado: true, resultado: 42 })
  assert.equal(pool.estado.liberaciones, 1)
  assert.equal(pool.estado.conexiones, 0)
})

test('dos réplicas no ejecutan simultáneamente el mismo worker', async () => {
  const pool = simulador()
  let finalizar
  const espera = new Promise(resolve => { finalizar = resolve })
  let iniciar
  const iniciado = new Promise(resolve => { iniciar = resolve })
  let ejecutados = 0
  const primero = conBloqueoMysql('neumaticorojo:clasificaciones', async () => {
    ejecutados++
    iniciar()
    await espera
  }, pool)
  await iniciado
  const segundo = await conBloqueoMysql('neumaticorojo:clasificaciones', async () => {
    ejecutados++
  }, pool)
  assert.deepEqual(segundo, { ejecutado: false })
  assert.equal(ejecutados, 1)
  finalizar()
  await primero
  assert.equal(pool.estado.conexiones, 0)
  assert.equal(pool.estado.bloqueos.size, 0)
})

test('un fallo libera el bloqueo para permitir reintentos', async () => {
  const pool = simulador()
  await assert.rejects(
    conBloqueoMysql('neumaticorojo:telegram', async () => { throw new Error('Sin red') }, pool),
    /Sin red/
  )
  const siguiente = await conBloqueoMysql('neumaticorojo:telegram', async () => true, pool)
  assert.equal(siguiente.ejecutado, true)
  assert.equal(pool.estado.conexiones, 0)
})

test('rechaza nombres arbitrarios antes de acceder a MySQL', async () => {
  await assert.rejects(conBloqueoMysql('otra-app', async () => true), /inválido/)
})

test('si MySQL no informa el bloqueo, no ejecuta el trabajo', async () => {
  const pool = {
    async getConnection () {
      return {
        query: async () => [[{ adquirido: null }]],
        release: () => {}
      }
    }
  }
  let llamado = false
  await assert.rejects(
    conBloqueoMysql('neumaticorojo:telegram', async () => { llamado = true }, pool),
    /No se pudo comprobar/
  )
  assert.equal(llamado, false)
})
