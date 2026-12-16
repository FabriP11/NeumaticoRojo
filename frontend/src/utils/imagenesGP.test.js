import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { obtenerImagenFondoGP } from './imagenesGP.js';

test('las 24 rondas de 2027 tienen un fondo real en public', () => {
  const circuitos = [
    'bahrain', 'jeddah', 'albert_park', 'suzuka', 'shanghai', 'miami',
    'villeneuve', 'monaco', 'portimao', 'silverstone', 'red_bull_ring',
    'spa', 'hungaroring', 'monza', 'madring', 'baku', 'istanbul',
    'marina_bay', 'americas', 'rodriguez', 'interlagos', 'vegas',
    'losail', 'yas_marina',
  ];
  for (const circuitId of circuitos) {
    const ruta = obtenerImagenFondoGP({ Circuit: { circuitId } });
    assert.ok(ruta && existsSync(new URL('../../public' + ruta, import.meta.url)), circuitId);
  }
});

test('los cuatro fondos nuevos se resuelven por ID, nombre del GP y país', () => {
  const casos = [
    ['bahrain', 'Bahrain Grand Prix', 'Bahrain', 'bahraingp'],
    ['jeddah', 'Saudi Arabian Grand Prix', 'Saudi Arabia', 'saudigp'],
    ['portimao', 'Portuguese Grand Prix', 'Portugal', 'portugalgp'],
    ['istanbul', 'Turkish Grand Prix', 'Turkey', 'turkiagp'],
  ];
  for (const [circuitId, raceName, country, archivo] of casos) {
    const ruta = '/circuitos/calendario/' + archivo + '.avif';
    assert.equal(obtenerImagenFondoGP({ Circuit: { circuitId } }), ruta);
    assert.equal(obtenerImagenFondoGP({ raceName }), ruta);
    assert.equal(obtenerImagenFondoGP({ Circuit: { Location: { country } } }), ruta);
  }
});
