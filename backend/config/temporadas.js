// Centraliza la temporada predeterminada usando la fecha de Argentina.
const temporadaActual = (fecha = new Date()) => Number(
  new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    timeZone: 'America/Argentina/Buenos_Aires'
  }).format(fecha)
)
const temporadaPorDefecto = () => String(temporadaActual())

module.exports = { temporadaActual, temporadaPorDefecto }
