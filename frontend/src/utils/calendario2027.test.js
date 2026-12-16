import test from "node:test";
import assert from "node:assert/strict";
import { temporadasCalendario, temporadaCalendarioInicial, temporadaCalendarioSeleccionada, obtenerTemporadaActual } from "./temporadas.js";
import { puedeConsultarResultados, puedeConsultarPracticas } from "./disponibilidadResultados.js";
import { vigenciaCalendario, MINUTO } from "./cachePublica.js";
import { obtenerSesiones } from "./sesionesF1.js";
import { BANDERAS, formatearHora } from "./raceWeekPresentacion.js";
import { obtenerImagenCircuito } from "./imagenesCircuitos.js";

const fecha = new Date("2026-12-16T15:00:00Z");
const gp = {
  season: "2027", round: "1", date: "2027-03-14", time: "15:00:00Z",
  FirstPractice: { date: "2027-03-12", time: "11:30:00Z" },
  SprintQualifying: { date: "2027-03-12", time: "15:30:00Z" },
  Sprint: { date: "2027-03-13", time: "12:00:00Z" },
  Qualifying: { date: "2027-03-13", time: "16:00:00Z" },
};
test("2027 se habilita en calendario antes de enero, preservando el año real y 2020–2026", () => {
  assert.deepEqual(temporadasCalendario(fecha), ["2027", "2026", "2025", "2024", "2023", "2022", "2021", "2020"]);
  assert.equal(temporadaCalendarioInicial(fecha), "2027");
  assert.equal(temporadaCalendarioSeleccionada("2027", fecha), "2027");
  assert.equal(temporadaCalendarioSeleccionada("2099", fecha), "2026");
  assert.equal(obtenerTemporadaActual(fecha), "2026");
});
test("horarios normalizados se muestran en hora argentina y conservan las cinco sesiones Sprint", () => {
  const sesiones = obtenerSesiones(gp);
  assert.deepEqual(sesiones.map(s => s.abreviatura), ["FP1", "SQ", "SPR", "Q", "GP"]);
  assert.equal(formatearHora(sesiones[0].inicio), "08:30");
  assert.equal(formatearHora(sesiones.at(-1).inicio), "12:00");
});
test("un GP futuro no dispara peticiones de resultados ni prácticas", () => {
  assert.equal(puedeConsultarResultados(gp, fecha.getTime()), false);
  assert.equal(puedeConsultarPracticas(gp, fecha.getTime()), false);
  assert.equal(puedeConsultarPracticas(gp, Date.parse("2027-03-12T12:35:00Z")), true);
  assert.equal(puedeConsultarResultados(gp, Date.parse("2027-03-13T12:00:00Z")), true);
  assert.equal(puedeConsultarPracticas({ date: gp.date }, fecha.getTime()), false);
});
test("el respaldo OpenF1 y los vacíos no se congelan en caché", () => {
  assert.equal(vigenciaCalendario("2027", { fuente: "OpenF1", carreras: [gp] }), 30 * MINUTO);
  assert.equal(vigenciaCalendario("2027", { fuente: "Jolpica/OpenF1", carreras: [gp] }), 30 * MINUTO);
  assert.equal(vigenciaCalendario("2026", { carreras: [] }), 30 * MINUTO);
  assert.equal(vigenciaCalendario("2020", { fuente: "Jolpica", carreras: [gp] }), Infinity);
});
test("identificadores de circuitos y banderas respetan los recursos existentes", () => {
  assert.equal(obtenerImagenCircuito("madring"), "/circuitos/madrid.avif");
  assert.equal(obtenerImagenCircuito("vegas"), "/circuitos/vegas.avif");
  assert.equal(BANDERAS.Portugal, "pt");
  assert.equal(BANDERAS.Turkey, "tr");
  assert.equal(BANDERAS.UK, "gb");
  assert.equal(BANDERAS.UAE, "ae");
});
