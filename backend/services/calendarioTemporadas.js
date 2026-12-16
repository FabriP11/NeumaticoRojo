// Contrato único para /api/carreras, Race Week, prácticas y recordatorios.
// OpenF1 no publica rondas: se reconstruyen con los GP (no los tests) ordenados por inicio de carrera.
const { temporadaPorDefecto } = require('../config/temporadas')
const circuitos = require('../config/circuitosOpenF1.json')
const { fechaUTC } = require('./recordatoriosHorarios')

const MINUTO = 60000
// El calendario oficial de 2027 contiene 24 GP. Permite detectar una publicación parcial.
const TOTAL_GP_2027 = 24
const CAMPOS = Object.freeze({
  'Practice 1': 'FirstPractice',
  'Practice 2': 'SecondPractice',
  'Practice 3': 'ThirdPractice',
  'Sprint Qualifying': 'SprintQualifying',
  'Sprint Shootout': 'SprintQualifying',
  Sprint: 'Sprint',
  Qualifying: 'Qualifying',
  Race: 'Carrera'
})

function horarioUTC (valor) {
  // Usar el instante con zona de date_start, nunca sumar gmt_offset por segunda vez.
  if (typeof valor !== 'string' || !/(?:Z|[+-]\d{2}:\d{2})$/i.test(valor)) return null
  const fecha = new Date(valor)
  if (!Number.isFinite(fecha.getTime())) return null
  const iso = fecha.toISOString()
  return { date: iso.slice(0, 10), time: iso.slice(11, 19) + 'Z' }
}

function normalizarOpenF1 (temporada, meetings, sesiones) {
  if (!Array.isArray(meetings) || !Array.isArray(sesiones)) throw new Error('Formato de calendario OpenF1 inválido')
  const eventos = new Map()
  for (const meeting of meetings) {
    if (Number(meeting.year) !== Number(temporada) || meeting.is_cancelled ||
        !/grand prix/i.test(meeting.meeting_name || '')) continue
    const clave = Number(meeting.meeting_key)
    if (!Number.isInteger(clave) || clave <= 0) throw new Error('GP sin identificador OpenF1')
    eventos.set(clave, meeting)
  }
  if (!eventos.size) return []
  const carreras = []
  for (const [clave, meeting] of eventos) {
    const datos = {}
    for (const sesion of sesiones) {
      if (Number(sesion.meeting_key) !== clave || Number(sesion.year) !== Number(temporada) ||
          sesion.is_cancelled || !Object.hasOwn(CAMPOS, sesion.session_name)) continue
      const campo = CAMPOS[sesion.session_name]
      const horario = horarioUTC(sesion.date_start)
      if (!horario) continue
      // Dos entradas idénticas no duplican tarjetas. Horarios contradictorios no son confiables.
      if (datos[campo] && JSON.stringify(datos[campo]) !== JSON.stringify(horario)) {
        throw new Error('Horarios contradictorios en OpenF1')
      }
      datos[campo] = horario
    }
    const carrera = datos.Carrera
    if (!carrera) {
      // Nunca desplazar las rondas restantes si no podemos ordenar un GP.
      throw new Error('Calendario OpenF1 incompleto: falta el horario de una carrera')
    }
    delete datos.Carrera
    if (!Number.isInteger(Number(meeting.circuit_key)) || Number(meeting.circuit_key) <= 0) {
      throw new Error('Circuito OpenF1 sin identificador')
    }
    const circuito = circuitos[String(meeting.circuit_key)] || {
      circuitId: `openf1_${Number(meeting.circuit_key)}`,
      circuitName: meeting.circuit_short_name || 'Circuito por confirmar',
      Location: { locality: meeting.location || '', country: meeting.country_name || '' }
    }
    carreras.push({
      season: String(temporada),
      raceName: meeting.meeting_name,
      Circuit: circuito,
      ...carrera,
      ...datos,
      meetingKey: clave
    })
  }
  carreras.sort((a, b) => fechaUTC(a.date, a.time) - fechaUTC(b.date, b.time))
  return carreras.map((carrera, i) => ({ ...carrera, round: String(i + 1) }))
}

// Los tests se publican por separado: nunca alterar el número de rondas de GP.
function normalizarPretemporada (temporada, meetings, sesiones) {
  const claves = new Set(meetings.filter(m => Number(m.year) === Number(temporada) &&
    !m.is_cancelled && /pre.season testing/i.test(m.meeting_name || '')).map(m => Number(m.meeting_key)))
  const dias = new Map()
  const contradictorios = new Set()
  for (const sesion of sesiones) {
    const coincidencia = /^Day ([1-9])$/i.exec(sesion.session_name || '')
    if (!claves.has(Number(sesion.meeting_key)) || Number(sesion.year) !== Number(temporada) ||
        sesion.is_cancelled || !coincidencia || !horarioUTC(sesion.date_start) || !horarioUTC(sesion.date_end)) continue
    const inicio = new Date(sesion.date_start)
    const fin = new Date(sesion.date_end)
    if (fin <= inicio) continue
    const numero = Number(coincidencia[1])
    const jornada = { numero, inicio: inicio.toISOString(), fin: fin.toISOString() }
    if (dias.has(numero) && JSON.stringify(dias.get(numero)) !== JSON.stringify(jornada)) {
      contradictorios.add(numero)
      continue
    }
    dias.set(numero, jornada)
  }
  return [...dias.values()].filter(dia => !contradictorios.has(dia.numero)).sort((a, b) => a.numero - b.numero)
}

function calendarioValido (carreras, temporada) {
  if (!Array.isArray(carreras)) return false
  const rondas = new Set()
  return carreras.every(gp => {
    const ronda = Number(gp?.round)
    if (String(gp?.season) !== String(temporada) || !Number.isInteger(ronda) || ronda < 1 ||
      rondas.has(ronda) || !gp?.Circuit?.circuitId || !/^\d{4}-\d{2}-\d{2}$/.test(gp.date || '')) return false
    rondas.add(ronda)
    return true
  })
}

function horarioCompleto (gp) {
  const campos = gp.Sprint || gp.SprintQualifying || gp.SprintShootout
    ? [gp.FirstPractice, gp.Sprint, gp.SprintQualifying || gp.SprintShootout, gp.Qualifying, gp]
    : [gp.FirstPractice, gp.SecondPractice, gp.ThirdPractice, gp.Qualifying, gp]
  return campos.every(s => fechaUTC(s?.date, s?.time))
}

function idCircuito (gp) {
  const id = gp.Circuit?.circuitId
  return ({ las_vegas: 'vegas', madrid: 'madring' })[id] || id
}
function mismoGP (a, b) {
  return idCircuito(a) && idCircuito(a) === idCircuito(b) &&
    Math.abs(Date.parse(a.date) - Date.parse(b.date)) <= 86400000
}

function combinarCalendarios (principal, alternativo) {
  // Si Jolpica publica una parte de 2027, mantener los GP disponibles en OpenF1
  // SOLO cuando las rondas ya publicadas coinciden por circuito y fecha.
  const completarRondas = principal[0]?.season === '2027' &&
    principal.length < TOTAL_GP_2027 && alternativo.length === TOTAL_GP_2027 &&
    principal.every(gp => alternativo.some(open => String(open.round) === String(gp.round) && mismoGP(gp, open)))
  const base = completarRondas
    ? alternativo.map(open => principal.find(gp => String(gp.round) === String(open.round)) || open)
    : principal
  let complemento = completarRondas
  const carreras = base.map(gp => {
    const open = alternativo.find(evento => mismoGP(gp, evento))
    if (!open) return gp
    // Las rondas y los datos de Jolpica tienen prioridad. Solo completar huecos, sin mezclar formatos Sprint.
    const salida = { ...gp }
    const formatoJolpicaSprint = Boolean(gp.Sprint || gp.SprintQualifying || gp.SprintShootout)
    const formatoJolpicaNormal = Boolean(gp.SecondPractice || gp.ThirdPractice)
    // No añadir sesiones incompatibles cuando ambos proveedores discrepan sobre el formato.
    const sprint = formatoJolpicaSprint || (!formatoJolpicaNormal && Boolean(open.Sprint))
    const campos = sprint
      ? ['FirstPractice', 'SprintQualifying', 'Sprint', 'Qualifying']
      : ['FirstPractice', 'SecondPractice', 'ThirdPractice', 'Qualifying']
    for (const campo of campos) {
      const previo = campo === 'SprintQualifying' ? gp.SprintQualifying || gp.SprintShootout : gp[campo]
      if (!fechaUTC(previo?.date, previo?.time) && open[campo] && (!previo?.date || previo.date === open[campo].date)) {
        salida[campo] = { ...previo, ...open[campo] }
        if (campo === 'SprintQualifying') delete salida.SprintShootout
        complemento = true
      }
    }
    if (!fechaUTC(gp.date, gp.time) && gp.date === open.date && open.time) {
      salida.time = open.time
      complemento = true
    }
    return salida
  })
  return { carreras, fuente: complemento ? 'Jolpica/OpenF1' : 'Jolpica' }
}

function crearServicioCalendario ({
  jolpica = require('./jolpicaCache'), openF1 = require('./openF1'),
  ahora = Date.now, vigenciaMs = 30 * MINUTO, respaldoMs = 6 * 60 * MINUTO
} = {}) {
  const cache = new Map()
  const enCurso = new Map()
  async function alternativo (anio) {
    const guardado = cache.get(anio)
    const instante = ahora()
    if (guardado && guardado.expira > instante) return guardado
    if (enCurso.has(anio)) return enCurso.get(anio)
    const solicitud = (async () => {
      try {
        const meetings = await openF1(`meetings?year=${anio}`)
        const sesiones = await openF1(`sessions?year=${anio}`)
        const carreras = normalizarOpenF1(anio, meetings, sesiones)
        const pretemporada = normalizarPretemporada(anio, meetings, sesiones)
        // Un vacío temporal no sustituye un calendario válido anterior.
        if (carreras.length || !guardado?.carreras.length) {
          const entrada = { carreras, pretemporada, guardado: ahora(), expira: ahora() + vigenciaMs }
          cache.set(anio, entrada)
          if (cache.size > 8) cache.delete(cache.keys().next().value)
          return entrada
        }
        throw new Error('OpenF1 devolvió el calendario vacío')
      } catch (error) {
        if ((guardado?.carreras.length || guardado?.pretemporada.length) && ahora() - guardado.guardado <= respaldoMs) {
          guardado.expira = Math.min(ahora() + MINUTO, guardado.guardado + respaldoMs)
          return guardado
        }
        throw error
      }
    })()
    enCurso.set(anio, solicitud)
    try { return await solicitud } finally { enCurso.delete(anio) }
  }

  async function consultarCalendario (temporada) {
    const anio = temporada === 'current' ? temporadaPorDefecto() : String(temporada)
    if (!/^\d{4}$/.test(anio)) throw new Error('Temporada inválida')
    let principal = null
    let errorJolpica
    try {
      const respuesta = await jolpica(`https://api.jolpi.ca/ergast/f1/${anio}.json?limit=100`)
      if (!respuesta.ok) throw new Error(`Jolpica: HTTP ${respuesta.status}`)
      const json = await respuesta.json()
      const carreras = json?.MRData?.RaceTable?.Races
      if (!Array.isArray(carreras) || (Number(anio) >= 2027 && !calendarioValido(carreras, anio))) throw new Error('Jolpica no devolvió un calendario válido')
      principal = carreras
    } catch (error) { errorJolpica = error }
    // Las temporadas cerradas de 2020–2026 conservan exactamente su fuente y rondas.
    if (Number(anio) < 2027 || (principal?.length &&
      (anio !== '2027' || principal.length >= TOTAL_GP_2027) && principal.every(horarioCompleto))) {
      if (errorJolpica) throw errorJolpica
      return { temporada: anio, carreras: principal, fuente: 'Jolpica' }
    }
    try {
      const { carreras } = await alternativo(anio)
      if (principal?.length) {
        const combinado = combinarCalendarios(principal, carreras)
        return { temporada: anio, ...combinado }
      }
      if (carreras.length || principal) return { temporada: anio, carreras, fuente: carreras.length ? 'OpenF1' : 'Jolpica' }
      throw errorJolpica || new Error('No hay calendario disponible')
    } catch (error) {
      if (principal?.length) return { temporada: anio, carreras: principal, fuente: 'Jolpica' }
      throw new Error(`Calendario ${anio} no disponible: ${errorJolpica?.message || 'Jolpica sin carreras'}; ${error.message}`)
    }
  }
  consultarCalendario.pretemporada = async temporada => {
    const anio = String(temporada)
    if (!/^\d{4}$/.test(anio)) throw new Error('Temporada inválida')
    const datos = await alternativo(anio)
    return { temporada: anio, fuente: 'OpenF1', actualizado: new Date(datos.guardado).toISOString(), jornadas: datos.pretemporada }
  }
  return consultarCalendario
}

const consultarCalendario = crearServicioCalendario()
module.exports = { consultarCalendario, consultarPretemporada: consultarCalendario.pretemporada, normalizarPretemporada, crearServicioCalendario, normalizarOpenF1, combinarCalendarios, horarioUTC }
