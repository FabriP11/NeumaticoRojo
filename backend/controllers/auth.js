// NeumaticoRojo — controlador auth.
const model = require('../models/auth')
const bcrypt = require('bcryptjs')
const { createHash, timingSafeEqual, randomUUID } = require('node:crypto')
const modeloFavoritos = require('../models/favoritos')
const sesiones = require('../models/sesiones')
const {
  COOKIE_ACCESO, COOKIE_RECUERDO, DURACION_ACCESO, DURACION_RECUERDO,
  ahoraUnix, esAdministrador, opcionesCookie, leerCredencial, mismaSesion,
  enviarCredencial, limpiarCookies
} = require('../services/sesionPersistente')

// Por defecto el registro es privado. Solo se abre expresamente en el lanzamiento.
const registroAbierto = () => process.env.REGISTRO_ABIERTO === 'true'

// Respuesta publica para que React muestre u oculte el campo de invitacion.
const configuracionRegistro = (req, res) => {
  res.json({ requiereInvitacion: !registroAbierto() })
}

// Comparar de forma segura el codigo compartido de la beta.
// El codigo se guarda exclusivamente en las variables de entorno del backend.
function validarInvitacion (codigoRecibido) {
  if (registroAbierto()) return null

  const codigoConfigurado = process.env.CODIGO_INVITACION_BETA?.trim()

  // Fallar de forma cerrada: sin codigo valido no permitir registros.
  if (!codigoConfigurado || codigoConfigurado.length < 16) {
    return {
      estado: 503,
      mensaje:
        'El registro por invitacion no esta configurado. Contacta al administrador.'
    }
  }

  if (
    typeof codigoRecibido !== 'string' ||
    codigoRecibido.length > 256 ||
    !codigoRecibido.trim()
  ) {
    return { estado: 403, mensaje: 'Codigo de invitacion incorrecto' }
  }

  const hashRecibido = createHash('sha256')
    .update(codigoRecibido.trim())
    .digest()
  const hashEsperado = createHash('sha256').update(codigoConfigurado).digest()

  if (!timingSafeEqual(hashRecibido, hashEsperado)) {
    return { estado: 403, mensaje: 'Codigo de invitacion incorrecto' }
  }

  return null
}

const registrar = async (req, res) => {
  try {
    // 1. Obtener los datos enviados por el usuario
    const { nombre_usuario, correo, contrasena, codigo_invitacion } =
      req.body || {}

    // 2. Validar los campos
    if (
      typeof nombre_usuario !== 'string' ||
      typeof correo !== 'string' ||
      typeof contrasena !== 'string'
    ) {
      return res.status(400).json({
        mensaje: 'Todos los campos son obligatorios'
      })
    }

    const nombre = nombre_usuario.trim()
    const email = correo.trim().toLowerCase()

    // Validar nombre de usuario
    if (!/^[a-zA-Z0-9_]{3,50}$/.test(nombre)) {
      return res.status(400).json({
        mensaje:
          'El usuario debe tener entre 3 y 50 caracteres: letras, números o guion bajo'
      })
    }

    // Validar correo
    if (email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        mensaje: 'Ingresá un correo electrónico válido'
      })
    }

    // Validar contraseña
    if (contrasena.length < 8 || Buffer.byteLength(contrasena, 'utf8') > 72) {
      return res.status(400).json({
        mensaje:
          'La contraseña debe tener al menos 8 caracteres y no superar 72 bytes'
      })
    }

    // Verificar invitacion antes de ejecutar bcrypt o escribir en MySQL.
    const errorInvitacion = validarInvitacion(codigo_invitacion)
    if (errorInvitacion) {
      return res
        .status(errorInvitacion.estado)
        .json({ mensaje: errorInvitacion.mensaje })
    }

    // 3. Proteger la contraseña
    const contrasenaHash = await bcrypt.hash(contrasena, 12)

    // 4. Guardar el usuario en MySQL
    const [resultado] = await model.registrarUsuario(
      nombre,
      email,
      contrasenaHash
    )

    // 5. Responder sin enviar la contraseña
    res.status(201).json({
      mensaje: 'Usuario registrado correctamente',
      usuario: {
        id_usuario: resultado.insertId,
        nombre_usuario: nombre,
        correo: email
      }
    })
  } catch (error) {
    // MySQL informa si el correo o usuario ya existe
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        mensaje: 'El nombre de usuario o correo ya está registrado'
      })
    }

    console.error('Error al registrar usuario:', error.message)

    res.status(500).json({
      mensaje: 'No se pudo registrar el usuario'
    })
  }
}

const iniciarSesion = async (req, res) => {
  try {
    const { correo, contrasena } = req.body || {}

    // 1. Validar datos
    if (
      typeof correo !== 'string' ||
      typeof contrasena !== 'string' ||
      !correo.trim() ||
      !contrasena
    ) {
      return res.status(400).json({
        mensaje: 'Ingresá tu usuario o correo y contraseña'
      })
    }

    const identificador = correo.trim().toLowerCase()

    // 2. Buscar el usuario en MySQL

    const [usuarios] = await model.buscarCredenciales(identificador)

    const usuario = usuarios[0]

    // 3. Comprobar si existe
    if (!usuario) {
      return res.status(401).json({
        mensaje: 'Usuario, correo o contraseña incorrectos'
      })
    }

    // 4. Verificar la contraseña
    const contrasenaValida = await bcrypt.compare(
      contrasena,
      usuario.contrasena_hash
    )

    if (!contrasenaValida) {
      return res.status(401).json({
        mensaje: 'Usuario, correo o contraseña incorrectos'
      })
    }

    // Recuperar el perfil completo, incluido el avatar y los favoritos.
    const [perfiles] = await model.buscarUsuarioActual(usuario.id_usuario)
    if (!perfiles.length) {
      return res.status(401).json({
        mensaje: 'La cuenta ya no existe'
      })
    }

    // 5. Generar un token de sesión
    if (!process.env.JWT_SECRET) {
      throw new Error('Falta configurar JWT_SECRET')
    }

    const idSesion = randomUUID()
    const ahora = ahoraUnix()
    const datos = { id_usuario: usuario.id_usuario, rol: perfiles[0].rol, jti: idSesion }
    const persistente = !esAdministrador(datos.rol)
    const expiraBD = ahora + (persistente ? DURACION_RECUERDO : DURACION_ACCESO)
    await sesiones.crearSesion(idSesion, datos.id_usuario, expiraBD)

    // Mantener una credencial de acceso de 7 días. El recuerdo de 365 días
    // se renueva en segundo plano para cuentas normales cuando usan la web.
    if (persistente) enviarCredencial(res, datos, 'recuerdo', expiraBD)
    else res.clearCookie(COOKIE_RECUERDO, opcionesCookie())
    enviarCredencial(res, datos, 'acceso', ahora + DURACION_ACCESO, persistente)

    // 7. Responder con el mismo perfil que devuelve /api/usuario-actual.
    // No se expone la contraseña ni su hash.
    res.json({
      mensaje: 'Inicio de sesión correcto',
      usuario: perfiles[0]
    })
  } catch (error) {
    console.error('Error al iniciar sesión:', error.message)

    res.status(500).json({
      mensaje: 'No se pudo iniciar sesión'
    })
  }
}

const usuarioActual = async (req, res) => {
  try {
    const [usuarios] = await model.buscarUsuarioActual(req.idUsuario)

    if (usuarios.length === 0) {
      return res.status(401).json({
        mensaje: 'El usuario ya no existe'
      })
    }

    res.json({
      autenticado: true,
      usuario: usuarios[0]
    })
  } catch (error) {
    console.error('Error al consultar usuario:', error.message)

    res.status(500).json({
      mensaje: 'No se pudo consultar la sesión'
    })
  }
}

const cerrarSesion = async (req, res) => {
  const acceso = leerCredencial(req.cookies?.[COOKIE_ACCESO], 'acceso')
  const recuerdo = leerCredencial(req.cookies?.[COOKIE_RECUERDO], 'recuerdo')
  // El logout funciona aunque ya haya expirado el token corto.
  try {
    if (acceso) await sesiones.eliminarSesion(acceso.jti, acceso.id_usuario)
    if (recuerdo && !mismaSesion(acceso, recuerdo)) {
      await sesiones.eliminarSesion(recuerdo.jti, recuerdo.id_usuario)
    }
  } catch (error) {
    console.error('Error al cerrar sesión:', error.message)
    return res.status(500).json({ mensaje: 'No se pudo cerrar la sesión' })
  }
  limpiarCookies(res)

  res.json({
    mensaje: 'Sesión cerrada correctamente'
  })
}

const actualizarAvatar = async (req, res) => {
  try {
    const { id_piloto_avatar } = req.body || {}

    if (
      id_piloto_avatar !== null &&
      (typeof id_piloto_avatar !== 'string' ||
        !/^[a-zA-Z0-9_]{1,50}$/.test(id_piloto_avatar))
    ) {
      return res.status(400).json({
        mensaje: 'Avatar no válido'
      })
    }

    // Permitir solo pilotos de 2026.
    if (id_piloto_avatar !== null) {
      const [pilotos] = await modeloFavoritos.opcionesPilotos()

      const existe = pilotos.some(
        piloto => piloto.id_piloto === id_piloto_avatar
      )

      if (!existe) {
        return res.status(400).json({
          mensaje: 'El piloto seleccionado no está disponible'
        })
      }
    }

    const [resultado] = await model.guardarAvatar(
      req.idUsuario,
      id_piloto_avatar
    )

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensaje: 'Usuario no encontrado'
      })
    }

    const [usuarios] = await model.buscarUsuarioActual(req.idUsuario)

    if (!usuarios.length) {
      return res.status(404).json({
        mensaje: 'Usuario no encontrado'
      })
    }

    // El frontend necesita recibir el perfil actualizado, no solo un mensaje.
    res.json({
      mensaje: 'Avatar actualizado correctamente',
      usuario: usuarios[0]
    })
  } catch (error) {
    console.error('Error al actualizar avatar:', error.message)

    res.status(500).json({
      mensaje: 'No se pudo actualizar el avatar'
    })
  }
}

module.exports = {
  registrar,
  iniciarSesion,
  usuarioActual,
  cerrarSesion,
  configuracionRegistro,
  actualizarAvatar
}
