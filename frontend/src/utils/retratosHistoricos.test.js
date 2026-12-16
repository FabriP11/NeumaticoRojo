import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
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

// Los IDs y equipos se contrastaron con DriverStandings de Jolpica, 16/12/2026.
// Cada foto se comprueba contra el archivo real distribuido por Vite.
test('los 24 perfiles con foto de su escudería de 2026 resuelven un AVIF existente', () => {
  const pilotos = [
    ['antonelli', 'mercedes', 'kimi'],
    ['max_verstappen', 'red_bull', 'max'],
    ['russell', 'mercedes', 'george'],
    ['norris', 'mclaren', 'lando'],
    ['hamilton', 'ferrari', 'lewis'],
    ['leclerc', 'ferrari', 'charles'],
    ['piastri', 'mclaren', 'oscar'],
    ['hadjar', 'red_bull', 'isaak'],
    ['lawson', 'rb', 'liam'],
    ['gasly', 'alpine', 'gasly'],
    ['arvid_lindblad', 'rb', 'arvid'],
    ['colapinto', 'alpine', 'franco'],
    ['bearman', 'haas', 'oliver'],
    ['bortoleto', 'audi', 'gabriel'],
    ['hulkenberg', 'audi', 'nico'],
    ['sainz', 'williams', 'sainz'],
    ['ocon', 'haas', 'ocon'],
    ['alonso', 'aston_martin', 'alonso'],
    ['albon', 'williams', 'albon'],
    ['ryo_hirakawa', 'haas', 'hirakawa'],
    ['stroll', 'aston_martin', 'lance'],
    ['bottas', 'cadillac', 'bottas'],
    ['perez', 'cadillac', 'checo'],
    ['rafael_camara', 'haas', 'camara'],
  ];
  for (const [id, equipo, archivo] of pilotos) {
    const primera = rutas(id, equipo, 2026)[0];
    assert.equal(primera.src, '/pilotos/2026/' + archivo + '.avif', id);
    assert.ok(existsSync(new URL('../../public' + primera.src, import.meta.url)), id);
  }
});
test('Max también conserva los nombres históricos corto y completo sin mezclar escuderías', () => {
  const historicos = rutas('max_verstappen', 'red_bull', 2024);
  assert.deepEqual(historicos.map(r => r.src), [
    '/pilotos/2024/red_bull/max_verstappen.avif',
    '/pilotos/2024/red_bull/verstappen.avif',
    '/pilotos/2026/max.avif',
  ]);
  assert.equal(rutas('verstappen', 'red_bull', 2026)[0].src, '/pilotos/2026/max.avif');
  assert.ok(!rutas('max_verstappen', 'toro_rosso', 2016).some(r => r.anioFoto === '2026'));
});
test('Tsunoda no muestra el uniforme Red Bull si la clasificación lo sitúa en Racing Bulls', () => {
  assert.deepEqual(rutas('tsunoda', 'rb', 2026), [
    { src: '/pilotos/2026/racing_bulls/tsunoda.avif', anioFoto: '2026' },
  ]);
  assert.equal(rutas('tsunoda', 'red_bull', 2025).at(-1).src, '/pilotos/2026/tsunoda.avif');
});
