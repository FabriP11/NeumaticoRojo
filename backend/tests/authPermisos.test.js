// NeumaticoRojo - pruebas unitarias de autenticacion y permisos.
// No inicia Express, no se conecta a MySQL y no importa datos.
// Usa los controladores y middlewares reales, con un modelo MySQL simulado.
const test = require('node:test')
const assert = require('node:assert/strict')
const { beforeEach, after } = require('node:test')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const { randomUUID } = require('node:crypto')

// Las variables de entorno aqui solo afectan al proceso de pruebas.
const jwtSecretAnterior = process.env.JWT_SECRET
const nodeEnvAnterior = process.env.NODE_ENV
const registroAbiertoAnterior = process.env.REGISTRO_ABIERTO
const codigoInvitacionAnterior = process.env.CODIGO_INVITACION_BETA
const SECRET_PRUEBAS = 'solo-para-pruebas-automaticas-neumaticorojo-2026'
const CODIGO_INVITACION_PRUEBA = 'invitacion-ficticia-solo-para-pruebas-2026'
process.env.JWT_SECRET = SECRET_PRUEBAS
process.env.NODE_ENV = 'test'
// Simular la beta con registro privado, sin usar el código real de Railway.
process.env.REGISTRO_ABIERTO = 'false'
process.env.CODIGO_INVITACION_BETA = CODIGO_INVITACION_PRUEBA

let usuarios = []
let siguienteId = 1
let sesionesActivas = new Map()

// El modulo simulado conserva las firmas de backend/models/auth.js.
const modelSimulado = {
  async registrarUsuario (nombre, email, hash) {
    const duplicado = usuarios.some(
      u =>
        u.nombre_usuario.toLowerCase() === nombre.toLowerCase() ||
        u.correo === email
    )
    if (duplicado) {
      const error = new Error('Registro duplicado (simulado)')
      error.code = 'ER_DUP_ENTRY'
      throw error
    }

    const insertId = siguienteId++
    usuarios.push({
      id_usuario: insertId,
      nombre_usuario: nombre,
      correo: email,
      contrasena_hash: hash,
      rol: 'usuario',
      id_piloto_favorito: null,
      id_escuderia_favorita: null
    })
    return [{ insertId }]
  },

  async buscarCredenciales (identificador) {
    const usuario = usuarios.find(
      u =>
        u.correo === identificador ||
        u.nombre_usuario.toLowerCase() === identificador
    )
    return [usuario ? [{ ...usuario }] : []]
  },

  async buscarUsuarioActual (idUsuario) {
    const usuario = usuarios.find(u => u.id_usuario === idUsuario)
    if (!usuario) return [[]]
    const { contrasena_hash, ...datosPublicos } = usuario
    return [[{ ...datosPublicos }]]
  },

  async buscarRolUsuario (idUsuario) {
    const usuario = usuarios.find(u => u.id_usuario === idUsuario)
    return [usuario ? [{ rol: usuario.rol }] : []]
  }
}

// Impide que el controlador cargue el modelo que conecta a MySQL.
// Esto debe hacerse ANTES de cargar los archivos que lo importan.
const rutaModelo = require.resolve('../models/auth')
const modeloOriginal = require.cache[rutaModelo]
require.cache[rutaModelo] = {
  id: rutaModelo,
  filename: rutaModelo,
  loaded: true,
  exports: modelSimulado
}

// Simular sesiones sin abrir conexiones a MySQL.
const modeloSesionesSimulado = {
  async crearSesion (idSesion, idUsuario, expiraUnix) {
    sesionesActivas.set(idSesion, { idUsuario, expiraUnix })
  },

  async buscarSesionActiva (idSesion, idUsuario) {
    const sesion = sesionesActivas.get(idSesion)
    const activa =
      sesion &&
      sesion.idUsuario === idUsuario &&
      sesion.expiraUnix > Math.floor(Date.now() / 1000)
    const usuario = usuarios.find(u => u.id_usuario === idUsuario)
    return [activa && usuario ? [{ id_sesion: idSesion, expira_unix: sesion.expiraUnix, rol: usuario.rol }] : []]
  },

  async renovarSesion (idSesion, idUsuario, expiraAnterior, expiraNueva) {
    const sesion = sesionesActivas.get(idSesion)
    const coincide = sesion?.idUsuario === idUsuario && sesion.expiraUnix === expiraAnterior
    if (coincide) sesion.expiraUnix = expiraNueva
    return [{ affectedRows: coincide ? 1 : 0 }]
  },
  async eliminarSesion (idSesion, idUsuario) {
    const sesion = sesionesActivas.get(idSesion)
    if (sesion?.idUsuario === idUsuario) sesionesActivas.delete(idSesion)
    return [{ affectedRows: sesion?.idUsuario === idUsuario ? 1 : 0 }]
  }
}

const rutaModeloSesiones = require.resolve('../models/sesiones')
const modeloSesionesOriginal = require.cache[rutaModeloSesiones]
require.cache[rutaModeloSesiones] = {
  id: rutaModeloSesiones,
  filename: rutaModeloSesiones,
  loaded: true,
  exports: modeloSesionesSimulado
}

const auth = require('../controllers/auth')
const requerirSesion = require('../middlewares/requerirSesion')
const requerirAdministrador = require('../middlewares/requerirAdministrador')

after(() => {
  if (modeloOriginal) require.cache[rutaModelo] = modeloOriginal
  else delete require.cache[rutaModelo]
  if (modeloSesionesOriginal)
    require.cache[rutaModeloSesiones] = modeloSesionesOriginal
  else delete require.cache[rutaModeloSesiones]
  if (jwtSecretAnterior === undefined) delete process.env.JWT_SECRET
  else process.env.JWT_SECRET = jwtSecretAnterior
  if (nodeEnvAnterior === undefined) delete process.env.NODE_ENV
  else process.env.NODE_ENV = nodeEnvAnterior
  if (registroAbiertoAnterior === undefined) delete process.env.REGISTRO_ABIERTO
  else process.env.REGISTRO_ABIERTO = registroAbiertoAnterior
  if (codigoInvitacionAnterior === undefined)
    delete process.env.CODIGO_INVITACION_BETA
  else process.env.CODIGO_INVITACION_BETA = codigoInvitacionAnterior
})

beforeEach(() => {
  usuarios = []
  siguienteId = 1
  sesionesActivas = new Map()
})

function crearRespuesta () {
  return {
    statusCode: 200,
    body: null,
    cookieEnviada: null,
    cookieEliminada: null,
    cookiesEnviadas: {},
    cookiesEliminadas: {},
    status (codigo) {
      this.statusCode = codigo
      return this
    },
    json (datos) {
      this.body = datos
      return this
    },
    cookie (nombre, valor, opciones) {
      this.cookieEnviada = { nombre, valor, opciones }
      this.cookiesEnviadas[nombre] = this.cookieEnviada
      return this
    },
    clearCookie (nombre, opciones) {
      this.cookieEliminada = { nombre, opciones }
      this.cookiesEliminadas[nombre] = this.cookieEliminada
      return this
    }
  }
}

async function crearUsuario ({
  nombre = 'piloto_prueba',
  email = 'piloto@ejemplo.test',
  contrasena = 'ClaveSegura123',
  rol = 'usuario'
} = {}) {
  // El hash de la cuenta de prueba se calcula con pocas rondas para acelerar las pruebas.
  const hash = await bcrypt.hash(contrasena, 4)
  const [resultado] = await modelSimulado.registrarUsuario(nombre, email, hash)
  const usuario = usuarios.find(u => u.id_usuario === resultado.insertId)
  usuario.rol = rol
  return usuario
}

function tokenValido (idUsuario) {
  const idSesion = randomUUID()
  const token = jwt.sign(
    { id_usuario: idUsuario, rol: 'usuario' },
    SECRET_PRUEBAS,
    { algorithm: 'HS256', expiresIn: '2h', jwtid: idSesion }
  )
  sesionesActivas.set(idSesion, {
    idUsuario,
    expiraUnix: jwt.decode(token).exp
  })
  return token
}

// Simula la cadena real de la ruta: middleware y después controlador.
async function ejecutarUsuarioActual (req, res) {
  let tareaControlador = null
  await requerirSesion(req, res, () => {
    tareaControlador = auth.usuarioActual(req, res)
  })
  if (tareaControlador) await tareaControlador
}

// REGISTRO: la base de datos solo existe en memoria durante estas pruebas.
test('registro: rechaza campos incompletos sin guardar usuarios', async () => {
  const res = crearRespuesta()
  await auth.registrar({ body: { nombre_usuario: 'abc' } }, res)
  assert.equal(res.statusCode, 400)
  assert.equal(usuarios.length, 0)
})

test('registro: rechaza nombre de usuario invalido', async () => {
  const res = crearRespuesta()
  await auth.registrar(
    {
      body: {
        nombre_usuario: 'a!',
        correo: 'a@ejemplo.test',
        contrasena: 'ClaveSegura123'
      }
    },
    res
  )
  assert.equal(res.statusCode, 400)
})

test('registro: rechaza correo invalido', async () => {
  const res = crearRespuesta()
  await auth.registrar(
    {
      body: {
        nombre_usuario: 'piloto_prueba',
        correo: 'correo-invalido',
        contrasena: 'ClaveSegura123'
      }
    },
    res
  )
  assert.equal(res.statusCode, 400)
})

test('registro: rechaza contrasena demasiado corta', async () => {
  const res = crearRespuesta()
  await auth.registrar(
    {
      body: {
        nombre_usuario: 'piloto_prueba',
        correo: 'a@ejemplo.test',
        contrasena: '123'
      }
    },
    res
  )
  assert.equal(res.statusCode, 400)
})

test('registro: crea usuario, normaliza correo y almacena hash', async () => {
  const res = crearRespuesta()
  await auth.registrar(
    {
      body: {
        nombre_usuario: ' piloto_prueba ',
        correo: ' PILOTO@EJEMPLO.TEST ',
        contrasena: 'ClaveSegura123',
        codigo_invitacion: CODIGO_INVITACION_PRUEBA
      }
    },
    res
  )
  assert.equal(res.statusCode, 201)
  assert.equal(res.body.usuario.nombre_usuario, 'piloto_prueba')
  assert.equal(res.body.usuario.correo, 'piloto@ejemplo.test')
  assert.equal(usuarios.length, 1)
  assert.notEqual(usuarios[0].contrasena_hash, 'ClaveSegura123')
  assert.equal(
    await bcrypt.compare('ClaveSegura123', usuarios[0].contrasena_hash),
    true
  )
  assert.equal('contrasena_hash' in res.body.usuario, false)
})

test('registro: responde 409 si el usuario ya existe', async () => {
  await crearUsuario()
  const res = crearRespuesta()
  await auth.registrar(
    {
      body: {
        nombre_usuario: 'piloto_prueba',
        correo: 'otro@ejemplo.test',
        contrasena: 'ClaveSegura123',
        codigo_invitacion: CODIGO_INVITACION_PRUEBA
      }
    },
    res
  )
  assert.equal(res.statusCode, 409)
  assert.equal(usuarios.length, 1)
})

test('registro: bloquea un registro sin codigo de invitacion', async () => {
  const res = crearRespuesta()
  await auth.registrar(
    {
      body: {
        nombre_usuario: 'sin_invitacion',
        correo: 'sin-invitacion@ejemplo.test',
        contrasena: 'ClaveSegura123'
      }
    },
    res
  )
  assert.equal(res.statusCode, 403)
  assert.equal(usuarios.length, 0)
})

// LOGIN Y JWT.
test('login: rechaza credenciales incompletas con 400', async () => {
  const res = crearRespuesta()
  await auth.iniciarSesion({ body: { correo: '', contrasena: '' } }, res)
  assert.equal(res.statusCode, 400)
})

test('login: usuario inexistente devuelve 401', async () => {
  const res = crearRespuesta()
  await auth.iniciarSesion(
    {
      body: {
        correo: 'nadie@ejemplo.test',
        contrasena: 'ClaveSegura123'
      }
    },
    res
  )
  assert.equal(res.statusCode, 401)
  assert.equal(res.cookieEnviada, null)
})

test('login: contrasena incorrecta devuelve 401', async () => {
  await crearUsuario()
  const res = crearRespuesta()
  await auth.iniciarSesion(
    {
      body: {
        correo: 'piloto@ejemplo.test',
        contrasena: 'Incorrecta123'
      }
    },
    res
  )
  assert.equal(res.statusCode, 401)
  assert.equal(res.cookieEnviada, null)
})

test('login: acepta correo y crea cookie httpOnly con JWT valido', async () => {
  const usuario = await crearUsuario()
  const res = crearRespuesta()
  await auth.iniciarSesion(
    {
      body: {
        correo: ' PILOTO@EJEMPLO.TEST ',
        contrasena: 'ClaveSegura123'
      }
    },
    res
  )
  assert.equal(res.statusCode, 200)
  assert.equal(res.cookieEnviada.nombre, 'nr_sesion')
  assert.equal(res.cookieEnviada.opciones.httpOnly, true)
  assert.equal(res.cookieEnviada.opciones.sameSite, 'lax')
  assert.ok(res.cookieEnviada.opciones.maxAge >= 604799000 && res.cookieEnviada.opciones.maxAge <= 604800000)
  assert.equal(res.cookieEnviada.opciones.secure, false) // NODE_ENV = test
  const datos = jwt.verify(res.cookieEnviada.valor, SECRET_PRUEBAS, {
    algorithms: ['HS256']
  })
  assert.equal(datos.id_usuario, usuario.id_usuario)
  assert.ok(datos.jti)
  assert.equal(datos.tipo_sesion, 'acceso')
  const recuerdo = res.cookiesEnviadas.nr_recordarme
  assert.ok(recuerdo.opciones.httpOnly)
  assert.ok(recuerdo.opciones.maxAge >= 31535999000)
  const datosRecuerdo = jwt.verify(recuerdo.valor, SECRET_PRUEBAS)
  assert.equal(datosRecuerdo.tipo_sesion, 'recuerdo')
  assert.equal(datosRecuerdo.jti, datos.jti)
  assert.equal(sesionesActivas.get(datos.jti).expiraUnix, datosRecuerdo.exp)
  assert.equal(sesionesActivas.get(datos.jti)?.idUsuario, usuario.id_usuario)
  assert.equal('contrasena_hash' in res.body.usuario, false)
})

test('login: permite iniciar sesion por nombre de usuario', async () => {
  await crearUsuario()
  const res = crearRespuesta()
  await auth.iniciarSesion(
    {
      body: {
        correo: 'PILOTO_PRUEBA',
        contrasena: 'ClaveSegura123'
      }
    },
    res
  )
  assert.equal(res.statusCode, 200)
  assert.ok(res.cookieEnviada?.valor)
})

// SESION ACTUAL Y LOGOUT.
test('usuario actual: sin cookie devuelve 401', async () => {
  const res = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: {} }, res)
  assert.equal(res.statusCode, 401)
})

test('usuario actual: JWT invalido devuelve 401', async () => {
  const res = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: { nr_sesion: 'token-invalido' } }, res)
  assert.equal(res.statusCode, 401)
})

test('usuario actual: JWT expirado devuelve 401', async () => {
  const token = jwt.sign({ id_usuario: 1 }, SECRET_PRUEBAS, { expiresIn: -1 })
  const res = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: { nr_sesion: token } }, res)
  assert.equal(res.statusCode, 401)
})

test('usuario actual: devuelve la cuenta existente sin hash', async () => {
  const usuario = await crearUsuario()
  const res = crearRespuesta()
  await ejecutarUsuarioActual(
    { cookies: { nr_sesion: tokenValido(usuario.id_usuario) } },
    res
  )
  assert.equal(res.statusCode, 200)
  assert.equal(res.body.autenticado, true)
  assert.equal(res.body.usuario.id_usuario, usuario.id_usuario)
  assert.equal('contrasena_hash' in res.body.usuario, false)
})

test('usuario actual: cuenta eliminada devuelve 401', async () => {
  const res = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: { nr_sesion: tokenValido(999) } }, res)
  assert.equal(res.statusCode, 401)
})

test('logout: elimina la cookie y revoca la sesion', async () => {
  const usuario = await crearUsuario()
  const token = tokenValido(usuario.id_usuario)
  const idSesion = jwt.decode(token).jti
  const res = crearRespuesta()

  await auth.cerrarSesion({ cookies: { nr_sesion: token } }, res)

  assert.equal(res.statusCode, 200)
  assert.equal(res.cookieEliminada.nombre, 'nr_sesion')
  assert.equal(res.cookieEliminada.opciones.httpOnly, true)
  assert.equal(sesionesActivas.has(idSesion), false)

  const resReuso = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: { nr_sesion: token } }, resReuso)
  assert.equal(resReuso.statusCode, 401)
})

test('logout: funciona sin cookie', async () => {
  const res = crearRespuesta()
  await auth.cerrarSesion({ cookies: {} }, res)
  assert.equal(res.statusCode, 200)
  assert.equal(res.cookieEliminada.nombre, 'nr_sesion')
})

// MIDDLEWARE DE SESION.
test('requerirSesion: bloquea solicitudes sin cookie', async () => {
  const res = crearRespuesta()
  let paso = false
  await requerirSesion({ cookies: {} }, res, () => {
    paso = true
  })
  assert.equal(res.statusCode, 401)
  assert.equal(paso, false)
})

test('requerirSesion: acepta JWT valido y coloca idUsuario', async () => {
  const usuario = await crearUsuario()
  const req = { cookies: { nr_sesion: tokenValido(usuario.id_usuario) } }
  const res = crearRespuesta()
  let paso = false
  await requerirSesion(req, res, () => {
    paso = true
  })
  assert.equal(paso, true)
  assert.equal(req.idUsuario, usuario.id_usuario)
  assert.ok(res.cookiesEnviadas.nr_recordarme)
})

test('requerirSesion: rechaza identificadores de usuario invalidos', async () => {
  const token = tokenValido(0)
  const res = crearRespuesta()
  let paso = false
  await requerirSesion({ cookies: { nr_sesion: token } }, res, () => {
    paso = true
  })
  assert.equal(res.statusCode, 401)
  assert.equal(paso, false)
})

test('requerirSesion: rechaza token valido sin sesion registrada', async () => {
  const token = jwt.sign({ id_usuario: 8 }, SECRET_PRUEBAS, {
    algorithm: 'HS256',
    expiresIn: '2h',
    jwtid: randomUUID()
  })
  const res = crearRespuesta()
  let paso = false
  await requerirSesion({ cookies: { nr_sesion: token } }, res, () => {
    paso = true
  })
  assert.equal(res.statusCode, 401)
  assert.equal(paso, false)
})

test('requerirSesion: rechaza JWT anterior sin jti', async () => {
  const token = jwt.sign({ id_usuario: 8 }, SECRET_PRUEBAS, {
    algorithm: 'HS256',
    expiresIn: '2h'
  })
  const res = crearRespuesta()
  let paso = false
  await requerirSesion({ cookies: { nr_sesion: token } }, res, () => {
    paso = true
  })
  assert.equal(res.statusCode, 401)
  assert.equal(paso, false)
})

// MIDDLEWARE ADMINISTRATIVO: comprueba el rol consultado en el modelo simulado.
test('requerirAdministrador: sin idUsuario devuelve 401', async () => {
  const res = crearRespuesta()
  let paso = false
  await requerirAdministrador({}, res, () => {
    paso = true
  })
  assert.equal(res.statusCode, 401)
  assert.equal(paso, false)
})

test('requerirAdministrador: usuario comun devuelve 403', async () => {
  const usuario = await crearUsuario({ rol: 'usuario' })
  const res = crearRespuesta()
  let paso = false
  await requerirAdministrador({ idUsuario: usuario.id_usuario }, res, () => {
    paso = true
  })
  assert.equal(res.statusCode, 403)
  assert.equal(paso, false)
})

test('requerirAdministrador: rol admin permite continuar', async () => {
  const usuario = await crearUsuario({ rol: 'admin' })
  const res = crearRespuesta()
  let paso = false
  await requerirAdministrador({ idUsuario: usuario.id_usuario }, res, () => {
    paso = true
  })
  assert.equal(paso, true)
})

test('requerirAdministrador: cuenta que ya no existe devuelve 401', async () => {
  const res = crearRespuesta()
  let paso = false
  await requerirAdministrador({ idUsuario: 999 }, res, () => {
    paso = true
  })
  assert.equal(res.statusCode, 401)
  assert.equal(paso, false)
})

const { firmar, ahoraUnix, DURACION_RECUERDO, DURACION_ACCESO, INTERVALO_RENOVACION } = require('../services/sesionPersistente')

test('sesión persistente: recupera acceso sin cookie de siete días y renueva vencimiento', async () => {
  const usuario = await crearUsuario()
  const idSesion = randomUUID()
  const datos = { id_usuario: usuario.id_usuario, jti: idSesion, rol: 'usuario' }
  const expira = ahoraUnix() + DURACION_RECUERDO - INTERVALO_RENOVACION - 60
  sesionesActivas.set(idSesion, { idUsuario: usuario.id_usuario, expiraUnix: expira })
  const recuerdo = firmar(datos, 'recuerdo', expira)
  const res = crearRespuesta()
  const req = { cookies: { nr_recordarme: recuerdo } }
  await ejecutarUsuarioActual(req, res)
  assert.equal(res.statusCode, 200)
  assert.equal(res.body.usuario.id_usuario, usuario.id_usuario)
  assert.ok(res.cookiesEnviadas.nr_sesion)
  assert.ok(res.cookiesEnviadas.nr_recordarme)
  assert.ok(sesionesActivas.get(idSesion).expiraUnix > expira)
  // Cierre manual con solo el recuerdo: las dos cookies y la sesión se revocan.
  const cierre = crearRespuesta()
  await auth.cerrarSesion({ cookies: { nr_recordarme: res.cookiesEnviadas.nr_recordarme.valor } }, cierre)
  assert.ok(cierre.cookiesEliminadas.nr_sesion && cierre.cookiesEliminadas.nr_recordarme)
  assert.equal(sesionesActivas.has(idSesion), false)
  const reuso = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: { nr_recordarme: recuerdo } }, reuso)
  assert.equal(reuso.statusCode, 401)
})

test('sesión persistente: una credencial de recuerdo no sirve como credencial de acceso', async () => {
  const usuario = await crearUsuario()
  const jti = randomUUID()
  const expira = ahoraUnix() + DURACION_RECUERDO
  sesionesActivas.set(jti, { idUsuario: usuario.id_usuario, expiraUnix: expira })
  const recuerdo = firmar({ jti, id_usuario: usuario.id_usuario }, 'recuerdo', expira)
  const res = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: { nr_sesion: recuerdo } }, res)
  assert.equal(res.statusCode, 401)
})

test('administrador: mantiene siete días y no puede ingresar mediante recuerdo', async () => {
  const usuario = await crearUsuario({ rol: 'admin' })
  const res = crearRespuesta()
  await auth.iniciarSesion({ body: { correo: usuario.email || 'piloto@ejemplo.test', contrasena: 'ClaveSegura123' } }, res)
  assert.equal(res.statusCode, 200)
  assert.equal(res.cookiesEnviadas.nr_recordarme, undefined)
  const acceso = jwt.decode(res.cookiesEnviadas.nr_sesion.valor)
  assert.equal(acceso.persistente, false)
  assert.ok(acceso.exp - ahoraUnix() <= DURACION_ACCESO)
  const recuerdo = firmar({ id_usuario: usuario.id_usuario, jti: acceso.jti }, 'recuerdo', acceso.exp)
  const reuso = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: { nr_recordarme: recuerdo } }, reuso)
  assert.equal(reuso.statusCode, 401)
})

test('sesión persistente: un recuerdo anterior a una renovación no se puede usar fuera de la gracia', async () => {
  const usuario = await crearUsuario()
  const jti = randomUUID()
  const expira = ahoraUnix() + DURACION_RECUERDO - 300
  sesionesActivas.set(jti, { idUsuario: usuario.id_usuario, expiraUnix: expira })
  const antiguo = firmar({ jti, id_usuario: usuario.id_usuario }, 'recuerdo', expira - INTERVALO_RENOVACION)
  const res = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: { nr_recordarme: antiguo } }, res)
  assert.equal(res.statusCode, 401)
})

test('sesión persistente: sin recuerdo no se extiende un JWT de acceso nuevo', async () => {
  const usuario = await crearUsuario()
  const jti = randomUUID()
  sesionesActivas.set(jti, { idUsuario: usuario.id_usuario, expiraUnix: ahoraUnix() + DURACION_RECUERDO })
  const acceso = firmar({ jti, id_usuario: usuario.id_usuario, rol: 'usuario' }, 'acceso', ahoraUnix() + 60, true)
  const res = crearRespuesta()
  await ejecutarUsuarioActual({ cookies: { nr_sesion: acceso } }, res)
  assert.equal(res.statusCode, 200)
  assert.equal(res.cookiesEnviadas.nr_recordarme, undefined)
  assert.equal(res.cookiesEnviadas.nr_sesion, undefined)
})
