const { randomBytes, createHash } = require('node:crypto')
const MINUTO = 60

function generarToken () { return randomBytes(32).toString('base64url') }
function hashToken (token) { return createHash('sha256').update(token).digest('hex') }
function tokenValido (token) {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token)
}
function contrasenaValida (contrasena) {
  return typeof contrasena === 'string' &&
    contrasena.length >= 8 && Buffer.byteLength(contrasena, 'utf8') <= 72
}
function ahoraUnix () { return Math.floor(Date.now() / 1000) }
module.exports = { generarToken, hashToken, tokenValido, contrasenaValida, ahoraUnix, MINUTO }
