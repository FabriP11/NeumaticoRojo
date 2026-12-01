import test from "node:test";
import assert from "node:assert/strict";
import { formatearHora, calcularCuentaRegresiva, columnasSesion, TIPOS_RESULTADO, diaCalendarioArgentina } from "./raceWeekPresentacion.js";

test("presentación conserva fecha y hora de Argentina", () => {
  assert.equal(formatearHora(new Date("2026-12-06T13:00:00Z")), "10:00");
  assert.equal(diaCalendarioArgentina(new Date("2026-12-06T02:00:00Z")), Date.UTC(2026, 11, 5));
});

test("contador y sesiones conservan sus etiquetas", () => {
  assert.equal(calcularCuentaRegresiva(90_000), "00h 01m 30s");
  assert.equal(TIPOS_RESULTADO.Carrera, "carrera");
  assert.equal(columnasSesion(5, 4), "sm:col-span-2 lg:col-span-3");
});
