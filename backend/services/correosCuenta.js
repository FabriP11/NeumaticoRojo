const DOMINIO = 'https://neumaticorojo.com'
const URL_LOCAL = 'http://localhost:5173'

function urlPublica () {
  if (process.env.NODE_ENV !== 'production') {
    return URL_LOCAL
  }

  const valor = (process.env.PUBLIC_SITE_URL || DOMINIO).trim()

  if (valor !== DOMINIO && valor !== DOMINIO + '/') {
    throw new Error('PUBLIC_SITE_URL debe apuntar a https://neumaticorojo.com')
  }

  return DOMINIO
}
function prepararCorreoCuenta (tipo, token) {
  const ruta =
    tipo === 'recuperacion' ? '/restablecer-contrasena' : '/verificar-correo'
  const asunto =
    tipo === 'recuperacion'
      ? 'Recuperá tu contraseña | Neumático Rojo'
      : 'Verificá tu correo | Neumático Rojo'
  const titulo =
    tipo === 'recuperacion' ? 'Restablecer contraseña' : 'Verificar correo'
  const minutos = tipo === 'recuperacion' ? 30 : 60
  const enlace = `${urlPublica()}${ruta}?token=${encodeURIComponent(token)}`
  const texto = `${titulo}: ${enlace}. El enlace expira en ${minutos} minutos. Si no lo solicitaste, ignorá este correo.`
  const html = `<div style="font:16px Arial,sans-serif;background:#101116;color:#fff;padding:28px"><h1>NEUMÁTICO <span style="color:#e10600">ROJO</span></h1><h2>${titulo}</h2><p>Este enlace vence en ${minutos} minutos.</p><p><a style="background:#e10600;color:white;padding:12px 18px;border-radius:6px;text-decoration:none" href="${enlace}">${titulo}</a></p><p>Si no lo solicitaste, ignorá este correo.</p></div>`
  return { subject: asunto, text: texto, html }
}
async function enviarCorreoCuenta (correo, tipo, token) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) {
    throw new Error('Configurar RESEND_API_KEY y RESEND_FROM verificado')
  }
  const { Resend } = require('resend')
  const mensaje = prepararCorreoCuenta(tipo, token)
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: process.env.RESEND_FROM,
    to: [correo],
    ...mensaje
  })
  if (error) {
    console.error('Error de Resend:', {
      statusCode: error.statusCode,
      name: error.name,
      message: String(error.message || '').replace(
        /[^\s@]+@[^\s@]+\.[^\s@]+/g,
        '[correo]'
      )
    })

    throw new Error('El proveedor de correo rechazó el envío')
  }
}
module.exports = { urlPublica, prepararCorreoCuenta, enviarCorreoCuenta }
