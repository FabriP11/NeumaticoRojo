// El archivo de 2026 solamente se reutiliza si el uniforme pertenece a la
// misma escudería que figura en la clasificación de la temporada consultada.
// No se equiparan escuderías que hayan cambiado de nombre (Sauber/Audi, etc.).
const RETRATOS_2026 = {
  albon: ['albon', 'williams'],
  alonso: ['alonso', 'aston_martin'],
  lindblad: ['arvid', 'racing_bulls'],
  bottas: ['bottas', 'cadillac'],
  camara: ['camara', 'haas'],
  leclerc: ['charles', 'ferrari'],
  perez: ['checo', 'cadillac'],
  colapinto: ['franco', 'alpine'],
  bortoleto: ['gabriel', 'audi'],
  gasly: ['gasly', 'alpine'],
  russell: ['george', 'mercedes'],
  hadjar: ['isaak', 'red_bull'],
  antonelli: ['kimi', 'mercedes'],
  stroll: ['lance', 'aston_martin'],
  norris: ['lando', 'mclaren'],
  hamilton: ['lewis', 'ferrari'],
  lawson: ['liam', 'racing_bulls'],
  verstappen: ['max', 'red_bull'],
  hulkenberg: ['nico', 'audi'],
  ocon: ['ocon', 'haas'],
  bearman: ['oliver', 'haas'],
  piastri: ['oscar', 'mclaren'],
  sainz: ['sainz', 'williams'],
  hirakawa: ['hirakawa', 'haas'],
  tsunoda: ['tsunoda', 'red_bull'],
};

// Identificadores que devuelve Jolpica y sus variantes cortas históricas.
// El nombre local del archivo no modifica el identificador enviado a la API.
const ALIAS_PILOTOS = {
  max_verstappen: 'verstappen',
  arvid_lindblad: 'lindblad',
  rafael_camara: 'camara',
  ryo_hirakawa: 'hirakawa',
};

// Variantes del identificador del mismo equipo, no de sus predecesores.
const ALIAS_EQUIPOS = {
  red_bull_racing: 'red_bull',
  rb: 'racing_bulls',
  haas_f1: 'haas',
  alpine_f1: 'alpine',
  alfa_romeo: 'alfa',
};

function identificadorSeguro(valor) {
  const clave = String(valor ?? '').trim().toLowerCase();
  return /^[a-z0-9_]+$/.test(clave) ? clave : '';
}

export function obtenerRetratosHistoricos({ idPiloto, idEquipo, temporada }) {
  const pilotoOriginal = identificadorSeguro(idPiloto);
  const piloto = Object.hasOwn(ALIAS_PILOTOS, pilotoOriginal)
    ? ALIAS_PILOTOS[pilotoOriginal]
    : pilotoOriginal;
  const equipoOriginal = identificadorSeguro(idEquipo);
  const equipo = Object.hasOwn(ALIAS_EQUIPOS, equipoOriginal)
    ? ALIAS_EQUIPOS[equipoOriginal]
    : equipoOriginal;
  const anio = String(temporada ?? '');
  if (!piloto || !equipo || !/^\d{4}$/.test(anio)) return [];

  // Las fotos específicas tienen prioridad. Se agregan sin cambiar código:
  // public/pilotos/2021/williams/russell.avif, por ejemplo.
  // Aceptar también los IDs alternativos como nombres de fotos históricas.
  const identificadores = [...new Set([
    pilotoOriginal,
    piloto,
    ...Object.keys(ALIAS_PILOTOS).filter(alias => ALIAS_PILOTOS[alias] === piloto),
  ])];
  const candidatos = identificadores.map(identificador => ({
    src: `/pilotos/${anio}/${equipo}/${identificador}.avif`,
    anioFoto: anio,
  }));
  const actual = Object.hasOwn(RETRATOS_2026, piloto) ? RETRATOS_2026[piloto] : null;
  if (actual && actual[1] === equipo && Number(anio) <= 2026) {
    const reutilizable = { src: `/pilotos/2026/${actual[0]}.avif`, anioFoto: '2026' };
    // Para 2026 mantenemos las rutas existentes sin una petición fallida previa.
    if (anio === '2026') return [reutilizable, ...candidatos];
    candidatos.push(reutilizable);
  }
  return candidatos;
}
