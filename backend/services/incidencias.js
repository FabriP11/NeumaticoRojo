// Observación de incidencias de esta instancia. No guarda IP, rutas completas,
// tokens, emails ni identificadores de usuarios. La memoria se pierde al reiniciar.
const MAX_EVENTOS = 120
const VENTANA_MS = 10 * 60 * 1000
const ESPERA_ALERTA_MS = 30 * 60 * 1000
const PERMITIDOS = new Set(['api_5xx', 'api_429', 'api_lenta', 'proveedor', 'recordatorios'])

function crearMonitor ({ ahora = () => Date.now(), avisar = enviarAvisoAdmin } = {}) {
  const eventos = []
  const ultimosAvisos = new Map()

  function resumen () {
    const limite = ahora() - VENTANA_MS
    const recientes = eventos.filter(e => e.momentoMs >= limite)
    return {
      ventanaMinutos: 10,
      contadores: {
        api_5xx: recientes.filter(e => e.tipo === 'api_5xx').length,
        api_429: recientes.filter(e => e.tipo === 'api_429').length,
        api_lenta: recientes.filter(e => e.tipo === 'api_lenta').length,
        proveedor: recientes.filter(e => e.tipo === 'proveedor').length,
        recordatorios: recientes.filter(e => e.tipo === 'recordatorios').length
      },
      eventos: eventos.slice(-25).reverse().map(({ tipo, momentoMs }) => ({
        tipo,
        fecha: new Date(momentoMs).toISOString()
      })),
      instancia: 'actual',
      persistente: false
    }
  }

  function registrar (tipo) {
    if (!PERMITIDOS.has(tipo)) return
    const momentoMs = ahora()
    eventos.push({ tipo, momentoMs })
    if (eventos.length > MAX_EVENTOS) eventos.shift()

    const umbrales = { api_5xx: 5, api_429: 15, proveedor: 5, recordatorios: 3 }
    const umbral = umbrales[tipo]
    if (!umbral) return
    const cantidad = eventos.filter(e => e.tipo === tipo && e.momentoMs >= momentoMs - VENTANA_MS).length
    const ultimo = ultimosAvisos.get(tipo) ?? -Infinity
    if (cantidad >= umbral && momentoMs - ultimo >= ESPERA_ALERTA_MS) {
      ultimosAvisos.set(tipo, momentoMs)
      Promise.resolve().then(() => avisar(tipo, cantidad)).catch(() => {})
    }
  }
  return { registrar, resumen }
}

async function enviarAvisoAdmin (tipo, cantidad) {
  if (process.env.ALERTAS_ADMIN_HABILITADAS !== 'true') return
  const destinatario = (process.env.ALERTAS_ADMIN_CORREO || '').trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destinatario)) return
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) return
  try {
    const { Resend } = require('resend')
    const resend = new Resend(process.env.RESEND_API_KEY)
    const respuesta = await resend.emails.send({
      from: process.env.RESEND_FROM,
      to: destinatario,
      subject: 'Neumático Rojo: alerta operativa',
      text: `Alerta ${tipo}: ${cantidad} incidencias en los últimos 10 minutos. Consultá el panel administrativo.`,
    })
    if (respuesta.error) console.warn('Alerta administrativa rechazada por Resend:', respuesta.error.name || 'error')
  } catch (_) {
    console.warn('No se pudo enviar la alerta operativa')
  }
}

const monitor = crearMonitor()
const persistencia = require('./incidenciasPersistentes').crearPersistencia()
function registrar (tipo) {
  monitor.registrar(tipo)
  if (process.env.PERSISTENCIA_OPERATIVA_MYSQL === 'true') void persistencia.registrar(tipo)
}
async function resumenPersistente () {
  const local = monitor.resumen()
  return process.env.PERSISTENCIA_OPERATIVA_MYSQL === 'true' ? persistencia.resumen(local) : local
}
module.exports = { ...monitor, registrar, resumenPersistente, crearMonitor }
