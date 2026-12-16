const test = require('node:test')
const assert = require('node:assert/strict')
const { crearServicioCalendario, normalizarOpenF1, combinarCalendarios, horarioUTC } = require('../services/calendarioTemporadas')
const { sesionesCalendario } = require('../services/recordatoriosHorarios')

const meeting = (key, circuit, name, extra = {}) => ({ meeting_key: key, circuit_key: circuit, meeting_name: name, year: 2027, ...extra })
const sesion = (key, name, date, extra = {}) => ({ meeting_key: key, session_name: name, date_start: date, year: 2027, ...extra })
const meetings = [meeting(4, 149, 'Saudi Arabian Grand Prix'), meeting(1, 63, 'Pre-Season Testing'),
  meeting(2, 63, 'Bahrain Grand Prix'), meeting(3, 10, 'Australian Grand Prix', { is_cancelled: true })]
const sesiones = [
  sesion(1, 'Day 1', '2027-02-24T04:00:00Z'),
  sesion(4, 'Race', '2027-03-21T21:00:00+03:00'),
  sesion(2, 'Race', '2027-03-14T18:00:00+03:00', { gmt_offset: '03:00:00' }),
  sesion(2, 'Practice 1', '2027-03-12T11:30:00Z'),
  sesion(2, 'Sprint Qualifying', '2027-03-12T15:30:00Z'),
  sesion(2, 'Sprint Shootout', '2027-03-12T15:30:00Z'),
  sesion(2, 'Sprint', '2027-03-13T12:00:00Z'),
  sesion(2, 'Qualifying', '2027-03-13T16:00:00Z'),
  sesion(2, 'Practice 2', '2027-03-12T11:30:00Z', { is_cancelled: true }),
  sesion(3, 'Race', '2027-03-15T12:00:00Z', { is_cancelled: true })
]
const respuesta = carreras => ({ ok: true, json: async () => ({ MRData: { RaceTable: { Races: carreras } } }) })
const paraOpen = async ruta => ruta.startsWith('meetings') ? meetings : sesiones
const datosOpen = () => normalizarOpenF1('2027', meetings, sesiones)

test('normaliza horarios UTC, ordena rondas y no incorpora test ni cancelaciones', () => {
  const carreras = datosOpen()
  assert.deepEqual(carreras.map(gp => [gp.round, gp.Circuit.circuitId]), [['1', 'bahrain'], ['2', 'jeddah']])
  assert.equal(carreras[0].time, '15:00:00Z')
  assert.equal(carreras[0].SprintQualifying.time, '15:30:00Z')
  assert.equal(carreras[0].SprintShootout, undefined)
  assert.equal(carreras[0].SecondPractice, undefined)
  assert.equal(carreras[0].meetingKey, 2)
  assert.deepEqual(horarioUTC('2027-03-14T00:30:00+03:00'), { date: '2027-03-13', time: '21:30:00Z' })
  assert.equal(horarioUTC('2027-03-14T15:00:00'), null)
  const recordatorios = sesionesCalendario(carreras)
  assert.equal(recordatorios.length, 6)
  assert.ok(recordatorios.every(s => s.temporada === 2027 && s.inicio.getUTCMonth() === 2))
})

test('fallback si Jolpica devuelve 200 vacío o error real', async () => {
  for (const jolpica of [async () => respuesta([]), async () => { throw new Error('HTTP 503') },
    async () => ({ ok: true, json: async () => ({}) })]) {
    const consultar = crearServicioCalendario({ jolpica, openF1: paraOpen })
    const datos = await consultar('2027')
    assert.equal(datos.fuente, 'OpenF1')
    assert.equal(datos.carreras.length, 2)
  }
})

test('históricos mantienen los datos originales de Jolpica y no llaman OpenF1', async () => {
  const carrera = { season: '2026', round: '23', Circuit: { circuitId: 'yas_marina' }, date: '2026-12-06' }
  const consultar = crearServicioCalendario({
    jolpica: async () => respuesta([carrera]),
    openF1: async () => assert.fail('No debe consultar OpenF1')
  })
  assert.deepEqual(await consultar('2026'), { temporada: '2026', fuente: 'Jolpica', carreras: [carrera] })
})

test('completa solo horarios faltantes del mismo circuito y fecha, sin duplicar Sprint', () => {
  const principal = { ...datosOpen()[0], meetingKey: undefined, FirstPractice: { date: '2027-03-12' }, time: '16:00:00Z',
    SprintQualifying: undefined, SprintShootout: { date: '2027-03-12' } }
  const mezclado = combinarCalendarios([principal], datosOpen())
  assert.equal(mezclado.fuente, 'Jolpica/OpenF1')
  assert.equal(mezclado.carreras.length, 1)
  assert.equal(mezclado.carreras[0].time, '16:00:00Z')
  assert.equal(mezclado.carreras[0].FirstPractice.time, '11:30:00Z')
  assert.equal(mezclado.carreras[0].SprintQualifying.time, '15:30:00Z')
  assert.equal(mezclado.carreras[0].SprintShootout, undefined)
  assert.deepEqual(combinarCalendarios([{ ...principal, date: '2027-04-01' }], datosOpen()).fuente, 'Jolpica')
})

test('si Jolpica completa 2027 vuelve a ser la fuente preferida sin consultar OpenF1', async () => {
  const completo = datosOpen()[0]
  const carreras = Array.from({ length: 24 }, (_, i) => ({ ...completo, round: String(i + 1) }))
  let publicado = false, llamadasOpen = 0
  const consultar = crearServicioCalendario({
    jolpica: async () => respuesta(publicado ? carreras : []),
    openF1: async ruta => { llamadasOpen++; return paraOpen(ruta) }
  })
  assert.equal((await consultar('2027')).fuente, 'OpenF1')
  publicado = true
  assert.equal((await consultar('2027')).fuente, 'Jolpica')
  assert.equal(llamadasOpen, 2)
})

test('caché OpenF1 comparte solicitudes simultáneas y permite una nueva consulta al expirar', async () => {
  let ahora = 0, llamadas = 0
  const consultar = crearServicioCalendario({
    jolpica: async () => respuesta([]), openF1: async ruta => { llamadas++; return paraOpen(ruta) },
    ahora: () => ahora, vigenciaMs: 100
  })
  const resultados = await Promise.all([consultar('2027'), consultar('2027'), consultar('2027')])
  assert.equal(resultados.length, 3)
  assert.equal(llamadas, 2)
  ahora = 101
  await consultar('2027')
  assert.equal(llamadas, 4)
})

test('no asigna rondas erróneas si falta una carrera ni inventa horarios contradictorios', () => {
  assert.throws(() => normalizarOpenF1('2027', meetings, sesiones.filter(s => s.meeting_key !== 4)), /incompleto/)
  assert.throws(() => normalizarOpenF1('2027', meetings, [...sesiones, sesion(2, 'Race', '2027-03-14T16:00:00Z')]), /contradictorios/)
})

test('si ambos proveedores fallan, informa error; si ambos están vacíos, no inventa carreras', async () => {
  const fallo = crearServicioCalendario({ jolpica: async () => respuesta([]), openF1: async () => { throw new Error('HTTP 503') } })
  await assert.rejects(fallo('2027'), /Calendario 2027 no disponible/)
  const vacio = crearServicioCalendario({ jolpica: async () => respuesta([]), openF1: async () => [] })
  assert.deepEqual((await vacio('2027')).carreras, [])
})

test('publicación parcial: mantiene las rondas restantes solo si coinciden las ya publicadas', () => {
  const base = datosOpen()[0]
  const alternativo = Array.from({ length: 24 }, (_, i) => ({ ...base, round: String(i + 1), date: new Date(Date.UTC(2027, 2, 14 + 7 * i)).toISOString().slice(0, 10) }))
  const parcial = [alternativo[0]]
  assert.equal(combinarCalendarios(parcial, alternativo).carreras.length, 24)
  const conflicto = [{ ...parcial[0], round: '2' }]
  assert.equal(combinarCalendarios(conflicto, alternativo).carreras.length, 1)
})

test('respaldo vencido se conserva un tiempo acotado sin martillar OpenF1', async () => {
  let ahora = 0, llamadas = 0, falla = false
  const consultar = crearServicioCalendario({
    jolpica: async () => respuesta([]), openF1: async ruta => {
      llamadas++
      if (falla) throw new Error('HTTP 503')
      return paraOpen(ruta)
    }, ahora: () => ahora, vigenciaMs: 100, respaldoMs: 300
  })
  await consultar('2027')
  ahora = 101
  falla = true
  assert.equal((await consultar('2027')).carreras.length, 2)
  await consultar('2027')
  assert.equal(llamadas, 3)
  ahora = 301
  await assert.rejects(consultar('2027'), /no disponible/)
})

test('pretemporada separada: usa el mismo caché OpenF1 sin sumar rondas y conserva UTC', async () => {
  const { crearServicioCalendario } = require('../services/calendarioTemporadas')
  let llamadas = 0
  const consultar = crearServicioCalendario({
    openF1: async ruta => {
      llamadas++
      return ruta.startsWith('meetings')
        ? [{ year: 2027, meeting_key: 1, meeting_name: 'Pre-Season Testing' }]
        : [{ year: 2027, meeting_key: 1, session_name: 'Day 1', date_start: '2027-02-24T04:00:00+00:00', date_end: '2027-02-24T12:00:00+00:00', gmt_offset: '04:00:00' },
           { year: 2027, meeting_key: 1, session_name: 'Day 2', is_cancelled: true }]
    }
  })
  const datos = await consultar.pretemporada(2027)
  assert.equal(datos.fuente, 'OpenF1')
  assert.deepEqual(datos.jornadas, [{ numero: 1, inicio: '2027-02-24T04:00:00.000Z', fin: '2027-02-24T12:00:00.000Z' }])
  await consultar.pretemporada('2027')
  assert.equal(llamadas, 2)
})
