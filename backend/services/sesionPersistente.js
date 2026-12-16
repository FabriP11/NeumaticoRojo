// Sesión persistente para usuarios normales. JWT de acceso corto y credencial
// de recuerdo de larga duración, firmadas con propósitos distintos.
const jwt = require('jsonwebtoken')

const DIA = 24 * 60 * 60
const DURACION_ACCESO = 7 * DIA
const DURACION_RECUERDO = 365 * DIA
const INTERVALO_RENOVACION = 30 * DIA
const GRACIA_RENOVACION = 120
const COOKIE_ACCESO = 'nr_sesion'
const COOKIE_RECUERDO = 'nr_recordarme'

const ahoraUnix = () => Math.floor(Date.now() / 1000)
const esAdministrador = rol => ['admin', 'administrador'].includes(rol)

const opcionesCookie = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/'
})

function firmar (datos, tipo, expira, persistente = false) {
  return jwt.sign({
    id_usuario: datos.id_usuario,
    ...(tipo === 'acceso' ? { rol: datos.rol, persistente } : {}),
    tipo_sesion: tipo,
    exp: expira
  }, process.env.JWT_SECRET, {
    algorithm: 'HS256',
    jwtid: datos.jti
  })
}

function leerCredencial (token, tipo) {
  if (typeof token !== 'string' || !token) return null
  try {
    const datos = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] })
    if (!Number.isInteger(datos.id_usuario) || datos.id_usuario <= 0 ||
        typeof datos.jti !== 'string' || !datos.jti ||
        !Number.isInteger(datos.exp)) return null
    // Los JWT anteriores al cambio solo sirven como credenciales de acceso.
    if (datos.tipo_sesion !== tipo && !(tipo === 'acceso' && datos.tipo_sesion === undefined)) return null
    return datos
  } catch { return null }
}

function mismaSesion (a, b) {
  return Boolean(a && b && a.jti === b.jti && a.id_usuario === b.id_usuario)
}

function enviarCredencial (res, datos, tipo, expira, persistente = false) {
  const token = firmar(datos, tipo, expira, persistente)
  const nombre = tipo === 'acceso' ? COOKIE_ACCESO : COOKIE_RECUERDO
  res.cookie(nombre, token, { ...opcionesCookie(), maxAge: Math.max(0, expira - ahoraUnix()) * 1000 })
}

function limpiarCookies (res) {
  res.clearCookie(COOKIE_RECUERDO, opcionesCookie())
  res.clearCookie(COOKIE_ACCESO, opcionesCookie())
}

// La expiración de recuerdo se vincula a la registrada en MySQL. Después de
// renovar, la credencial previa solo tiene una gracia breve para peticiones
// simultáneas de distintas pestañas de la misma sesión.
function recuerdoVigente (recuerdo, expiraBD, ahora = ahoraUnix()) {
  if (!recuerdo || !Number.isInteger(expiraBD) || expiraBD <= ahora || recuerdo.exp <= ahora) return false
  if (recuerdo.exp === expiraBD) return true
  const renovadoHace = ahora - (expiraBD - DURACION_RECUERDO)
  return recuerdo.exp < expiraBD && renovadoHace >= 0 && renovadoHace <= GRACIA_RENOVACION
}

module.exports = {
  COOKIE_ACCESO, COOKIE_RECUERDO, DURACION_ACCESO, DURACION_RECUERDO,
  INTERVALO_RENOVACION, GRACIA_RENOVACION,
  ahoraUnix, esAdministrador, opcionesCookie, firmar, leerCredencial,
  mismaSesion, enviarCredencial, limpiarCookies, recuerdoVigente
}
