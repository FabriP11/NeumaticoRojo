// Uso: node backend/scripts/importar-temporadas.js 2027 2027 [--hasta-paso calendario] [--ejecutar]
// Por defecto imprime el plan sin modificar MySQL.
const path = require('node:path')

function interpretarArgumentos (args) {
  const opciones = { ejecutar: false, hastaPaso: null }
  const anos = []
  for (let indice = 0; indice < args.length; indice++) {
    const arg = args[indice]
    if (arg === '--ejecutar') {
      if (opciones.ejecutar) throw new Error('Opción --ejecutar duplicada')
      opciones.ejecutar = true
    } else if (arg === '--hasta-paso') {
      if (opciones.hastaPaso || !args[indice + 1]) {
        throw new Error('Indicá un único nombre después de --hasta-paso')
      }
      opciones.hastaPaso = args[++indice]
    } else if (/^\d{4}$/.test(arg)) {
      anos.push(Number(arg))
    } else {
      throw new Error(`Argumento inválido: ${arg}`)
    }
  }
  if (anos.length !== 2 || anos[0] < 1950 || anos[1] > 2100 || anos[0] > anos[1] || anos[1] - anos[0] > 9) {
    throw new Error('Indicá inicio y fin válidos (máximo 10 temporadas)')
  }
  return { desde: anos[0], hasta: anos[1], ...opciones }
}

function comprobarBaseLocal (env) {
  if (env.NODE_ENV === 'production') {
    throw new Error('No está permitido ejecutar este importador en producción')
  }
  if (env.DB_NAME !== 'neumaticorojo') {
    throw new Error('Por seguridad, DB_NAME debe ser neumaticorojo (base local)')
  }
  if (!['localhost', '127.0.0.1', '::1'].includes(env.DB_HOST)) {
    throw new Error('Por seguridad, DB_HOST debe ser local')
  }
}

async function principal (args) {
  const opciones = interpretarArgumentos(args)
  const { obtenerPasos } = require('../services/importacionesLocales')
  const pasos = obtenerPasos(opciones.hastaPaso).map(p => p.nombre)
  console.log(`Temporadas: ${opciones.desde}–${opciones.hasta}`)
  console.log(`Pasos: ${pasos.join(' → ')}`)
  if (!opciones.ejecutar) {
    console.log('SIMULACIÓN: no se realizaron escrituras. Añadí --ejecutar para importar en MySQL local.')
    return
  }

  require('dotenv').config({ path: path.join(__dirname, '../.env') })
  comprobarBaseLocal(process.env)
  const pool = require('../models/db')
  try {
    const { importarTemporadas } = require('../services/importacionesLocales')
    await importarTemporadas({
      ...opciones,
      onPaso: ({ temporada, paso, resultado }) => {
        console.log(`  ${temporada} · ${paso}: ${resultado?.mensaje || 'OK'}`)
      }
    })
    console.log('Importación local terminada')
  } finally {
    await pool.end()
  }
}

if (require.main === module) {
  principal(process.argv.slice(2)).catch(error => {
    console.error('Importación interrumpida:', error.message)
    process.exitCode = 1
  })
}

module.exports = { interpretarArgumentos, comprobarBaseLocal, principal }
