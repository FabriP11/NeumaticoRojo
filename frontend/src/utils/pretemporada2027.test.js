import test from 'node:test'
import assert from 'node:assert/strict'
import { DIAS_TEST, estadoPretemporada, HORARIOS_PROVISIONALES_2027, horarioProvisional } from './pretemporada2027.js'

const estado = fecha => estadoPretemporada(Date.parse(fecha))
test('pretemporada visible durante el receso con cuatro fechas oficiales', () => {
  const resultado = estado('2026-12-08T15:00:00Z')
  assert.equal(resultado.fase, 'tests')
  assert.equal(resultado.diasHastaTests, 78)
  assert.equal(DIAS_TEST.length, 4)
  assert.ok(resultado.jornadas.every(j => j.estado === 'Próximamente'))
  assert.equal(estado('2026-12-07T12:00:00Z').fase, null)
})
test('la cuenta y las jornadas cambian al día local de Baréin, sin afirmar un horario', () => {
  assert.equal(estado('2027-02-23T20:59:59Z').diasHastaTests, 1)
  const inicio = estado('2027-02-23T21:00:00Z')
  assert.equal(inicio.diasHastaTests, 0)
  assert.equal(inicio.jornadas[0].estado, 'Hoy')
  const ultimo = estado('2027-02-27T12:00:00Z')
  assert.deepEqual(
    ultimo.jornadas.map(j => j.estado),
    ['Jornada pasada', 'Jornada pasada', 'Jornada pasada', 'Hoy']
  )
})
test('tras los tests se prepara el primer GP y después se vuelve al calendario normal', () => {
  const gp = estado('2027-02-27T21:00:00Z')
  assert.equal(gp.fase, 'primer-gp')
  assert.equal(gp.diasHastaGP, 12)
  assert.equal(estado('2027-03-12T10:00:00Z').diasHastaGP, 0)
  assert.equal(estado('2027-03-14T21:00:00Z').fase, null)
  assert.equal(estado('2028-01-01T12:00:00Z').fase, null)
})

test('el mapa de Baréin es un recurso local reutilizable por Race Week', async () => {
  const { obtenerImagenCircuito } = await import('./imagenesCircuitos.js')
  const { existsSync } = await import('node:fs')
  const mapa = obtenerImagenCircuito('bahrain')
  assert.equal(mapa, '/circuitos/bahrain.avif')
  assert.ok(existsSync(new URL(`../../public${mapa}`, import.meta.url)))
})

test('horarios de los cuatro tests en Argentina y rechazo de fechas incompatibles', () => {
  const jornadas = estado('2026-12-16T12:00:00Z').jornadas
  assert.ok(jornadas.every(j => horarioProvisional(j, HORARIOS_PROVISIONALES_2027) === '01:00 – 09:00 (ARG)'))
  assert.equal(horarioProvisional(jornadas[0], []), null)
  assert.equal(horarioProvisional(jornadas[0], [{ numero: 1, inicio: '2027-02-25T04:00:00Z', fin: '2027-02-25T12:00:00Z' }]), null)
})
