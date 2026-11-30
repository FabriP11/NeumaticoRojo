import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  HORA,
  MINUTO,
  META_PUBLICA,
  esGPConsolidado,
  vigenciaCalendario,
} from "../utils/cachePublica";
import { TEMPORADA_ACTUAL } from "../utils/temporadas";
import { obtenerImagenCircuito } from "../utils/imagenesCircuitos";
import { Link } from "react-router";
import { obtenerColorEscuderia } from "../utils/coloresF1";
import FondoVideoGP from "./FondoVideoGP";
import CampanitaRecordatorios from "./CampanitaRecordatorios";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SkeletonRaceWeek } from "./Skeletons";
import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Flag,
  MapPin,
} from "lucide-react";

const ZONA_ARGENTINA = "America/Argentina/Buenos_Aires";
const AHORA_AL_CARGAR_MODULO = Date.now();

const TIPOS_RESULTADO = {
  FirstPractice: "fp1",
  SecondPractice: "fp2",
  ThirdPractice: "fp3",
  SprintQualifying: "clasificacion_sprint",
  SprintShootout: "clasificacion_sprint",
  Qualifying: "clasificacion",
  Sprint: "sprint",
  Carrera: "carrera",
};

// Duración orientativa (en minutos) de cada sesión. La publicación real depende de la API.
const MINUTOS_ESTIMADOS_SESION = {
  FirstPractice: 60,
  SecondPractice: 60,
  ThirdPractice: 60,
  SprintQualifying: 45,
  SprintShootout: 45,
  Qualifying: 60,
  Sprint: 45,
  Carrera: 120,
};
const MARGEN_PUBLICACION_PRACTICAS = 5 * MINUTO;

// Convertir las fechas y horas UTC de la API
function crearFechaUTC(fecha, hora) {
  if (!fecha || !hora) return null;

  const horaTexto = String(hora).trim();

  const horaConZona = /(?:Z|[+-]\d{2}:\d{2})$/i.test(horaTexto)
    ? horaTexto
    : `${horaTexto}Z`;

  const resultado = new Date(`${fecha}T${horaConZona}`);

  return Number.isNaN(resultado.getTime()) ? null : resultado;
}

// Obtener el día calendario de Argentina
function diaCalendarioArgentina(fecha) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONA_ARGENTINA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fecha);

  const valores = Object.fromEntries(
    partes.map((parte) => [parte.type, parte.value]),
  );

  return Date.UTC(
    Number(valores.year),
    Number(valores.month) - 1,
    Number(valores.day),
  );
}

// Fecha en Argentina
function formatearFecha(fecha) {
  if (!fecha) return "Fecha por confirmar";

  return fecha.toLocaleDateString("es-AR", {
    timeZone: ZONA_ARGENTINA,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// Hora en Argentina
function formatearHora(fecha) {
  if (!fecha) return "Horario por confirmar";

  return fecha.toLocaleTimeString("es-AR", {
    timeZone: ZONA_ARGENTINA,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

// Cuenta regresiva
function calcularCuentaRegresiva(milisegundos) {
  if (milisegundos <= 0) {
    return "Inicio transcurrido";
  }

  const segundosTotales = Math.ceil(milisegundos / 1000);

  const dias = Math.floor(segundosTotales / 86400);

  const horas = Math.floor((segundosTotales % 86400) / 3600);

  const minutos = Math.floor((segundosTotales % 3600) / 60);

  const segundos = segundosTotales % 60;

  const dosDigitos = (numero) => String(numero).padStart(2, "0");

  return [
    dias > 0 ? `${dias}d` : null,
    `${dosDigitos(horas)}h`,
    `${dosDigitos(minutos)}m`,
    `${dosDigitos(segundos)}s`,
  ]
    .filter(Boolean)
    .join(" ");
}

// Construir todas las sesiones del Gran Premio
function obtenerSesiones(carrera) {
  const definiciones = [
    ["FirstPractice", "Práctica libre 1", "FP1"],
    ["SecondPractice", "Práctica libre 2", "FP2"],
    ["ThirdPractice", "Práctica libre 3", "FP3"],
    ["SprintQualifying", "Clasificación Sprint", "SQ"],
    ["SprintShootout", "Clasificación Sprint", "SQ"],
    ["Qualifying", "Clasificación", "Q"],
    ["Sprint", "Carrera Sprint", "SPR"],
    ["Carrera", "Carrera", "GP"],
  ];

  const tieneSprintQualifying = Boolean(carrera.SprintQualifying);

  const sesiones = [];

  for (const [clave, nombre, abreviatura] of definiciones) {
    // Evitar duplicar la clasificación Sprint
    if (clave === "SprintShootout" && tieneSprintQualifying) {
      continue;
    }

    const datosSesion =
      clave === "Carrera"
        ? {
            date: carrera.date,
            time: carrera.time,
          }
        : carrera[clave];

    if (!datosSesion?.date) {
      continue;
    }

    const inicio = crearFechaUTC(datosSesion.date, datosSesion.time);

    sesiones.push({
      id: clave,
      nombre,
      abreviatura,
      inicio,
      fecha: datosSesion.date,
    });
  }

  // Ordenar cronológicamente
  sesiones.sort((a, b) => {
    const fechaA = a.inicio?.getTime() ?? Date.parse(`${a.fecha}T12:00:00Z`);

    const fechaB = b.inicio?.getTime() ?? Date.parse(`${b.fecha}T12:00:00Z`);

    return fechaA - fechaB;
  });

  return sesiones;
}

// Código ISO para mostrar una bandera circular junto al país del GP.
// Se aplica solamente a países; no se confunde Miami o Las Vegas con un país.
const BANDERAS = {
  Australia: "au",
  China: "cn",
  Japan: "jp",
  Bahrain: "bh",
  "Saudi Arabia": "sa",
  Saudi: "sa",
  USA: "us",
  "United States": "us",
  Canada: "ca",
  Monaco: "mc",
  Spain: "es",
  Austria: "at",
  "Great Britain": "gb",
  "United Kingdom": "gb",
  Hungary: "hu",
  Belgium: "be",
  Netherlands: "nl",
  Italy: "it",
  Azerbaijan: "az",
  Singapore: "sg",
  Mexico: "mx",
  Brazil: "br",
  Qatar: "qa",
  "United Arab Emirates": "ae",
};

const cajaMensaje =
  "w-full rounded-xl border border-[#dfe1e6] bg-white p-8 text-center font-nav text-base text-[#575b68] dark:border-white/10 dark:bg-[#15151d] dark:text-[#bfc1cc]";

// Distribución equilibrada: 5 sesiones = 3 arriba y 2 abajo.
function columnasSesion(cantidad, indice) {
  if (cantidad === 1) return "sm:col-span-2 lg:col-span-6";
  if (cantidad === 2 || cantidad === 4) return "lg:col-span-3";
  if (cantidad === 5 && indice === 4) return "sm:col-span-2 lg:col-span-3";
  if (cantidad === 5 && indice === 3) return "lg:col-span-3";
  if (cantidad === 3 && indice === 2) return "sm:col-span-2 lg:col-span-2";
  return "lg:col-span-2";
}

function RaceWeekBanner({ onEstadoSemana }) {
  const reducirMovimiento = useReducedMotion();
  // El reloj sigue actualizado cada segundo sin reiniciar las animaciones.
  // null: mostrar automáticamente el GP de esta semana (o el siguiente).
  const [rondaSeleccionada, setRondaSeleccionada] = useState(null);
  const [direccionNavegacion, setDireccionNavegacion] = useState(1);
  const [ahora, setAhora] = useState(AHORA_AL_CARGAR_MODULO);

  // Misma consulta compartida con Calendario y Resultados.
  const calendario = useQuery({
    queryKey: ["publico", "carreras", TEMPORADA_ACTUAL],
    queryFn: async ({ signal }) => {
      const respuesta = await fetch(`/api/carreras?temporada=${TEMPORADA_ACTUAL}`, { signal });
      if (!respuesta.ok) throw new Error("No se pudo consultar el calendario");
      const datos = await respuesta.json();
      if (!Array.isArray(datos?.carreras))
        throw new Error("Formato de calendario incorrecto");
      return datos;
    },
    staleTime: vigenciaCalendario(TEMPORADA_ACTUAL),
    meta: META_PUBLICA,
  });
  const carreras = calendario.data?.carreras ?? [];
  const cargando = !calendario.data && calendario.isPending;
  const error = !calendario.data && calendario.isError;

  // Actualizar cuenta regresiva
  useEffect(() => {
    const intervalo = setInterval(() => {
      setAhora(Date.now());
    }, 1000);

    return () => clearInterval(intervalo);
  }, []);

  // Obtener inicio de la semana actual
  // tomando como referencia Argentina
  const hoyArgentina = diaCalendarioArgentina(new Date(ahora));

  const diaSemana = new Date(hoyArgentina).getUTCDay();

  const diferenciaLunes = (diaSemana + 6) % 7;

  const inicioSemana = hoyArgentina - diferenciaLunes * 24 * 60 * 60 * 1000;

  const finSemana = inicioSemana + 7 * 24 * 60 * 60 * 1000;

  // Ordenar por ronda para que las flechas siempre recorran el calendario.
  const carrerasOrdenadas = [...carreras].sort(
    (a, b) => Number(a.round) - Number(b.round),
  );

  // La selección inicial sigue siendo automática, como hasta ahora.
  const carreraSemana = carrerasOrdenadas.find((evento) => {
    const fechaCarrera =
      crearFechaUTC(evento.date, evento.time) ||
      new Date(`${evento.date}T12:00:00Z`);
    const diaCarrera = diaCalendarioArgentina(fechaCarrera);
    return diaCarrera >= inicioSemana && diaCarrera < finSemana;
  });

  const proximaCarrera = carrerasOrdenadas.find((evento) => {
    const fechaCarrera =
      crearFechaUTC(evento.date, evento.time) ||
      new Date(`${evento.date}T23:59:59Z`);
    return fechaCarrera.getTime() >= ahora;
  });

  // Si terminó la temporada, mostrar su último Gran Premio.
  const carreraPorDefecto =
    carreraSemana || proximaCarrera || carrerasOrdenadas.at(-1);

  const indiceElegido = carrerasOrdenadas.findIndex(
    (evento) => String(evento.round) === rondaSeleccionada,
  );
  const indicePorDefecto = carrerasOrdenadas.findIndex(
    (evento) => evento === carreraPorDefecto,
  );
  const indiceActual = indiceElegido >= 0 ? indiceElegido : indicePorDefecto;
  const carrera = carrerasOrdenadas[indiceActual] || null;
  const hayAnterior = indiceActual > 0;
  const haySiguiente =
    indiceActual >= 0 && indiceActual < carrerasOrdenadas.length - 1;

  // Esta bandera representa la semana real, no la carrera seleccionada.
  const esSemanaCarrera = Boolean(carreraSemana);
  const esCarreraActual = Boolean(
    carreraSemana &&
    carrera &&
    String(carreraSemana.round) === String(carrera.round),
  );

  // La campanita sigue el GP real de esta semana (o el siguiente), no el GP
  // histórico elegido con las flechas. No ofrecer sesiones de una carrera terminada.
  const quedanSesionesSemana = Boolean(
    carreraSemana &&
    obtenerSesiones(carreraSemana).some(
      (sesion) => sesion.inicio && sesion.inicio.getTime() > ahora,
    ),
  );
  const carreraRecordatorios = quedanSesionesSemana
    ? carreraSemana
    : proximaCarrera;

  function navegarCarrera(desplazamiento) {
    const siguienteIndice = indiceActual + desplazamiento;
    if (siguienteIndice < 0 || siguienteIndice >= carrerasOrdenadas.length)
      return;
    setDireccionNavegacion(desplazamiento > 0 ? 1 : -1);
    setRondaSeleccionada(String(carrerasOrdenadas[siguienteIndice].round));
  }

  // Comunicar al Inicio el estado real del calendario, sin una segunda consulta.
  // null indica que todavía se está cargando o no hay datos válidos.
  useEffect(() => {
    if (cargando || error || carreras.length === 0) {
      onEstadoSemana?.(null);
    } else {
      onEstadoSemana?.(esSemanaCarrera);
    }
  }, [cargando, error, carreras.length, esSemanaCarrera, onEstadoSemana]);

  // Datos del Gran Premio seleccionado
  const temporadaCarrera = carrera?.season || TEMPORADA_ACTUAL;
  const rondaCarrera = carrera?.round;
  const fechaGP = carrera?.date;

  // Buscar cuándo empieza la primera sesión
  // para la cual consultamos resultados.
  const fechasResultados = carrera
    ? obtenerSesiones(carrera)
        .filter((sesion) =>
          ["Qualifying", "Sprint", "Carrera"].includes(sesion.id),
        )
        .map((sesion) => sesion.inicio?.getTime())
        .filter(Number.isFinite)
    : [];

  const primeraSesionResultados =
    fechasResultados.length > 0 ? Math.min(...fechasResultados) : null;

  // Los GP consolidados conservan caché por ronda, pero se revalidan.
  const consolidado = esGPConsolidado(carrera);
  const sesionesEsperadas = [
    "clasificacion",
    "carrera",
    ...(carrera?.Sprint ? ["sprint"] : []),
  ];
  const resumenCompleto = (data, tipos) =>
    tipos.length > 0 &&
    tipos.every(
      (tipo) =>
        Array.isArray(data?.resultados?.[tipo]) &&
        data.resultados[tipo].length > 0,
    );
  const consultaSesiones = useQuery({
    queryKey: [
      "publico",
      "resumen-sesiones",
      temporadaCarrera,
      String(rondaCarrera),
    ],
    enabled:
      Boolean(rondaCarrera) &&
      (primeraSesionResultados === null || ahora >= primeraSesionResultados),
    queryFn: async ({ signal }) => {
      const respuesta = await fetch(
        `/api/resumen-sesiones?temporada=${temporadaCarrera}&ronda=${rondaCarrera}`,
        { signal },
      );
      if (!respuesta.ok)
        throw new Error("No se pudieron consultar los resultados");
      return respuesta.json();
    },
    staleTime: (consulta) =>
      consolidado && resumenCompleto(consulta.state.data, sesionesEsperadas)
        ? 24 * HORA
        : consolidado
          ? 30 * MINUTO
          : 2 * MINUTO,
    refetchInterval: consolidado ? false : 2 * MINUTO,
    meta: META_PUBLICA,
    refetchOnWindowFocus: true,
  });

  // Comprobar FP1/FP2/FP3 y clasificación sprint solo desde 5 minutos
  // después de su finalización prevista. Evita consultar antes de tiempo.
  const tiposPractica = [
    "FirstPractice",
    "SecondPractice",
    "ThirdPractice",
    "SprintQualifying",
    "SprintShootout",
  ];
  const practicasProgramadas = carrera
    ? obtenerSesiones(carrera)
        .filter((sesion) => tiposPractica.includes(sesion.id) && sesion.inicio)
        .map((sesion) => ({
          tipo: TIPOS_RESULTADO[sesion.id],
          consultarDesde:
            sesion.inicio.getTime() +
            MINUTOS_ESTIMADOS_SESION[sesion.id] * MINUTO +
            MARGEN_PUBLICACION_PRACTICAS,
        }))
    : [];
  // Cada vez que termina otra práctica, cambia la etapa de consulta y se
  // solicita una actualización inmediatamente, aunque la anterior esté en caché.
  const practicasHabilitadas = [
    ...new Set(
      practicasProgramadas
        .filter((sesion) => ahora >= sesion.consultarDesde)
        .map((sesion) => sesion.tipo),
    ),
  ];
  const practicasEsperadas = [
    ...new Set(practicasProgramadas.map((sesion) => sesion.tipo)),
  ];
  const consultaPracticas = useQuery({
    queryKey: [
      "publico",
      "resumen-practicas",
      temporadaCarrera,
      fechaGP,
      practicasHabilitadas.length,
    ],
    enabled: Boolean(fechaGP && carrera && practicasHabilitadas.length > 0),
    queryFn: async ({ signal }) => {
      const respuesta = await fetch(
        `/api/resumen-practicas?temporada=${temporadaCarrera}&fecha=${fechaGP}`,
        { signal },
      );
      if (!respuesta.ok)
        throw new Error("No se pudieron consultar las prácticas");
      return respuesta.json();
    },
    // Mostrar los resultados ya publicados mientras llega la nueva etapa.
    placeholderData: (anterior) => anterior,
    staleTime: (consulta) =>
      consolidado && resumenCompleto(consulta.state.data, practicasEsperadas)
        ? 24 * HORA
        : consolidado
          ? 30 * MINUTO
          : 2 * MINUTO,
    refetchOnWindowFocus: true,
    // Reintentar cada 2 min mientras falte un resultado de las prácticas
    // ya finalizadas. Cuando estén todas publicadas, parar hasta la próxima.
    refetchInterval: (consulta) =>
      !consolidado &&
      practicasHabilitadas.some(
        (tipo) =>
          !Array.isArray(consulta.state.data?.resultados?.[tipo]) ||
          consulta.state.data.resultados[tipo].length === 0,
      )
        ? 2 * MINUTO
        : false,
    meta: META_PUBLICA,
  });

  const resumenSesiones = consultaSesiones.data;
  const resumenPracticas = consultaPracticas.data;
  const sesionesDelGP =
    String(resumenSesiones?.temporada) === String(temporadaCarrera) &&
    String(resumenSesiones?.ronda) === String(rondaCarrera)
      ? resumenSesiones
      : null;
  const practicasDelGP =
    String(resumenPracticas?.temporada) === String(temporadaCarrera) &&
    resumenPracticas?.fecha === fechaGP
      ? resumenPracticas
      : null;

  // La lógica de fechas, resultados y consultas permanece igual.
  if (cargando) return <SkeletonRaceWeek />;

  if (error) {
    return (
      <div className={cajaMensaje} role="alert">
        <AlertCircle
          className="mx-auto mb-3 h-6 w-6 text-[#e10600]"
          aria-hidden="true"
        />
        No se pudo cargar el calendario de Fórmula 1.
      </div>
    );
  }

  if (!carrera) {
    return (
      <div className={cajaMensaje}>
        <CalendarDays
          className="mx-auto mb-3 h-6 w-6 text-[#e10600]"
          aria-hidden="true"
        />
        No hay próximos Grandes Premios programados.
      </div>
    );
  }

  const sesiones = obtenerSesiones(carrera);

  // Compactar las tarjetas solo cuando varias sesiones tienen resultados.
  // Conservamos el diseño amplio durante los fines de semana por disputar.
  const sesionesConResultados = sesiones.filter((sesion) => {
    const tipo = TIPOS_RESULTADO[sesion.id];
    const esPractica = ["fp1", "fp2", "fp3", "clasificacion_sprint"].includes(
      tipo,
    );
    const podio = esPractica
      ? practicasDelGP?.resultados?.[tipo]
      : sesionesDelGP?.resultados?.[tipo];
    return (
      sesion.inicio?.getTime() <= ahora &&
      Array.isArray(podio) &&
      podio.length > 0
    );
  }).length;
  const disenoCompacto = sesionesConResultados >= 3;

  const proximaSesion = sesiones.find(
    (sesion) => sesion.inicio && sesion.inicio.getTime() > ahora,
  );

  const fechaCarrera =
    crearFechaUTC(carrera.date, carrera.time) ||
    new Date(`${carrera.date}T12:00:00Z`);
  const carreraPasada = fechaCarrera.getTime() + 2 * 60 * 60 * 1000 < ahora;

  const imagenCircuito = obtenerImagenCircuito(carrera.Circuit?.circuitId);
  const pais = carrera.Circuit?.Location?.country;
  const codigoBandera = BANDERAS[pais];

  return (
    <section
      className={`relative isolate w-full min-w-0 overflow-hidden rounded-2xl border border-[#dde1e9] bg-[#f4f5f9] text-[#171923] shadow-[0_12px_30px_rgba(25,28,40,0.08)] dark:border-0 dark:bg-[#0c0e16] dark:text-white dark:shadow-none ${disenoCompacto ? "p-3 sm:p-3.5 xl:p-4" : "p-3 sm:p-4 xl:p-5"}`}
    >
      {/* Video decorativo solo en modo oscuro. En modo claro, fondo limpio. */}
      <FondoVideoGP esSemanaCarrera={esCarreraActual} />

      {/* Navegar entre Grandes Premios sin salir de Inicio. */}
      <nav
        className={`relative z-20 flex items-center justify-between gap-2 ${disenoCompacto ? "mb-2" : "mb-4"}`}
        aria-label="Navegación entre Grandes Premios"
      >
        <button
          type="button"
          onClick={() => navegarCarrera(-1)}
          disabled={!hayAnterior}
          aria-label="Ver Gran Premio anterior"
          title={
            hayAnterior
              ? carrerasOrdenadas[indiceActual - 1].raceName
              : "Primer Gran Premio"
          }
          className="inline-flex items-center gap-1 rounded-lg border border-[#d7dce6] bg-white/90 px-3 py-2 font-nav text-xs font-bold text-[#292d37] shadow-sm transition-colors hover:border-[#e10600] hover:bg-[#e10600] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#d7dce6] disabled:hover:bg-white/90 sm:text-sm dark:border-white/20 dark:bg-black/55 dark:text-white dark:shadow-none dark:hover:bg-[#e10600] dark:focus-visible:outline-white dark:disabled:hover:border-white/20 dark:disabled:hover:bg-black/55"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Anterior</span>
        </button>
        <span className="rounded-full border border-[#d7dce6] bg-white/85 px-3 py-1.5 font-nav text-xs font-semibold text-[#4b5364] backdrop-blur-sm dark:border-white/15 dark:bg-black/45 dark:text-white/85">
          GP {indiceActual + 1} de {carrerasOrdenadas.length}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navegarCarrera(1)}
            disabled={!haySiguiente}
            aria-label="Ver Gran Premio siguiente"
            title={
              haySiguiente
                ? carrerasOrdenadas[indiceActual + 1].raceName
                : "Último Gran Premio"
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#d7dce6] bg-white/90 px-3 py-2 font-nav text-xs font-bold text-[#292d37] shadow-sm transition-colors hover:border-[#e10600] hover:bg-[#e10600] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#d7dce6] disabled:hover:bg-white/90 sm:text-sm dark:border-white/20 dark:bg-black/55 dark:text-white dark:shadow-none dark:hover:bg-[#e10600] dark:focus-visible:outline-white dark:disabled:hover:border-white/20 dark:disabled:hover:bg-black/55"
          >
            <span className="hidden sm:inline">Siguiente</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <CampanitaRecordatorios carrera={carreraRecordatorios} />
        </div>
      </nav>

      <div
        className={`relative z-10 grid min-w-0 grid-cols-1 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.7fr)] ${disenoCompacto ? "gap-3 xl:gap-4" : "gap-5 xl:gap-6"}`}
      >
        {/* INFORMACIÓN DEL GRAN PREMIO */}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${temporadaCarrera}-${rondaCarrera}`}
            initial={
              reducirMovimiento
                ? false
                : { opacity: 0, x: direccionNavegacion * 18 }
            }
            animate={{ opacity: 1, x: 0 }}
            exit={
              reducirMovimiento
                ? undefined
                : { opacity: 0, x: direccionNavegacion * -18 }
            }
            transition={{
              duration: reducirMovimiento ? 0 : 0.36,
              ease: "easeOut",
            }}
            className={
              imagenCircuito
                ? `grid min-w-0 grid-rows-2 ${disenoCompacto ? "gap-2" : "gap-3"}`
                : "flex min-w-0 flex-col"
            }
          >
            <div
              className={`rounded-xl border border-[#dfe3ec] bg-white/85 shadow-sm backdrop-blur-[3px] dark:border-white/15 dark:bg-black/45 dark:shadow-none ${disenoCompacto ? "p-3 sm:p-4" : "p-4 sm:p-5"}`}
            >
              <span
                className={`inline-flex w-fit max-w-full items-center gap-2 rounded-full px-4 py-2 font-nav text-sm font-bold uppercase tracking-wider ${
                  esCarreraActual
                    ? "bg-[#e10600] text-white"
                    : "border border-[#d4d9e3] bg-[#f2f4f8] text-[#3d4452] dark:border-white/20 dark:bg-white/10 dark:text-white"
                }`}
              >
                {esCarreraActual ? (
                  <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CalendarDays
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                )}
                {esCarreraActual
                  ? [0, 5, 6].includes(diaSemana)
                    ? "¡FIN DE SEMANA DE CARRERA!"
                    : "¡SEMANA DE CARRERA!"
                  : carreraPasada
                    ? "GRAN PREMIO ANTERIOR"
                    : "PRÓXIMO GRAN PREMIO"}
              </span>

              <h2
                className={`font-racing text-3xl font-extrabold uppercase italic leading-tight tracking-tight ${disenoCompacto ? "my-2 sm:text-3xl xl:text-[2rem]" : "mb-4 mt-4 sm:text-4xl xl:text-[2.3rem]"}`}
              >
                {carrera.raceName}
              </h2>

              <div
                className={`flex flex-col font-nav text-base font-semibold text-[#4c5361] dark:text-white/85 ${disenoCompacto ? "gap-2" : "gap-3"}`}
              >
                <p className="m-0 flex items-start gap-2">
                  <MapPin
                    className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#e10600]"
                    aria-hidden="true"
                  />
                  <span>
                    {carrera.Circuit?.circuitName || "Circuito por confirmar"}
                  </span>
                </p>

                {pais && (
                  <div className="flex items-center gap-2.5">
                    {codigoBandera ? (
                      <span className="inline-flex h-6 w-6 shrink-0 overflow-hidden rounded-full border border-black/10 dark:border-white/20">
                        <img
                          src={`https://flagcdn.com/w40/${codigoBandera}.png`}
                          alt=""
                          className="h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      </span>
                    ) : (
                      <MapPin
                        className="h-[18px] w-[18px] shrink-0 text-[#e10600]"
                        aria-hidden="true"
                      />
                    )}
                    <span>{pais}</span>
                  </div>
                )}

                <p className="m-0 flex items-center gap-2">
                  <CalendarDays
                    className="h-[18px] w-[18px] shrink-0 text-[#e10600]"
                    aria-hidden="true"
                  />
                  {fechaCarrera.toLocaleDateString("es-AR", {
                    timeZone: ZONA_ARGENTINA,
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>

                <p className="m-0 flex items-center gap-2">
                  <Clock3
                    className="h-[18px] w-[18px] shrink-0 text-[#e10600]"
                    aria-hidden="true"
                  />
                  <span>
                    {carrera.time
                      ? formatearHora(fechaCarrera)
                      : "Hora por confirmar"}
                    {carrera.time ? " (Argentina)" : ""}
                  </span>
                </p>
              </div>
            </div>

            {imagenCircuito && (
              <div className="relative min-h-0 w-full overflow-hidden rounded-xl border border-[#d6dae3] bg-[#16141d] shadow-md dark:border-white/20 dark:bg-[#121218]/85 dark:shadow-lg">
                <img
                  src={imagenCircuito}
                  alt={`Circuito ${carrera.Circuit?.circuitName}`}
                  loading="eager"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-contain"
                />
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* PROGRAMA DEL FIN DE SEMANA */}
        <div className="min-w-0">
          <div
            className={`flex flex-wrap items-start justify-between gap-3 ${disenoCompacto ? "mb-2" : "mb-4"}`}
          >
            <div className="min-w-0">
              <h3 className="m-0 font-racing text-xl font-bold uppercase leading-tight sm:text-2xl">
                Programa del fin de semana
              </h3>
              <p className="mb-0 mt-2 font-nav text-sm font-semibold text-[#667085] dark:text-white/75">
                Horarios de Argentina (ART · UTC-3)
              </p>
            </div>

            <span className="inline-flex shrink-0 rounded-full border border-[#d6dce6] bg-white/80 px-3 py-1 font-nav text-sm font-semibold text-[#505869] backdrop-blur-sm dark:border-white/20 dark:bg-black/40 dark:text-white/90">
              {sesiones.length} sesiones
            </span>
          </div>

          {sesiones.length === 0 ? (
            <div className="rounded-xl border border-[#dfe3eb] bg-white/85 p-5 font-nav text-[#657082] backdrop-blur-md dark:border-white/15 dark:bg-[#151720]/75 dark:text-white/75">
              Todavía no hay horarios de sesiones disponibles.
            </div>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`${temporadaCarrera}-${rondaCarrera}`}
                initial={
                  reducirMovimiento
                    ? false
                    : { opacity: 0, x: direccionNavegacion * 16 }
                }
                animate={{ opacity: 1, x: 0 }}
                exit={
                  reducirMovimiento
                    ? undefined
                    : { opacity: 0, x: direccionNavegacion * -16 }
                }
                transition={{
                  duration: reducirMovimiento ? 0 : 0.26,
                  ease: "easeOut",
                }}
                className={`grid min-w-0 grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 ${disenoCompacto ? "gap-2" : "gap-3"}`}
              >
                {sesiones.map((sesion, indice) => {
                  const esProxima = proximaSesion?.id === sesion.id;
                  const yaComenzo =
                    sesion.inicio && sesion.inicio.getTime() <= ahora;

                  const tipoResultado = TIPOS_RESULTADO[sesion.id];
                  const esResultadoPractica = [
                    "fp1",
                    "fp2",
                    "fp3",
                    "clasificacion_sprint",
                  ].includes(tipoResultado);

                  const podio = esResultadoPractica
                    ? practicasDelGP?.resultados?.[tipoResultado]
                    : sesionesDelGP?.resultados?.[tipoResultado];

                  const hayResultados = Boolean(
                    yaComenzo && Array.isArray(podio) && podio.length > 0,
                  );
                  const esEnCursoEstimado = Boolean(
                    sesion.inicio &&
                    !hayResultados &&
                    yaComenzo &&
                    ahora <
                      sesion.inicio.getTime() +
                        (MINUTOS_ESTIMADOS_SESION[sesion.id] || 60) * 60 * 1000,
                  );

                  return (
                    <motion.article
                      key={sesion.id}
                      initial={
                        reducirMovimiento ? false : { opacity: 0, y: 14 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      whileHover={reducirMovimiento ? undefined : { y: -3 }}
                      transition={{
                        duration: reducirMovimiento ? 0 : 0.35,
                        delay: reducirMovimiento ? 0 : indice * 0.055,
                        ease: "easeOut",
                      }}
                      className={`relative isolate flex min-w-0 flex-col overflow-hidden rounded-xl border transition-[border-color,background-color,box-shadow] ${disenoCompacto ? "p-2.5 sm:p-3" : "p-3.5 sm:p-4"} duration-200 ${columnasSesion(sesiones.length, indice)} ${
                        esProxima
                          ? "border-[#e10600] bg-[#fff1f1]/95 shadow-[0_0_0_1px_rgba(225,6,0,0.13)] backdrop-blur-[8px] dark:bg-[#34171f]/85 dark:shadow-[0_0_0_1px_rgba(225,6,0,0.25)]"
                          : "border-[#dce1e9] bg-white/90 shadow-sm backdrop-blur-[8px] hover:border-[#e10600]/70 hover:bg-white dark:border-white/20 dark:bg-[#181b26]/75 dark:shadow-none dark:hover:bg-[#202431]/85"
                      }`}
                    >
                      {/* Brillo de contorno solo para la próxima sesión, sin tapar el texto. */}
                      {esProxima && !reducirMovimiento && (
                        <motion.span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 z-0 rounded-xl border-2 border-[#ff655d]"
                          animate={{ opacity: [0.2, 0.75, 0.2] }}
                          transition={{
                            duration: 2.8,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                        />
                      )}
                      <div
                        className={`relative z-10 flex flex-wrap items-center justify-between gap-2 ${disenoCompacto ? "mb-1.5" : "mb-3"}`}
                      >
                        <span className="inline-flex rounded-md bg-[#edf0f5] px-2.5 py-1 font-racing text-xs font-extrabold text-[#374151] dark:bg-white/15 dark:text-white">
                          {sesion.abreviatura}
                        </span>
                        {esEnCursoEstimado && (
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-2 py-1 font-nav text-[10px] font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300"
                            title="Estimación basada en el horario programado; no es transmisión en directo"
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-emerald-400"
                              aria-hidden="true"
                            />
                            EN CURSO · estimado
                          </span>
                        )}
                        {esProxima && (
                          <motion.span
                            initial={
                              reducirMovimiento
                                ? false
                                : { opacity: 0, scale: 0.92 }
                            }
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{
                              duration: reducirMovimiento ? 0 : 0.2,
                            }}
                            className="font-nav text-xs font-extrabold uppercase tracking-wider text-[#c60804] dark:text-[#ff6762]"
                          >
                            PRÓXIMA
                          </motion.span>
                        )}
                      </div>

                      <h4
                        className={`relative z-10 mt-0 font-racing text-sm font-extrabold uppercase leading-snug sm:text-base ${disenoCompacto ? "mb-1.5" : "mb-3"}`}
                      >
                        {sesion.nombre}
                      </h4>

                      <div
                        className={`relative z-10 flex flex-col font-nav text-sm font-semibold text-[#505a6b] dark:text-white/85 ${disenoCompacto ? "gap-1 xl:flex-row xl:flex-wrap xl:items-center xl:gap-x-3 xl:gap-y-1" : "gap-2"}`}
                      >
                        <span className="flex items-center gap-2">
                          <CalendarDays
                            className="h-4 w-4 shrink-0 text-[#e10600]"
                            aria-hidden="true"
                          />
                          {sesion.inicio
                            ? formatearFecha(sesion.inicio)
                            : sesion.fecha}
                        </span>
                        <span className="flex items-center gap-2">
                          <Clock3
                            className="h-4 w-4 shrink-0 text-[#e10600]"
                            aria-hidden="true"
                          />
                          {formatearHora(sesion.inicio)}
                        </span>
                      </div>

                      <div className="relative z-10">
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.div
                            key={
                              hayResultados
                                ? "resultados"
                                : !sesion.inicio
                                  ? "sin-hora"
                                  : esEnCursoEstimado
                                    ? "en-curso-estimado"
                                    : yaComenzo
                                      ? "pendiente"
                                      : "cuenta"
                            }
                            initial={
                              reducirMovimiento ? false : { opacity: 0, y: 5 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            exit={
                              reducirMovimiento
                                ? undefined
                                : { opacity: 0, y: -5 }
                            }
                            transition={{
                              duration: reducirMovimiento ? 0 : 0.18,
                            }}
                          >
                            {hayResultados ? (
                              <div
                                className={`${disenoCompacto ? "mt-2 pt-2" : "mt-4 pt-3"} border-t border-[#dce1e9] dark:border-white/20`}
                              >
                                <p
                                  className={`m-0 font-nav font-bold uppercase tracking-wider text-[#6b7280] dark:text-white/65 ${disenoCompacto ? "text-[10px]" : "text-[11px]"}`}
                                >
                                  Resultados disponibles
                                </p>
                                <div
                                  className={`${disenoCompacto ? "mt-1.5 gap-1" : "mt-3 gap-2"} flex flex-col`}
                                >
                                  {podio.map((piloto, puestoIndice) => {
                                    const color =
                                      piloto.color ||
                                      obtenerColorEscuderia(
                                        piloto.id_escuderia,
                                      );

                                    return (
                                      <motion.div
                                        key={
                                          piloto.id_piloto ||
                                          piloto.numero ||
                                          piloto.posicion
                                        }
                                        initial={
                                          reducirMovimiento
                                            ? false
                                            : { opacity: 0, x: -8 }
                                        }
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{
                                          duration: reducirMovimiento
                                            ? 0
                                            : 0.22,
                                          delay: reducirMovimiento
                                            ? 0
                                            : puestoIndice * 0.075,
                                        }}
                                        className={`flex min-w-0 items-center font-nav ${disenoCompacto ? "gap-1.5 text-xs sm:text-[13px]" : "gap-2 text-sm"}`}
                                      >
                                        <span className="w-5 shrink-0 font-bold text-[#555e6c] dark:text-white/75">
                                          {piloto.posicion}°
                                        </span>
                                        {piloto.numero != null && (
                                          <span
                                            className="shrink-0 font-extrabold"
                                            style={{ color }}
                                          >
                                            #{piloto.numero}
                                          </span>
                                        )}
                                        <span className="min-w-0 truncate font-bold">
                                          {piloto.nombre}
                                        </span>
                                      </motion.div>
                                    );
                                  })}
                                </div>
                                <Link
                                  to={`/resultados?temporada=${temporadaCarrera}&ronda=${rondaCarrera}&tipo=${tipoResultado}`}
                                  className={`${disenoCompacto ? "mt-2 text-xs" : "mt-4 text-sm"} inline-flex items-center gap-1.5 font-nav font-bold text-[#bf0d08] no-underline hover:underline dark:text-[#ff7772]`}
                                >
                                  Ver resultados completos
                                  <ArrowRight
                                    className="h-4 w-4 shrink-0"
                                    aria-hidden="true"
                                  />
                                </Link>
                              </div>
                            ) : (
                              <div
                                className={`${disenoCompacto ? "mt-2 pt-2" : "mt-4 pt-3"} border-t border-[#dce1e9] dark:border-white/20`}
                              >
                                {!sesion.inicio ? (
                                  <span className="font-nav text-sm text-[#697283] dark:text-white/75">
                                    Horario por confirmar
                                  </span>
                                ) : yaComenzo ? (
                                  <span className="font-nav text-sm text-[#697283] dark:text-white/75">
                                    {esEnCursoEstimado
                                      ? "Sesión en curso (estimado)"
                                      : tipoResultado
                                        ? "Resultados pendientes"
                                        : "Inicio transcurrido"}
                                  </span>
                                ) : (
                                  <>
                                    <span className="block font-nav text-[11px] font-bold uppercase tracking-wider text-[#717a89] dark:text-white/65">
                                      Comienza en
                                    </span>
                                    <strong className="mt-1 block font-racing text-base font-extrabold text-[#cc0b05] sm:text-lg dark:text-[#ff4545]">
                                      {calcularCuentaRegresiva(
                                        sesion.inicio.getTime() - ahora,
                                      )}
                                    </strong>
                                  </>
                                )}
                              </div>
                            )}
                          </motion.div>
                        </AnimatePresence>
                      </div>
                    </motion.article>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </div>
    </section>
  );
}

export default RaceWeekBanner;
