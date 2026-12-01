// Verificador HTTP de solo lectura. No usa cookies ni credenciales.
// node backend/scripts/verificarCabeceras.js
// node backend/scripts/verificarCabeceras.js http://localhost:3001
const destino = process.argv[2] || 'https://neumaticorojo.com'
let url
try {
  url = new URL(destino)
  if (!['https:', 'http:'].includes(url.protocol)) throw new Error('Protocolo inválido')
  if (url.username || url.password || url.search || url.hash) throw new Error('URL no permitida')
  if (url.hostname !== 'neumaticorojo.com' &&
      !(url.hostname === 'localhost' || url.hostname === '127.0.0.1')) {
    throw new Error('Solo se permite el dominio oficial o localhost')
  }
} catch (_) {
  console.error('Uso: node backend/scripts/verificarCabeceras.js [https://neumaticorojo.com]')
  process.exit(1)
}

async function ejecutar () {
  const respuesta = await fetch(url, {
    method: 'HEAD',
    signal: AbortSignal.timeout(10000),
    redirect: 'follow'
  })
  console.log('Estado HTTP:', respuesta.status)
  const claves = [
    'strict-transport-security',
    'x-content-type-options',
    'referrer-policy',
    'x-frame-options',
    'content-security-policy',
    'content-security-policy-report-only',
    'cache-control'
  ]
  for (const clave of claves) {
    console.log(`${clave}: ${respuesta.headers.get(clave) || 'AUSENTE'}`)
  }
  const enforce = respuesta.headers.has('content-security-policy')
  const reporte = respuesta.headers.has('content-security-policy-report-only')
  console.log(`CSP: ${enforce ? 'activa' : reporte ? 'solo reporte (no bloquea)' : 'ausente'}`)
  if (!respuesta.ok) process.exitCode = 1
}
ejecutar().catch(() => {
  console.error('No se pudo consultar el servidor (conexión/timeout).')
  process.exitCode = 1
})
