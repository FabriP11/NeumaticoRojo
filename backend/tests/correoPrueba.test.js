const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')

function crearControlador ({ correoActivo = 1, filasAfectadas = 1, fallaResend = false } = {}) {
  const peticiones = []
  const envios = []
  const db = {
    async execute (sql, parametros) {
      peticiones.push({ sql, parametros })
      if (sql.includes('SELECT u.correo')) return [[{ correo: 'usuario@example.com', correo_activo: correoActivo }]]
      if (sql.includes('UPDATE pruebas_correo') && sql.includes('intentos_dia')) return [{ affectedRows: filasAfectadas }]
      return [{ affectedRows: 1 }]
    }
  }
  const deps = {
    '../models/db': db,
    '../services/telegramBot': {},
    '../services/recordatoriosCorreo': {
      destinatarioPermitido: () => true,
      enviarCorreoPrueba: async (opciones) => {
        envios.push(opciones)
        if (fallaResend) throw new Error('API rechazada')
        return 'correo-id-123'
      }
    }
  }
  const module = { exports: {} }
  const ruta = path.resolve(__dirname, '../controllers/notificaciones.js')
  const codigo = fs.readFileSync(ruta, 'utf8')
  vm.runInNewContext(codigo, {
    module, exports: module.exports,
    require: (id) => deps[id],
    process: { env: { RESEND_API_KEY: 'dummy' } },
    console: { log () {}, error () {} }
  }, { filename: ruta })
  return { controlador: module.exports.probarCorreo, envios, peticiones }
}

function respuesta () {
  return {
    codigo: 200, cuerpo: null,
    status (codigo) { this.codigo = codigo; return this },
    set () { return this },
    json (cuerpo) { this.cuerpo = cuerpo; return this }
  }
}

test('el correo solo se envía a la dirección del usuario autenticado', async () => {
  const { controlador, envios, peticiones } = crearControlador()
  const res = respuesta()
  await controlador({ idUsuario: 42, body: { destinatario: 'intruso@example.com' } }, res)
  assert.equal(res.codigo, 200)
  assert.equal(envios.length, 1)
  assert.equal(envios[0].destinatario, 'usuario@example.com')
  assert.ok(peticiones.some(({ sql }) => sql.includes('UPDATE pruebas_correo')))
})

test('el límite rechaza un segundo intento antes de llamar a Resend', async () => {
  const { controlador, envios } = crearControlador({ filasAfectadas: 0 })
  const res = respuesta()
  await controlador({ idUsuario: 42 }, res)
  assert.equal(res.codigo, 429)
  assert.equal(envios.length, 0)
})

test('un fallo de Resend responde con error y se registra en MySQL', async () => {
  const { controlador, envios, peticiones } = crearControlador({ fallaResend: true })
  const res = respuesta()
  await controlador({ idUsuario: 42 }, res)
  assert.equal(res.codigo, 502)
  assert.equal(envios.length, 1)
  assert.ok(peticiones.some(({ sql }) => sql.includes('SET ultimo_error = ?')))
})

test('el canal de correo desactivado bloquea la prueba', async () => {
  const { controlador, envios } = crearControlador({ correoActivo: 0 })
  const res = respuesta()
  await controlador({ idUsuario: 42 }, res)
  assert.equal(res.codigo, 409)
  assert.equal(envios.length, 0)
})
