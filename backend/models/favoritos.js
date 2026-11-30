const { temporadaActual } = require('../config/temporadas')
const pool = require('./db')
const { buscarUsuarioActual } = require('./auth')


function ultimaTemporadaParticipaciones (limite) {
  return pool.execute(
    'SELECT MAX(anio) AS temporada FROM participaciones WHERE anio BETWEEN 2020 AND ?',
    [limite]
  )
}

function comprobarUsuario (idUsuario) {
  return pool.execute(
    `SELECT id_usuario
     FROM usuarios
     WHERE id_usuario = ?`,
    [idUsuario]
  )
}

function guardarFavoritos (idPiloto, idEscuderia, idUsuario) {
  return pool.execute(
    `UPDATE usuarios
     SET id_piloto_favorito = ?,
         id_escuderia_favorita = ?
     WHERE id_usuario = ?`,
    [idPiloto, idEscuderia, idUsuario]
  )
}

function consultarUsuarioFavoritos (idUsuario) {
  // Reutilizar la consulta completa para no perder el avatar al guardar favoritos.
  return buscarUsuarioActual(idUsuario)
}

function consultarResumenFavoritos (temporada, idUsuario) {
  return pool.execute(
    `SELECT
       p.id_piloto,
       p.nombre AS piloto_nombre,
       p.apellido AS piloto_apellido,

       cp.posicion AS piloto_posicion,
       cp.puntos AS piloto_puntos,
       cp.victorias AS piloto_victorias,

       e.id_escuderia,
       e.nombre AS escuderia_nombre,

       ce.posicion AS escuderia_posicion,
       ce.puntos AS escuderia_puntos,
       ce.victorias AS escuderia_victorias

     FROM usuarios u

     LEFT JOIN pilotos p
       ON u.id_piloto_favorito = p.id_piloto

     LEFT JOIN escuderias e
       ON u.id_escuderia_favorita = e.id_escuderia

     LEFT JOIN clasificacion_pilotos cp
       ON cp.id_piloto = p.id_piloto
       AND cp.anio = ?

     LEFT JOIN clasificacion_escuderias ce
       ON ce.id_escuderia = e.id_escuderia
       AND ce.anio = ?

     WHERE u.id_usuario = ?
     LIMIT 1`,
    [Number(temporada), Number(temporada), idUsuario]
  )
}

function consultarParticipacion (temporada, idPiloto) {
  return pool.execute(
    `SELECT
       numero,
       id_escuderia
     FROM participaciones
     WHERE anio = ?
       AND id_piloto = ?
     ORDER BY id_participacion DESC
     LIMIT 1`,
    [Number(temporada), idPiloto]
  )
}

// Solo pilotos de la temporada disponible solicitada

async function opcionesPilotos (temporada) {
  // El controlador de avatar todavía llama sin temporada explícita.
  // Usar el último año importado para no romper los perfiles existentes.
  if (temporada == null) {
    const [filas] = await ultimaTemporadaParticipaciones(temporadaActual())
    temporada = Number(filas[0]?.temporada) || temporadaActual()
  }
  return pool.execute(
    `SELECT DISTINCT
      p.id_piloto,
      p.nombre,
      p.apellido,
      p.nacionalidad,
      (
        SELECT pa2.id_escuderia
        FROM participaciones pa2
        WHERE pa2.id_piloto = p.id_piloto
          AND pa2.anio = ?
        ORDER BY pa2.id_participacion DESC
        LIMIT 1
      ) AS id_escuderia
    FROM pilotos p
    INNER JOIN participaciones pa
      ON pa.id_piloto = p.id_piloto
    WHERE pa.anio = ?
    ORDER BY p.nombre ASC, p.apellido ASC`,
    [temporada, temporada]
  )
}

// Solo escuderías de la temporada disponible solicitada
async function opcionesEscuderias (temporada) {
  if (temporada == null) {
    const [filas] = await ultimaTemporadaParticipaciones(temporadaActual())
    temporada = Number(filas[0]?.temporada) || temporadaActual()
  }
  return pool.execute(
    `SELECT DISTINCT
       e.id_escuderia,
       e.nombre,
       e.nacionalidad
     FROM escuderias e
     INNER JOIN participaciones pa
       ON pa.id_escuderia = e.id_escuderia
     WHERE pa.anio = ?
     ORDER BY e.nombre ASC`,
    [temporada]
  )
}

module.exports = {
  ultimaTemporadaParticipaciones,
  comprobarUsuario,
  guardarFavoritos,
  consultarUsuarioFavoritos,
  consultarResumenFavoritos,
  consultarParticipacion,
  opcionesPilotos,
  opcionesEscuderias
}
