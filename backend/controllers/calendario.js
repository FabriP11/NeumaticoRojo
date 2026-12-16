// Neumático Rojo — calendario público con respaldo OpenF1 desde 2027.
const { consultarCalendario, consultarPretemporada } = require('../services/calendarioTemporadas')

const obtenerCarreras = async (req, res) => {
  try {
    const temporada = req.query.temporada || 'current'
    if (temporada !== 'current' && !/^\d{4}$/.test(temporada)) {
      return res.status(400).json({ mensaje: 'Temporada inválida' })
    }
    const datos = await consultarCalendario(temporada)
    res.json({ ...datos, temporada })
  } catch (error) {
    console.error('Error al consultar el calendario:', error.message)
    res.status(502).json({ mensaje: 'No se pudo obtener el calendario' })
  }
}

const obtenerPretemporada = async (req, res) => {
  try {
    const temporada = req.query.temporada || '2027'
    if (temporada !== '2027') return res.status(400).json({ mensaje: 'Pretemporada no disponible para ese año' })
    res.json(await consultarPretemporada(temporada))
  } catch (error) {
    console.error('Error al consultar la pretemporada:', error.message)
    res.status(502).json({ mensaje: 'No se pudo obtener la pretemporada' })
  }
}

module.exports = { obtenerCarreras, obtenerPretemporada }
