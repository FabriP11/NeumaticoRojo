const pool = require('../models/db')
const { sincronizaciones } = require('../services/sincronizaciones')
const { validarConsulta } = require('../utils/validarComparativas')


async function obtenerComparativas (req, res) {
  const datos = validarConsulta(req.query)
  if (!datos) return res.status(400).json({ mensaje: 'Temporada o categoría inválida' })
  try {
    const pilotos = datos.categoria === 'pilotos'
    const sql = pilotos
      ? `SELECT cp.id_piloto AS id, CONCAT(p.nombre, ' ', p.apellido) AS nombre,
                cp.posicion, cp.puntos, cp.victorias
           FROM clasificacion_pilotos cp JOIN pilotos p ON p.id_piloto = cp.id_piloto
          WHERE cp.anio = ? ORDER BY cp.posicion IS NULL, cp.posicion, cp.puntos DESC LIMIT 40`
      : `SELECT ce.id_escuderia AS id, e.nombre, ce.posicion, ce.puntos, ce.victorias
           FROM clasificacion_escuderias ce JOIN escuderias e ON e.id_escuderia = ce.id_escuderia
          WHERE ce.anio = ? ORDER BY ce.posicion IS NULL, ce.posicion, ce.puntos DESC LIMIT 20`
    const [filas] = await pool.execute(sql, [datos.temporada])
    const fechas = await sincronizaciones(pool, datos.temporada)
    res.set('Cache-Control', 'public, max-age=60')
    res.json({
      temporada: datos.temporada,
      categoria: datos.categoria,
      fuente: 'clasificaciones_importadas_mysql',
      actualizadoEn: fechas[0]?.actualizadoEn ?? null,
      elementos: filas.map(f => ({
        id: f.id, nombre: f.nombre,
        posicion: f.posicion == null ? null : Number(f.posicion),
        puntos: Number(f.puntos), victorias: Number(f.victorias)
      }))
    })
  } catch (_) {
    res.status(503).json({ mensaje: 'Las comparativas no están disponibles por el momento' })
  }
}
module.exports = { obtenerComparativas }
