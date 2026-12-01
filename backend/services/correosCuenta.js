// Correos de seguridad: HTML compatible con clientes de email (sin CSS externo).
// No guardar ni registrar los enlaces con token.
const DOMINIO = 'https://neumaticorojo.com'

function urlPublica () {
  // Las pruebas manuales locales deben abrir la web local, no producción.
  if (process.env.NODE_ENV !== 'production') return 'http://localhost:5173'

  const valor = (process.env.PUBLIC_SITE_URL || DOMINIO).trim()
  if (valor !== DOMINIO && valor !== DOMINIO + '/') {
    throw new Error('PUBLIC_SITE_URL debe apuntar a https://neumaticorojo.com')
  }
  return DOMINIO
}

function escaparHtml (valor) {
  return String(valor)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function prepararCorreoCuenta (tipo, token) {
  const recuperacion = tipo === 'recuperacion'
  const ruta = recuperacion ? '/restablecer-contrasena' : '/verificar-correo'
  const asunto = recuperacion
    ? 'Recuperá tu contraseña | Neumático Rojo'
    : 'Verificá tu correo | Neumático Rojo'
  const titulo = recuperacion ? 'Restablecé tu contraseña' : 'Verificá tu correo'
  const boton = recuperacion ? 'Restablecer contraseña' : 'Verificar mi correo'
  const minutos = recuperacion ? 30 : 60
  const descripcion = recuperacion
    ? 'Recibimos una solicitud para cambiar la contraseña de tu cuenta. Usá el botón para crear una nueva contraseña de forma segura.'
    : 'Estás a un paso de completar la verificación de tu cuenta. Confirmá que este correo electrónico te pertenece.'
  const aviso = recuperacion
    ? 'Tu contraseña actual no cambia hasta que completes el proceso.'
    : 'Una vez verificado, tu dirección quedará confirmada en tu perfil.'
  const enlace = `${urlPublica()}${ruta}?token=${encodeURIComponent(token)}`
  const enlaceHtml = escaparHtml(enlace)

  const texto = [
    'NEUMÁTICO ROJO',
    '',
    titulo,
    descripcion,
    '',
    `${boton}: ${enlace}`,
    '',
    `Este enlace vence en ${minutos} minutos y solo puede utilizarse una vez.`,
    aviso,
    '',
    '¿No solicitaste esto? Podés ignorar el mensaje; no necesitás realizar ninguna acción.',
    '',
    'Neumático Rojo — https://neumaticorojo.com'
  ].join('\n')

  // Tablas + estilos en línea para Gmail, Outlook, Yahoo y clientes móviles.
  // Los enlaces no dependen de scripts, fuentes externas ni de Tailwind.
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${escaparHtml(asunto)}</title>
<style>
  @media only screen and (max-width:620px) {
    .correo-contenido { padding:26px 22px !important; }
    .correo-titulo { font-size:26px !important; line-height:32px !important; }
    .correo-marca { font-size:21px !important; }
    .correo-celda { padding:20px 12px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background-color:#edeef1;color:#ffffff;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;font-size:1px;line-height:1px;color:#edeef1;max-height:0;max-width:0;opacity:0;overflow:hidden;">${escaparHtml(descripcion)} El enlace vence en ${minutos} minutos.</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="width:100%;border-collapse:collapse;background-color:#edeef1;">
  <tr><td align="center" class="correo-celda" style="padding:38px 18px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="width:100%;max-width:600px;border-collapse:separate;border-spacing:0;background-color:#12131b;border:1px solid #292b37;border-radius:16px;overflow:hidden;">
      <tr><td height="5" bgcolor="#e10600" style="height:5px;background-color:#e10600;font-size:1px;line-height:5px;">&nbsp;</td></tr>
      <tr><td class="correo-contenido" style="padding:35px 40px 13px;">
        <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;">
          <tr><td style="padding:0 0 13px;border-bottom:1px solid #30313b;">
            <span class="correo-marca" style="font-family:Arial,Helvetica,sans-serif;font-size:24px;line-height:28px;font-weight:900;letter-spacing:-0.7px;color:#ffffff;">NEUMÁTICO <span style="color:#f32026;">ROJO</span></span>
          </td></tr>
          <tr><td style="padding-top:30px;">
            <span style="display:inline-block;margin-bottom:13px;padding:6px 10px;border:1px solid #613030;border-radius:5px;background-color:#2c171c;color:#ff8a8e;font-size:10px;line-height:13px;font-weight:800;letter-spacing:1.6px;">CUENTA · SEGURIDAD</span>
            <h1 class="correo-titulo" style="margin:0 0 14px;font-family:Arial,Helvetica,sans-serif;font-size:32px;line-height:38px;font-weight:900;color:#ffffff;">${escaparHtml(titulo)}</h1>
            <p style="margin:0;color:#c4c6d1;font-size:15px;line-height:24px;">${escaparHtml(descripcion)}</p>
          </td></tr>
          <tr><td style="padding:25px 0 0;">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="border-collapse:collapse;background-color:#1e202b;border:1px solid #333643;border-radius:10px;">
              <tr><td style="padding:17px 18px;border-left:3px solid #e10600;">
                <p style="margin:0 0 6px;color:#a6a9b8;font-size:11px;line-height:16px;font-weight:800;letter-spacing:1.2px;">VALIDEZ DEL ENLACE</p>
                <p style="margin:0;color:#ffffff;font-size:19px;line-height:24px;font-weight:800;">${minutos} minutos</p>
                <p style="margin:7px 0 0;color:#b4b7c5;font-size:12px;line-height:19px;">Es personal y de un solo uso.</p>
              </td></tr>
            </table>
          </td></tr>
          <tr><td style="padding:26px 0 12px;" align="center">
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;border-spacing:0;">
              <tr><td align="center" bgcolor="#e10600" style="background-color:#e10600;border-radius:9px;">
                <a href="${enlaceHtml}" target="_blank" style="display:inline-block;padding:15px 27px;border:1px solid #e10600;border-radius:9px;color:#ffffff;font-size:15px;line-height:21px;font-weight:800;text-align:center;text-decoration:none;">${escaparHtml(boton)}</a>
              </td></tr>
            </table>
          </td></tr>
          <tr><td style="padding:13px 0 20px;">
            <p style="margin:0 0 9px;color:#9da2b2;font-size:12px;line-height:19px;text-align:center;">Si el botón no funciona, copiá y pegá este enlace:</p>
            <p style="margin:0;font-size:11px;line-height:19px;text-align:center;overflow-wrap:anywhere;word-break:break-all;"><a href="${enlaceHtml}" style="color:#ff8588;text-decoration:underline;">${enlaceHtml}</a></p>
          </td></tr>
          <tr><td style="padding:19px 0 0;border-top:1px solid #333540;">
            <p style="margin:0 0 7px;color:#ffffff;font-size:13px;line-height:20px;font-weight:700;">¿No solicitaste este cambio?</p>
            <p style="margin:0;color:#aeb1c0;font-size:12px;line-height:20px;">Podés ignorar este correo. No necesitás hacer nada. ${escaparHtml(aviso)}</p>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:20px 40px 28px;">
        <p style="margin:0;color:#777d90;font-size:11px;line-height:18px;">Este es un mensaje automático de seguridad de Neumático Rojo. No respondas a este correo.</p>
      </td></tr>
    </table>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" width="600" style="width:100%;max-width:600px;border-collapse:collapse;">
      <tr><td align="center" style="padding-top:22px;color:#6b7181;font-size:11px;line-height:18px;">NEUMÁTICO ROJO · <a href="${DOMINIO}" style="color:#6b7181;text-decoration:underline;">neumaticorojo.com</a></td></tr>
    </table>
  </td></tr>
</table>
</body>
</html>`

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
  if (error) throw new Error('El proveedor de correo rechazó el envío')
}

module.exports = { urlPublica, prepararCorreoCuenta, enviarCorreoCuenta }
