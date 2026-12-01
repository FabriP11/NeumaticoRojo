import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { seleccionarCarreras } from "./seleccionRaceWeek.js";
import { puedeConsultarPracticas, hayPodio } from "./disponibilidadResultados.js";
import { temporadasHasta, obtenerTemporadaActual } from "./temporadas.js";

test("tema inicial respeta modo claro y predeterminado oscuro antes de React", () => {
  const codigo = readFileSync(new URL("../../public/tema-inicial.js", import.meta.url), "utf8");
  for (const [valor, esperado] of [["claro", false], ["oscuro", true], [null, true]]) {
    let clase, color;
    const root = { classList: { toggle: (_, v) => { clase = v; } }, style: {} };
    vm.runInNewContext(codigo, {
      localStorage: { getItem: () => valor },
      document: { documentElement: root, querySelector: () => ({ setAttribute: (_, v) => { color = v; } }) },
    });
    assert.equal(clase, esperado);
    assert.equal(root.style.colorScheme, esperado ? "dark" : "light");
    assert.equal(color, esperado ? "#101116" : "#f4f5f8");
  }
});
test("selección de Race Week conserva semana y último GP", () => {
  const gp = { date: "2026-12-06", time: "13:00:00Z", round: "23" };
  assert.equal(seleccionarCarreras([gp], Date.parse("2026-12-01T15:00:00Z")).carreraSemana, gp);
  const final = seleccionarCarreras([gp], Date.parse("2026-12-15T15:00:00Z"));
  assert.equal(final.carreraSemana, undefined);
  assert.equal(final.carreraPorDefecto, gp);
  assert.equal(final.diaSemana, 2);
  assert.equal(seleccionarCarreras([], Date.now()).carreraPorDefecto, undefined);
});
test("prácticas no se solicitan hasta terminar el margen previsto", () => {
  const gp = { FirstPractice: { date: "2026-12-04", time: "10:00:00Z" } };
  assert.equal(puedeConsultarPracticas(gp, Date.parse("2026-12-04T11:04:00Z")), false);
  assert.equal(puedeConsultarPracticas(gp, Date.parse("2026-12-04T11:05:00Z")), true);
  assert.equal(hayPodio({ resultados: { fp1: [] } }, "fp1"), false);
  assert.equal(hayPodio({ resultados: { fp1: [{}] } }, "fp1"), true);
});
test("cambio argentino a 2027 y lista histórica", () => {
  assert.equal(obtenerTemporadaActual(new Date("2027-01-01T02:59:59Z")), "2026");
  assert.equal(obtenerTemporadaActual(new Date("2027-01-01T03:00:00Z")), "2027");
  assert.deepEqual(temporadasHasta(2027), ["2027","2026","2025","2024","2023","2022","2021","2020"]);
});
