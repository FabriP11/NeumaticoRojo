const { procesarRecordatorios } = require('./recordatoriosProceso')
const { procesarRecordatoriosTelegram } = require('./recordatoriosTelegram')
const { conBloqueoMysql } = require('./bloqueoMysql')
const incidencias = require('./incidencias')

// Se ejecuta dentro del servidor web únicamente cuando se habilita por .env.
function iniciarRecordatorios () {
  let ocupado = false
  async function revisar () {
    if (ocupado) return
    ocupado = true
    try {
      // Ejecutarlos por separado: un fallo de correo no impide los avisos de Telegram.
      const bloqueo = await conBloqueoMysql('neumaticorojo:recordatorios', async () => {
        // El bloqueo abarca ambos canales y evita ejecuciones paralelas en
        // réplicas diferentes sin alterar la idempotencia existente.
        const resultados = await Promise.allSettled([
          procesarRecordatorios(),
          procesarRecordatoriosTelegram()
        ])
        for (const item of resultados) {
          if (item.status === 'rejected') {
            console.error('Recordatorios: canal no disponible:', item.reason.message)
            incidencias.registrar('recordatorios')
          } else if (item.value.enviados || item.value.errores) {
            if (item.value.errores > 0) incidencias.registrar('recordatorios')
            console.log(`Recordatorios: ${item.value.enviados} enviados, ${item.value.errores} errores`)
          }
        }
      })
      if (!bloqueo.ejecutado) return
    } catch (error) {
      console.error('Recordatorios: no se pudo revisar:', error.message)
      incidencias.registrar('recordatorios')
    } finally {
      ocupado = false
    }
  }
  void revisar()
  const intervalo = setInterval(revisar, 30000)
  return () => clearInterval(intervalo)
}

module.exports = { iniciarRecordatorios }
