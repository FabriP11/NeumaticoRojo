const test = require('node:test')
const assert = require('node:assert/strict')
const {
  temporadasRecordatorios, obtenerSesionesRecordatorios, avisarCalendario
} = require('../services/calendariosRecordatorios')

const sesion = (anio, dia) => ({ inicio: new Date(`${anio}-12-${dia}T18:00:00Z`), temporada: anio })

test('solo consulta temporada actual fuera de diciembre', () => {
  assert.deepEqual(temporadasRecordatorios(new Date('2026-11-30T23:59:00Z')), [2026])
  assert.deepEqual(temporadasRecordatorios(new Date('2026-12-01T00:00:00Z')), [2026, 2027])
  assert.deepEqual(temporadasRecordatorios(new Date('2027-01-01T00:00:00Z')), [2027])
})

test('calendario futuro vacío no genera aviso ni impide recordatorios actuales', async () => {
  const consultas = [], avisos = []
  const resultado = await obtenerSesionesRecordatorios({
    ahora: new Date('2026-12-01T02:00:00Z'),
    consultarCalendario: async (anio, opciones) => {
      consultas.push([anio, opciones.permitirVacio])
      return anio === 2026 ? [sesion(2026, '05')] : []
    },
    avisar: texto => avisos.push(texto)
  })
  assert.deepEqual(consultas, [[2026, false], [2027, true]])
  assert.equal(resultado.length, 1)
  assert.deepEqual(avisos, [])
})

test('cuando el futuro ya está publicado incluye sus carreras en orden', async () => {
  const resultado = await obtenerSesionesRecordatorios({
    ahora: new Date('2026-12-01T02:00:00Z'),
    consultarCalendario: async anio => [anio === 2026 ? sesion(2026, '05') : sesion(2027, '15')]
  })
  assert.deepEqual(resultado.map(s => s.temporada), [2026, 2027])
})

test('si falla una temporada, usa la otra y avisa del error real', async () => {
  const avisos = []
  const resultado = await obtenerSesionesRecordatorios({
    ahora: new Date('2026-12-01T02:00:00Z'),
    consultarCalendario: async anio => {
      if (anio === 2026) throw new Error('HTTP 503')
      return [sesion(2027, '15')]
    },
    avisar: texto => avisos.push(texto)
  })
  assert.equal(resultado.length, 1)
  assert.ok(avisos[0].includes('2026'))
  assert.match(avisos[0], /HTTP 503/)
})

test('no ignora un fallo total de calendarios', async () => {
  await assert.rejects(
    obtenerSesionesRecordatorios({
      ahora: new Date('2026-12-01T02:00:00Z'),
      consultarCalendario: async () => [],
      avisar: () => {}
    }),
    /No se pudo consultar el calendario/
  )
})

test('no llena la terminal: avisos idénticos como máximo cada 30 minutos', () => {
  const avisos = []
  const opts = { avisar: texto => avisos.push(texto), reloj: () => 1000000 }
  avisarCalendario(2099, new Error('HTTP 500'), opts)
  avisarCalendario(2099, new Error('HTTP 500'), opts)
  avisarCalendario(2099, new Error('HTTP 500'), { ...opts, reloj: () => 1000000 + 30 * 60 * 1000 })
  assert.equal(avisos.length, 2)
})


test('200 con calendario futuro vacío se omite sin error', async () => {
  const { calendario } = require('../services/calendarioJolpica')
  const consultar = async () => ({ ok: true, json: async () => ({ MRData: { RaceTable: { Races: [] } } }) })
  assert.deepEqual(await calendario(2027, consultar, { permitirVacio: true }), [])
  await assert.rejects(calendario(2026, consultar), /no devolvió calendario/)
})

test('errores HTTP y JSON de calendario malformado nunca se ocultan', async () => {
  const { calendario } = require('../services/calendarioJolpica')
  await assert.rejects(calendario(2027, async () => ({ ok: false, status: 503 }), { permitirVacio: true }), /HTTP 503/)
  await assert.rejects(calendario(2027, async () => ({ ok: true, json: async () => ({}) }), { permitirVacio: true }), /calendario válido/)
})
