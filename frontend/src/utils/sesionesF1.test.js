import test from 'node:test';
import assert from 'node:assert/strict';
import { crearFechaUTC, obtenerSesiones } from './sesionesF1.js';
test('normaliza fechas UTC y respeta desplazamientos', () => {
  assert.equal(crearFechaUTC('2026-12-01', '12:00:00Z').toISOString(), '2026-12-01T12:00:00.000Z');
  assert.equal(crearFechaUTC('2026-12-01', '12:00:00').toISOString(), '2026-12-01T12:00:00.000Z');
  assert.equal(crearFechaUTC('2026-12-01', '12:00:00+02:00').toISOString(), '2026-12-01T10:00:00.000Z');
});
test('SprintShootout no se duplica si hay SprintQualifying', () => {
  const fecha = { date: '2026-12-01', time: '12:00:00Z' };
  const sesiones = obtenerSesiones({ date: '2026-12-03', time: '12:00:00Z',
    SprintQualifying: fecha, SprintShootout: fecha, FirstPractice: fecha });
  assert.deepEqual(sesiones.map(x => x.id), ['FirstPractice', 'SprintQualifying', 'Carrera']);
});
