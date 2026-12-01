const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { LimitesMysql, opcionesLimitesMysql } = require('../services/limitesMysql')
const { crearPersistencia } = require('../services/incidenciasPersistentes')
const { fechaISO, sincronizaciones } = require('../services/sincronizaciones')

test('migración agrega tres tablas sin seleccionar ni borrar bases', () => {
  const sql = fs.readFileSync(path.join(__dirname, '../sql/migraciones/005_cierre_auditoria.sql'), 'utf8').replace(/^--.*$/gm, '')
  assert.equal((sql.match(/CREATE TABLE IF NOT EXISTS/g) || []).length, 3)
  assert.doesNotMatch(sql, /\b(USE|DROP|TRUNCATE|ALTER)\b/i)
})
test('store compartido devuelve contador de SQL y libera conexión', async () => {
  const acciones = []
  const conexion = {
    beginTransaction: async () => acciones.push('begin'),
    execute: async (sql, args) => { acciones.push({ sql, args }); return [[{ cantidad: 3, expira_ms: 2000 }]] },
    commit: async () => acciones.push('commit'),
    rollback: async () => acciones.push('rollback'),
    release: () => acciones.push('release')
  }
  const store = new LimitesMysql('login', { obtenerPool: () => ({ getConnection: async () => conexion }), ahora: () => 1000, secreto: 'prueba' })
  store.init({ windowMs: 1000 })
  assert.deepEqual(await store.increment('203.0.113.5'), { totalHits: 3, resetTime: new Date(2000) })
  assert.equal(acciones[0], 'begin')
  assert.match(acciones[1].sql, /ON DUPLICATE KEY UPDATE/)
  assert.equal(acciones[1].args[1].length, 64)
  assert.ok(!JSON.stringify(acciones).includes('203.0.113.5'))
  assert.deepEqual(acciones.slice(-2), ['commit','release'])
  const otro = new LimitesMysql('registro', { secreto: 'prueba' })
  assert.notEqual(store.clave('misma-ip'), otro.clave('misma-ip'))
  assert.equal(store.clave('misma-ip'), store.clave('misma-ip'))
})
test('store revierte y no permite continuar sin MySQL', async () => {
  const acciones = []
  const conexion = { beginTransaction: async () => {}, execute: async () => { throw new Error('sin DB') }, rollback: async () => acciones.push('rollback'), release: () => acciones.push('release') }
  const store = new LimitesMysql('login', { secreto: 'prueba', obtenerPool: () => ({ getConnection: async () => conexion }) })
  store.init({ windowMs: 1000 })
  await assert.rejects(store.increment('clave'), /sin DB/)
  assert.deepEqual(acciones, ['rollback','release'])
  const anterior = process.env.LIMITES_MYSQL
  try { delete process.env.LIMITES_MYSQL; assert.deepEqual(opcionesLimitesMysql('login'), {}) }
  finally { if (anterior !== undefined) process.env.LIMITES_MYSQL = anterior }
})
test('incidencias persistentes guardan solamente tipo y momento y leen conteos compartidos', async () => {
  const llamadas = []
  const instante = 1000000
  const pool = { execute: async (sql,args) => {
    llamadas.push({ sql,args })
    if (sql.includes('COUNT')) return [[{ tipo:'api_5xx', cantidad:2 }]]
    if (sql.startsWith('SELECT')) return [[{ tipo:'api_5xx', momento_ms:instante }]]
    return [[]]
  } }
  const persistencia = crearPersistencia({ obtenerPool: () => pool, ahora: () => instante })
  assert.equal(await persistencia.registrar('dato-personal'), false)
  assert.equal(await persistencia.registrar('api_5xx'), true)
  assert.deepEqual(llamadas[0].args, ['api_5xx', instante])
  const r = await persistencia.resumen({ ventanaMinutos: 10 })
  assert.equal(r.contadores.api_5xx, 2)
  assert.equal(r.persistente, true)
  assert.equal(r.eventos[0].fecha, new Date(instante).toISOString())
})
test('si falla el historial compartido, informa que usa datos locales', async () => {
  const p = crearPersistencia({ obtenerPool: () => ({ execute: async () => { throw new Error('sin DB') } }) })
  const r = await p.resumen({ persistente: false, instancia: 'actual' })
  assert.equal(r.persistente, false)
  assert.equal(r.persistenciaNoDisponible, true)
})
test('sincronización solo muestra fecha registrada, no una fecha inventada', async () => {
  const anterior = process.env.PERSISTENCIA_OPERATIVA_MYSQL
  const pool = { execute: async (_, args) => { assert.deepEqual(args, [2026]); return [[{ anio: 2026, actualizado_ms: 1000 }]] } }
  try {
    delete process.env.PERSISTENCIA_OPERATIVA_MYSQL
    assert.deepEqual(await sincronizaciones(pool, 2026), [])
    process.env.PERSISTENCIA_OPERATIVA_MYSQL = 'true'
    assert.deepEqual(await sincronizaciones(pool, 2026), [{ temporada: 2026, actualizadoEn: '1970-01-01T00:00:01.000Z' }])
    assert.equal(fechaISO(null), null)
  } finally { if (anterior === undefined) delete process.env.PERSISTENCIA_OPERATIVA_MYSQL; else process.env.PERSISTENCIA_OPERATIVA_MYSQL = anterior }
})
