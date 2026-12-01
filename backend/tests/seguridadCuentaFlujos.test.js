const test = require('node:test')
const assert = require('node:assert/strict')
const Module = require('node:module')

// Node devuelve rutas con \ en Windows y con / en Linux.
function esControladorSeguridadCuenta (archivo) {
  return typeof archivo === 'string' &&
    archivo.replace(/\\/g, '/').endsWith('/controllers/seguridadCuenta.js')
}

function cargarControlador (bd, correo, bcrypt) {
  const original = Module._load
  let controlador
  try {
    Module._load = function (nombre, parent, isMain) {
      const esControlador = esControladorSeguridadCuenta(parent?.filename)
      if (nombre === 'bcryptjs' && esControlador) return bcrypt
      if (nombre === '../models/db' && esControlador) return bd
      if (nombre === '../services/correosCuenta' && esControlador) return correo
      return original.call(this, nombre, parent, isMain)
    }
    delete require.cache[require.resolve('../controllers/seguridadCuenta')]
    controlador = require('../controllers/seguridadCuenta')
  } finally { Module._load = original }
  return controlador
}
function respuesta () {
  return { statusCode: 200, data: null,
    status (code) { this.statusCode = code; return this },
    json (body) { this.data = body; return this } }
}

test('las rutas de Windows y Linux usan el mismo simulador', () => {
  assert.equal(esControladorSeguridadCuenta('C:\\Proyecto\\backend\\controllers\\seguridadCuenta.js'), true)
  assert.equal(esControladorSeguridadCuenta('/home/proyecto/backend/controllers/seguridadCuenta.js'), true)
  assert.equal(esControladorSeguridadCuenta('/home/proyecto/backend/controllers/otro.js'), false)
})

test('recuperación evita enumeración y no envía correo para usuario inexistente', async () => {
  let envios = 0
  const ctrl = cargarControlador({ execute: async () => [[]] }, {
    enviarCorreoCuenta: async () => { envios++ }
  }, { hash: async () => 'hash' })
  const res = respuesta()
  await ctrl.solicitarRecuperacion({ body: { correo: 'inexistente@example.com' } }, res)
  assert.equal(res.statusCode, 200)
  assert.match(res.data.mensaje, /Si el correo está registrado/)
  assert.equal(envios, 0)
})

test('recuperación registra hash y envía token efímero', async () => {
  const consultas = []
  let tokenEnviado
  const bd = { execute: async (sql, args) => {
    consultas.push([sql,args])
    if (sql.startsWith('SELECT id_usuario FROM usuarios')) return [[{ id_usuario: 5 }]]
    if (sql.startsWith('SELECT creado_unix')) return [[]]
    return [{ affectedRows: 1 }]
  } }
  const ctrl = cargarControlador(bd, { enviarCorreoCuenta: async (_,tipo,token) => {
    assert.equal(tipo, 'recuperacion'); tokenEnviado = token
  } }, { hash: async () => 'hash' })
  const res = respuesta()
  await ctrl.solicitarRecuperacion({ body: { correo: 'prueba@example.com' } }, res)
  assert.equal(res.statusCode, 200)
  const insert = consultas.find(([q]) => q.includes('INSERT INTO recuperacion_contrasenas'))
  assert.ok(insert)
  assert.equal(insert[1][0], 5)
  assert.equal(insert[1][1].length, 64)
  assert.notEqual(insert[1][1], tokenEnviado)
  assert.equal(typeof tokenEnviado, 'string')
})

test('restablecer contraseña elimina token y todas las sesiones antes de confirmar', async () => {
  const consultas = []
  let commits = 0
  const conexion = {
    beginTransaction: async () => {},
    commit: async () => { commits++ },
    rollback: async () => { throw new Error('No debería hacer rollback') },
    release: () => {},
    execute: async (sql,args) => {
      consultas.push([sql,args])
      if (sql.startsWith('SELECT id_usuario, expira_unix')) return [[{ id_usuario: 4, expira_unix: 9999999999 }]]
      return [{ affectedRows: 1 }]
    }
  }
  const ctrl = cargarControlador({ getConnection: async () => conexion }, {}, { hash: async () => 'bcrypt-hash' })
  const res = respuesta()
  const { generarToken } = require('../utils/tokensCuenta')
  await ctrl.restablecerContrasena({ body: { token: generarToken(), contrasena: 'NuevaClave123' } }, res)
  assert.equal(res.statusCode, 200)
  assert.equal(commits, 1)
  assert.ok(consultas.some(([sql]) => sql.startsWith('DELETE FROM recuperacion_contrasenas')))
  assert.ok(consultas.some(([sql]) => sql.startsWith('DELETE FROM sesiones_usuarios')))
  assert.ok(consultas.some(([sql,args]) => sql.startsWith('UPDATE usuarios SET contrasena_hash') && args[0] === 'bcrypt-hash'))
})

test('token vencido no modifica contraseña ni sesiones', async () => {
  const consultas = []; let rollbacks = 0
  const conexion = {
    beginTransaction: async () => {},
    rollback: async () => { rollbacks++ },
    release: () => {},
    execute: async (sql) => { consultas.push(sql); return [[{id_usuario: 4, expira_unix: 1}]] }
  }
  const ctrl = cargarControlador({ getConnection: async () => conexion }, {}, { hash: async () => { throw new Error('No se debe hashear') } })
  const { generarToken } = require('../utils/tokensCuenta')
  const res = respuesta()
  await ctrl.restablecerContrasena({ body: { token: generarToken(), contrasena: 'NuevaClave123' } }, res)
  assert.equal(res.statusCode, 400)
  assert.equal(rollbacks, 1)
  assert.equal(consultas.length, 1)
})

test('verificación de correo consume token y guarda estado dentro de transacción', async () => {
  const consultas = []; let commits = 0
  const conexion = {
    beginTransaction: async () => {},
    commit: async () => { commits++ },
    rollback: async () => { throw new Error('Sin rollback esperado') },
    release: () => {},
    execute: async (sql, args) => {
      consultas.push([sql, args])
      if (sql.startsWith('SELECT id_usuario, expira_unix')) return [[{ id_usuario: 8, expira_unix: 9999999999 }]]
      return [{affectedRows: 1}]
    }
  }
  const ctrl = cargarControlador({ getConnection: async () => conexion }, {}, {})
  const { generarToken } = require('../utils/tokensCuenta')
  const res = respuesta()
  await ctrl.verificarCorreo({ body: { token: generarToken() } }, res)
  assert.equal(res.statusCode, 200)
  assert.equal(commits, 1)
  assert.ok(consultas.some(([sql,args]) => sql.startsWith('INSERT IGNORE INTO verificacion_correos') && args[0] === 8))
  assert.ok(consultas.some(([sql]) => sql.startsWith('DELETE FROM tokens_verificacion_correos')))
})
