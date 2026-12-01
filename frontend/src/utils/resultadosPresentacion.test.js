import test from "node:test";
import assert from "node:assert/strict";
import { archivoBanderaPais, ESTILOS_PODIO_CARRERA } from "./resultadosPresentacion.js";
import { CODIGOS_NACIONALIDAD } from "./nacionalidadesF1.js";

test("banderas de los GP conservan rutas existentes", () => {
  assert.equal(archivoBanderaPais("Great Britain"), "reino_unido");
  assert.equal(archivoBanderaPais("Brazil"), "brasil");
  assert.equal(archivoBanderaPais("Saudi Arabia"), "arabia");
  assert.equal(archivoBanderaPais("Desconocido"), null);
});

test("podio de carrera y nacionalidades conservan la presentación", () => {
  assert.ok(ESTILOS_PODIO_CARRERA[1].background.includes("gradient"));
  assert.equal(CODIGOS_NACIONALIDAD.british, "gb");
  assert.equal(CODIGOS_NACIONALIDAD.argentine, "ar");
});
