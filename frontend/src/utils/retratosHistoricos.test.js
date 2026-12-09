import test from 'node:test';
import assert from 'node:assert/strict';
import { obtenerRetratosHistoricos } from './retratosHistoricos.js';

const rutas = (idPiloto, idEquipo, temporada) => obtenerRetratosHistoricos({ idPiloto, idEquipo, temporada });

test('Russell en Mercedes puede reutilizar el retrato de 2026 si no hay uno del año', () => {
  assert.deepEqual(rutas('russell', 'mercedes', 2023), [
    { src: '/pilotos/2023/mercedes/russell.avif', anioFoto: '2023' },
    { src: '/pilotos/2026/george.avif', anioFoto: '2026' },
  ]);
});
test('Russell en Williams no muestra el uniforme de Mercedes', () => {
  assert.deepEqual(rutas('russell', 'williams', 2021), [
    { src: '/pilotos/2021/williams/russell.avif', anioFoto: '2021' },
  ]);
});
test('Hamilton en Mercedes no reutiliza el uniforme de Ferrari', () => {
  assert.equal(rutas('hamilton', 'mercedes', 2024).length, 1);
  assert.equal(rutas('hamilton', 'ferrari', 2025)[1].src, '/pilotos/2026/lewis.avif');
});
test('no confunde escuderías anteriores con el equipo actual', () => {
  assert.equal(rutas('hulkenberg', 'sauber', 2025).length, 1);
  assert.equal(rutas('lawson', 'alphatauri', 2023).length, 1);
  assert.equal(rutas('lawson', 'rb', 2024)[1].src, '/pilotos/2026/liam.avif');
});
test('conserva la imagen de 2026 sin pedir primero una ruta inexistente', () => {
  assert.equal(rutas('russell', 'mercedes', 2026)[0].src, '/pilotos/2026/george.avif');
});
test('permite nuevos pilotos históricos y no inventa un equipo sin datos', () => {
  assert.deepEqual(rutas('vettel', 'ferrari', 2020), [{ src: '/pilotos/2020/ferrari/vettel.avif', anioFoto: '2020' }]);
  assert.deepEqual(rutas('russell', undefined, 2021), []);
  assert.deepEqual(rutas('../russell', 'mercedes', 2021), []);
  assert.equal(rutas('russell', 'mercedes', 2027).length, 1);
});
