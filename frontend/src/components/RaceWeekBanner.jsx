import { seleccionarCarreras, navegacionRaceWeek } from "../utils/seleccionRaceWeek";
import {
  ZONA_ARGENTINA,
  TIPOS_RESULTADO,
  MINUTOS_ESTIMADOS_SESION,
  MARGEN_PUBLICACION_PRACTICAS,
  formatearFecha,
  formatearHora,
  calcularCuentaRegresiva,
  BANDERAS,
  cajaMensaje,
  columnasSesion,
} from "../utils/raceWeekPresentacion";
import { useEffect, useMemo, useState } from "react";
import useRelojVisible from "../hooks/useRelojVisible";
import { useQuery } from "@tanstack/react-query";
import { crearFechaUTC, obtenerSesiones } from "../utils/sesionesF1";
import {
  HORA,
  MINUTO,
  META_PUBLICA,
  esGPConsolidado,
  vigenciaCalendario,
} from "../utils/cachePublica";
import { obtenerTemporadaActual } from "../utils/temporadas";
import { estadoPretemporada } from "../utils/pretemporada2027";
import PretemporadaBanner from "./PretemporadaBanner";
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

function RaceWeekBanner({ onEstadoSemana, onVistaHistorica }) {
  const ahora = useRelojVisible(30000);
  const estado = estadoPretemporada(ahora);
  const temporada = obtenerTemporadaActual(new Date(ahora));
  // La navegación histórica no altera la fase real de la temporada.
  const [faseHistorica, setFaseHistorica] = useState(null);
  const viendoHistorico = Boolean(estado.fase && faseHistorica === estado.fase);
  const abrirHistorico = () => setFaseHistorica(estado.fase);
  const volverAlPresente = () => setFaseHistorica(null);

  useEffect(() => {
    onVistaHistorica?.(viendoHistorico);
  }, [viendoHistorico, onVistaHistorica]);

  useEffect(() => {
    if (estado.fase === "tests" || viendoHistorico) onEstadoSemana?.(false);
  }, [estado.fase, viendoHistorico, onEstadoSemana]);

  if (viendoHistorico) {
    const etiqueta = estado.fase === "tests" ? "Volver a pretemporada" : "Volver al calendario 2027";
    return <RaceWeekCarreras key="historico-2026" temporada="2026" historico onSiguienteTemporada={volverAlPresente} etiquetaSiguienteTemporada={etiqueta} />;
  }

  if (estado.fase === "tests") return <PretemporadaBanner estado={estado} onAnterior={abrirHistorico} />;

  return <RaceWeekCarreras key={temporada} temporada={temporada} onEstadoSemana={onEstadoSemana} onAnteriorTemporada={estado.fase === "primer-gp" ? abrirHistorico : undefined} />;
}

function RaceWeekCarreras({ temporada, onEstadoSemana, historico = false, onAnteriorTemporada, onSiguienteTemporada, etiquetaSiguienteTemporada }) {
  const reducirMovimiento = useReducedMotion();
  // El reloj sigue actualizado cada segundo sin reiniciar las animaciones.
  // null: mostrar automáticamente el GP de esta semana (o el siguiente).
  const [rondaSeleccionada, setRondaSeleccionada] = useState(null);
  const [direccionNavegacion, setDireccionNavegacion] = useState(1);
  const ahora = useRelojVisible(1000);

  const estado = estadoPretemporada(ahora);

  // Misma consulta compartida con Calendario y Resultados.
  const calendario = useQuery({
    queryKey: ["publico", "carreras", temporada],
    queryFn: async ({ signal }) => {
      const respuesta = await fetch(`/api/carreras?temporada=${temporada}`, { signal });
      if (!respuesta.ok) throw new Error("No se pudo consultar el calendario");
      const datos = await respuesta.json();
      if (!Array.isArray(datos?.carreras))
        throw new Error("Formato de calendario incorrecto");
      return datos;
    },
    staleTime: vigenciaCalendario(temporada),
    refetchInterval: consulta => !historico && estado.fase === "primer-gp" && !consulta.state.data?.carreras?.some(evento => String(evento.round) === "1" && evento.date) ? 30 * MINUTO : false,
    meta: META_PUBLICA,
  });
  const carreras = calendario.data?.carreras ?? [];
  // Después de los tests, si el proveedor todavía no publicó la ronda 1, mostrar
  // las fechas oficiales sin inventar sesiones ni activar recordatorios.
  const mostrarPrimerGP = !historico && estado.fase === "primer-gp" && !carreras.some(evento => String(evento.round) === "1" && evento.date);
  const cargando = !calendario.data && calendario.isPending;
  const error = !calendario.data && calendario.isError;

  // Ordenar por ronda para que las flechas siempre recorran el calendario.
  const carrerasOrdenadas = useMemo(
    () => [...carreras].sort((a, b) => Number(a.round) - Number(b.round)),
    [carreras],
  );

  const { carreraSemana, proximaCarrera, carreraPorDefecto, diaSemana } = seleccionarCarreras(carrerasOrdenadas, ahora);

  const indiceElegido = carrerasOrdenadas.findIndex(
    (evento) => String(evento.round) === rondaSeleccionada,
  );
  const indicePorDefecto = carrerasOrdenadas.findIndex(
    (evento) => evento === carreraPorDefecto,
  );
  const indiceActual = indiceElegido >= 0 ? indiceElegido : historico ? carrerasOrdenadas.length - 1 : indicePorDefecto;
  const carrera = carrerasOrdenadas[indiceActual] || null;
  // Se reutilizan las sesiones al actualizar el contador cada segundo.
  const sesionesCarrera = useMemo(
    () => (carrera ? obtenerSesiones(carrera) : []),
    [carrera],
  );
  const { anterior, siguiente } = navegacionRaceWeek(indiceActual, carrerasOrdenadas.length, Boolean(onAnteriorTemporada), Boolean(onSiguienteTemporada));
  const hayAnterior = Boolean(anterior);
  const haySiguiente = Boolean(siguiente);

  // Esta bandera representa la semana real, no la carrera seleccionada.
  const esSemanaCarrera = !historico && Boolean(carreraSemana);
  const esCarreraActual = Boolean(
    !historico && carreraSemana &&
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
    const destino = desplazamiento < 0 ? anterior : siguiente;
    if (destino === "temporada") {
      if (desplazamiento < 0) onAnteriorTemporada?.();
      else onSiguienteTemporada?.();
      return;
    }
    if (destino !== "gp") return;
    const siguienteIndice = indiceActual + desplazamiento;
    setDireccionNavegacion(desplazamiento > 0 ? 1 : -1);
    setRondaSeleccionada(String(carrerasOrdenadas[siguienteIndice].round));
  }

  // Comunicar al Inicio el estado real del calendario, sin una segunda consulta.
  // null indica que todavía se está cargando o no hay datos válidos.
  useEffect(() => {
    if (mostrarPrimerGP) {
      onEstadoSemana?.(false);
    } else if (cargando || error || carreras.length === 0) {
      onEstadoSemana?.(null);
    } else {
      onEstadoSemana?.(esSemanaCarrera);
    }
  }, [mostrarPrimerGP, cargando, error, carreras.length, esSemanaCarrera, onEstadoSemana]);

  // Datos del Gran Premio seleccionado
  const temporadaCarrera = carrera?.season || temporada;
  const rondaCarrera = carrera?.round;
  const fechaGP = carrera?.date;

  // Buscar cuándo empieza la primera sesión
  // para la cual consultamos resultados.
  const fechasResultados = sesionesCarrera
    .filter((sesion) => ["Qualifying", "Sprint", "Carrera"].includes(sesion.id))
    .map((sesion) => sesion.inicio?.getTime())
    .filter(Number.isFinite);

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
      !mostrarPrimerGP && Boolean(rondaCarrera) &&
      (primeraSesionResultados === null
        ? Boolean(fechaGP && new Date(ahora).toISOString().slice(0, 10) > fechaGP)
        : ahora >= primeraSesionResultados),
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
    enabled: !mostrarPrimerGP && Boolean(fechaGP && carrera && practicasHabilitadas.length > 0),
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
  if (mostrarPrimerGP) return <PretemporadaBanner estado={estado} primerGP onAnterior={onAnteriorTemporada} />;

  const botonVolver = historico && onSiguienteTemporada ? (
    <button
      type="button"
      onClick={onSiguienteTemporada}
      aria-label={etiquetaSiguienteTemporada}
      title={etiquetaSiguienteTemporada}
      className="inline-flex items-center justify-center gap-1 rounded-lg border border-[#d7dce6] bg-white/90 px-3 py-2 text-center font-nav text-xs font-bold leading-tight text-[#b90000] shadow-sm transition-colors hover:border-[#e10600] hover:bg-[#e10600] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] sm:text-sm dark:border-white/20 dark:bg-black/55 dark:text-[#ff7772] dark:shadow-none dark:hover:bg-[#e10600] dark:hover:text-white dark:focus-visible:outline-white"
    >
      <span className="hidden sm:inline">{etiquetaSiguienteTemporada}</span>
      <span className="sm:hidden">{etiquetaSiguienteTemporada === "Volver a pretemporada" ? "Pretemporada" : "Calendario 2027"}</span>
      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
    </button>
  ) : null;

  // Conservar una salida del historial aunque falle o todavía cargue el calendario.
  function conRetornoHistorico(contenido) {
    return botonVolver ? (
      <div className="flex flex-col items-stretch gap-3 rounded-2xl p-3">
        <div className="flex justify-center">{botonVolver}</div>
        {contenido}
      </div>
    ) : contenido;
  }

  if (cargando) return conRetornoHistorico(<SkeletonRaceWeek />);

  if (error) {
    return conRetornoHistorico(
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
    return conRetornoHistorico(
      <div className={cajaMensaje}>
        <CalendarDays
          className="mx-auto mb-3 h-6 w-6 text-[#e10600]"
          aria-hidden="true"
        />
        No hay próximos Grandes Premios programados.
      </div>
    );
  }

  const sesiones = sesionesCarrera;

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
  const carreraPasada = crearFechaUTC(carrera.date, carrera.time)
    ? fechaCarrera.getTime() + 2 * HORA < ahora
    : new Date(ahora).toISOString().slice(0, 10) > carrera.date;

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
          aria-label={anterior === "temporada" ? "Ver último Gran Premio de 2026" : "Ver Gran Premio anterior"}
          title={
            anterior === "temporada"
              ? "Último Gran Premio de 2026"
              : anterior === "gp" ? carrerasOrdenadas[indiceActual - 1].raceName : "Primer Gran Premio"
          }
          className="inline-flex items-center gap-1 rounded-lg border border-[#d7dce6] bg-white/90 px-3 py-2 font-nav text-xs font-bold text-[#292d37] shadow-sm transition-colors hover:border-[#e10600] hover:bg-[#e10600] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#d7dce6] disabled:hover:bg-white/90 sm:text-sm dark:border-white/20 dark:bg-black/55 dark:text-white dark:shadow-none dark:hover:bg-[#e10600] dark:focus-visible:outline-white dark:disabled:hover:border-white/20 dark:disabled:hover:bg-black/55"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">Anterior</span>
        </button>
        <div className={botonVolver ? "flex min-w-0 flex-1 flex-col items-center justify-center gap-2 sm:flex-row sm:flex-wrap" : "flex min-w-0 items-center justify-center"}>
          <span className="rounded-full border border-[#d7dce6] bg-white/85 px-3 py-1.5 text-center font-nav text-xs font-semibold text-[#4b5364] backdrop-blur-sm dark:border-white/15 dark:bg-black/45 dark:text-white/85">
            {historico ? "2026 · " : ""}GP {indiceActual + 1} de {carrerasOrdenadas.length}
          </span>
          {botonVolver}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navegarCarrera(1)}
            disabled={!haySiguiente}
            aria-label={siguiente === "temporada" ? etiquetaSiguienteTemporada : "Ver Gran Premio siguiente"}
            title={
              siguiente === "temporada"
                ? etiquetaSiguienteTemporada
                : siguiente === "gp" ? carrerasOrdenadas[indiceActual + 1].raceName : "Último Gran Premio"
            }
            className="inline-flex items-center gap-1 rounded-lg border border-[#d7dce6] bg-white/90 px-3 py-2 font-nav text-xs font-bold text-[#292d37] shadow-sm transition-colors hover:border-[#e10600] hover:bg-[#e10600] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-[#d7dce6] disabled:hover:bg-white/90 sm:text-sm dark:border-white/20 dark:bg-black/55 dark:text-white dark:shadow-none dark:hover:bg-[#e10600] dark:focus-visible:outline-white dark:disabled:hover:border-white/20 dark:disabled:hover:bg-black/55"
          >
            <span className="hidden sm:inline">Siguiente</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
          {!historico && <CampanitaRecordatorios carrera={carreraRecordatorios} />}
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
