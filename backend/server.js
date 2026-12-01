// Cargar .env antes de importar app.js o config/index.js.
// En Railway se usan sus variables de entorno, sin necesidad de subir un .env.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = require('./app');
const { puerto } = require('./config');

app.listen(puerto, '0.0.0.0', () => {
  console.log(`NeumaticoRojo escuchando en el puerto ${puerto}`);
});

// Apagado por defecto; activar solo cuando el envío esté probado y autorizado.
if (process.env.RECORDATORIOS_HABILITADOS === 'true') {
  const { iniciarRecordatorios } = require('./services/recordatoriosWorker');
  iniciarRecordatorios();
  console.log('Recordatorios por correo y Telegram habilitados según preferencias');
}

// Sincronizar tablas fuera de las solicitudes GET. Una sola réplica ejecutora.
// En producción queda habilitado, salvo SINCRONIZAR_CLASIFICACIONES=false.
if (process.env.NODE_ENV === 'production' &&
    process.env.SINCRONIZAR_CLASIFICACIONES !== 'false') {
  const { iniciarClasificacionesWorker } = require('./services/clasificacionesWorker');
  iniciarClasificacionesWorker();
  console.log('Actualización periódica de clasificaciones habilitada');
}

// El bot escucha /start para vincular cuentas. No envía avisos si el
// programador de recordatorios está deshabilitado.
if (process.env.TELEGRAM_BOT_TOKEN?.trim()) {
  const { iniciarBotTelegram } = require('./services/telegramBot');
  iniciarBotTelegram();
  console.log('Bot de Telegram habilitado (vinculación)');
}

require('./services/limpiezaOperativa').iniciarLimpiezaOperativa();
