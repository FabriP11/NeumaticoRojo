const { temporadaActual } = require('../config/temporadas')
const { sincronizarClasificaciones } = require('./importaciones/clasificaciones')
const { conBloqueoMysql } = require('../services/bloqueoMysql')
const model = require('../models/favoritos')

async function temporadaFavoritosDisponible () {
  const [filas] = await model.ultimaTemporadaParticipaciones(temporadaActual())
  return Number(filas[0]?.temporada) || temporadaActual()
}

// Guardar los favoritos del usuario
const actualizarFavoritos = async (req, res) => {
  try {
    const { id_piloto_favorito, id_escuderia_favorita } = req.body || {}

    // Validar identificadores
    function identificadorValido (valor) {
      return (
        valor === null ||
        (typeof valor === 'string' && /^[a-zA-Z0-9_]{1,50}$/.test(valor))
      )
    }

    if (
      !identificadorValido(id_piloto_favorito) ||
      !identificadorValido(id_escuderia_favorita)
    ) {
      return res.status(400).json({
        mensaje: 'Datos de favoritos inválidos'
      })
    }

    // Verificar que el usuario exista
    const [usuarios] = await model.comprobarUsuario(req.idUsuario)

    if (usuarios.length === 0) {
      return res.status(401).json({
        mensaje: 'La cuenta ya no existe'
      })
    }

    const temporada = await temporadaFavoritosDisponible()
    const [respuestaPilotos, respuestaEscuderias] = await Promise.all([
      model.opcionesPilotos(temporada),
      model.opcionesEscuderias(temporada)
    ])

    const pilotos = respuestaPilotos[0]
    const escuderias = respuestaEscuderias[0]

    const pilotoValido =
      id_piloto_favorito === null ||
      pilotos.some(piloto => piloto.id_piloto === id_piloto_favorito)

    if (!pilotoValido) {
      return res.status(400).json({
        mensaje: `El piloto seleccionado no participa en ${temporada}`
      })
    }

    const escuderiaValida =
      id_escuderia_favorita === null ||
      escuderias.some(
        escuderia => escuderia.id_escuderia === id_escuderia_favorita
      )

    if (!escuderiaValida) {
      return res.status(400).json({
        mensaje: `La escudería seleccionada no participa en ${temporada}`
      })
    }

    // Guardar favoritos en MySQL
    await model.guardarFavoritos(
      id_piloto_favorito,
      id_escuderia_favorita,
      req.idUsuario
    )

    // Obtener usuario actualizado
    const [usuariosActualizados] = await model.consultarUsuarioFavoritos(
      req.idUsuario
    )

    res.json({
      mensaje: 'Favoritos guardados correctamente',
      usuario: usuariosActualizados[0]
    })
  } catch (error) {
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({
        mensaje: 'El piloto o la escudería seleccionados no existen'
      })
    }

    console.error('Error al guardar favoritos:', error.message)

    res.status(500).json({
      mensaje: 'No se pudieron guardar los favoritos'
    })
  }
}

// Obtener estadísticas de los favoritos
const obtenerResumenFavoritos = async (req, res) => {
  try {
    const temporada = req.query.temporada ||
      String(await temporadaFavoritosDisponible())

    if (!/^\d{4}$/.test(temporada)) {
      return res.status(400).json({
        mensaje: 'Temporada inválida'
      })
    }

    // Sincronizar la temporada actual antes de leer posiciones, puntos y victorias.
    // Ante un fallo externo, conservar los datos ya guardados en MySQL.
    if (temporada === String(temporadaActual())) {
      try {
        await conBloqueoMysql('neumaticorojo:clasificaciones', () => sincronizarClasificaciones(temporada))
      } catch (error) {
        console.warn('Favoritos: se usarán los últimos datos guardados:', error.message)
      }
    }

    const [filas] = await model.consultarResumenFavoritos(
      temporada,
      req.idUsuario
    )

    if (filas.length === 0) {
      return res.status(404).json({
        mensaje: 'Usuario no encontrado'
      })
    }

    const datos = filas[0]

    let participacionPiloto = null

    if (datos.id_piloto) {
      const [participaciones] = await model.consultarParticipacion(
        temporada,
        datos.id_piloto
      )

      participacionPiloto = participaciones[0] || null
    }

    const piloto = datos.id_piloto
      ? {
          id: datos.id_piloto,
          nombre: `${datos.piloto_nombre} ${datos.piloto_apellido}`,
          posicion: datos.piloto_posicion,
          puntos:
            datos.piloto_puntos !== null ? Number(datos.piloto_puntos) : null,
          victorias: datos.piloto_victorias,
          numero: participacionPiloto?.numero ?? null,
          id_escuderia: participacionPiloto?.id_escuderia ?? null
        }
      : null

    const escuderia = datos.id_escuderia
      ? {
          id: datos.id_escuderia,
          nombre: datos.escuderia_nombre,
          posicion: datos.escuderia_posicion,
          puntos:
            datos.escuderia_puntos !== null
              ? Number(datos.escuderia_puntos)
              : null,
          victorias: datos.escuderia_victorias
        }
      : null

    res.json({
      temporada,
      piloto,
      escuderia
    })
  } catch (error) {
    console.error('Error al obtener resumen de favoritos:', error.message)

    res.status(500).json({
      mensaje: 'No se pudo obtener el resumen de favoritos'
    })
  }
}

// Opciones del selector: última temporada con participantes importados
const opcionesFavoritos = async (req, res) => {
  try {
    const temporada = await temporadaFavoritosDisponible()
    const [respuestaPilotos, respuestaEscuderias] = await Promise.all([
      model.opcionesPilotos(temporada),
      model.opcionesEscuderias(temporada)
    ])

    res.json({
      temporada,
      pilotos: respuestaPilotos[0],
      escuderias: respuestaEscuderias[0]
    })
  } catch (error) {
    console.error('Error al obtener favoritos:', error.message)

    res.status(500).json({
      mensaje: 'No se pudieron obtener las opciones'
    })
  }
}

module.exports = {
  actualizarFavoritos,
  obtenerResumenFavoritos,
  opcionesFavoritos
}
