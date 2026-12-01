const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')

test('el diagnóstico administrativo exige sesión y rol vigente', () => {
  const ruta = fs.readFileSync(path.join(__dirname, '../routes/administracion.js'), 'utf8')
  assert.match(ruta, /requerirSesion, requerirAdministrador, resumen/)
  assert.doesNotMatch(ruta, /router\.(post|delete|put|patch)\(/)
})
