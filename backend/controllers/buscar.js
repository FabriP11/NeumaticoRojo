const pool = require('../models/db')
const { normalizarBusqueda } = require('../utils/busqueda')
async function buscar (req, res) {
  const texto = normalizarBusqueda(req.query.q)
  if (!texto) return res.status(400).json({ mensaje: 'Ingresá entre 2 y 60 caracteres' })
  // Escapar los metacaracteres de LIKE para una búsqueda literal.
  const patron = '%' + texto.replace(/[\\%_]/g, '\\$&') + '%'
  try {
    const [pilotos, escuderias, gps] = await Promise.all([
      pool.execute(
        `SELECT id_piloto AS id, CONCAT(nombre, ' ', apellido) AS nombre
         FROM pilotos WHERE CONCAT(nombre, ' ', apellido) LIKE ?
         ORDER BY nombre, apellido LIMIT 6`, [patron]
      ),
      pool.execute(
        `SELECT id_escuderia AS id, nombre FROM escuderias
         WHERE nombre LIKE ? ORDER BY nombre LIMIT 6`, [patron]
      ),
      pool.execute(
        `SELECT anio, ronda, nombre FROM grandes_premios
         WHERE nombre LIKE ? ORDER BY anio DESC, ronda DESC LIMIT 8`, [patron]
      )
    ])
    res.json({ pilotos: pilotos[0], escuderias: escuderias[0], grandesPremios: gps[0] })
  } catch (error) {
    console.error('Buscador:', error.code || error.name)
    res.status(503).json({ mensaje: 'Buscador temporalmente no disponible' })
  }
}
module.exports = { buscar }
