import test from "node:test";
import assert from "node:assert/strict";
import { navegacionRaceWeek, seleccionarCarreras } from "./seleccionRaceWeek.js";

test("el último GP histórico vuelve a pretemporada con la flecha derecha", () => {
  assert.deepEqual(navegacionRaceWeek(22, 23, false, true), { anterior: "gp", siguiente: "temporada" });
  assert.deepEqual(navegacionRaceWeek(21, 23, false, true), { anterior: "gp", siguiente: "gp" });
  assert.deepEqual(navegacionRaceWeek(0, 23, false, true), { anterior: null, siguiente: "gp" });
});
test("el primer GP de 2027 permite volver a 2026 durante la transición", () => {
  assert.deepEqual(navegacionRaceWeek(0, 24, true), { anterior: "temporada", siguiente: "gp" });
  assert.deepEqual(navegacionRaceWeek(1, 24, true), { anterior: "gp", siguiente: "gp" });
});
test("sin conexión entre temporadas conserva los límites normales", () => {
  assert.deepEqual(navegacionRaceWeek(0, 1), { anterior: null, siguiente: null });
  assert.deepEqual(navegacionRaceWeek(-1, 0, true, true), { anterior: null, siguiente: null });
});
test("el calendario pasado sigue seleccionando la última ronda por defecto", () => {
  const carreras = [{ round: "22", date: "2026-11-29" }, { round: "23", date: "2026-12-06" }];
  assert.equal(seleccionarCarreras(carreras, Date.parse("2027-01-01T12:00:00Z")).carreraPorDefecto, carreras[1]);
});
