const { temporadaActual } = require('../config/temporadas')
function validarConsulta (query = {}) {
  const temporada = String(query.temporada ?? temporadaActual())
  const categoria = query.categoria || 'pilotos'
  if (!/^\d{4}$/.test(temporada) || Number(temporada) < 2020 || Number(temporada) > temporadaActual() + 1 ||
      !['pilotos', 'escuderias'].includes(categoria)) return null
  return { temporada: Number(temporada), categoria }
}
module.exports = { validarConsulta }
