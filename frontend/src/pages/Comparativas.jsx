import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { GitCompareArrows, UserRound, Flag } from "lucide-react";
import { TEMPORADAS, TEMPORADA_ACTUAL } from "../utils/temporadas";
import { META_PUBLICA } from "../utils/cachePublica";
import { fondoPiloto, fondoEscuderia } from "../utils/fondosFavoritos";
import { obtenerColorEscuderia } from "../utils/coloresF1";
import FondoTarjetaInicio from "../components/FondoTarjetaInicio";

const opciones = [
  { valor: "pilotos", nombre: "Pilotos" },
  { valor: "escuderias", nombre: "Escuderías" },
];

// El fondo cambia con un fundido; no altera el diseño de FavoritosInicio.
function FondoComparativaAnimado({ src, clave }) {
  const reducirMovimiento = useReducedMotion();
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <AnimatePresence initial={false}>
        <motion.div
          key={clave}
          className="absolute inset-0"
          initial={reducirMovimiento ? false : { opacity: 0, scale: 1.025 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reducirMovimiento ? { opacity: 0 } : { opacity: 0, scale: 1.015 }}
          transition={{ duration: reducirMovimiento ? 0 : 0.42, ease: [0.22, 1, 0.36, 1] }}
        >
          <FondoTarjetaInicio src={src} destacarFoto />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

const estiloCampo = "min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 font-nav font-semibold text-slate-900 outline-none focus-visible:border-[#e10600] focus-visible:ring-2 focus-visible:ring-[#e10600]/20 dark:border-white/20 dark:bg-[#1d1f29] dark:text-white";

export default function Comparativas() {
  const [temporada, setTemporada] = useState(TEMPORADA_ACTUAL);
  const [categoria, setCategoria] = useState("pilotos");
  const [seleccionA, setSeleccionA] = useState("");
  const [seleccionB, setSeleccionB] = useState("");
  const reducirMovimiento = useReducedMotion();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["publico", "comparativas", temporada, categoria],
    queryFn: async ({ signal }) => {
      const respuesta = await fetch(`/api/comparativas?temporada=${temporada}&categoria=${categoria}`, { signal });
      const contenido = await respuesta.json();
      if (!respuesta.ok) throw new Error(contenido.mensaje || "Comparativa no disponible");
      return contenido;
    },
    staleTime: 60 * 1000,
    meta: META_PUBLICA,
  });
  const elementos = data?.elementos ?? [];
  const primero = elementos.find((e) => e.id === seleccionA) ?? elementos[0] ?? null;
  const segundo = elementos.find((e) => e.id === seleccionB && e.id !== primero?.id)
    ?? elementos.find((e) => e.id !== primero?.id) ?? null;
  const rutaDetalle = (id) => categoria === "pilotos" ? `/pilotos/${id}` : `/escuderias/${id}`;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
      <header className="mb-5 border-b border-black/10 pb-5 dark:border-white/10">
        <div className="border-l-4 border-[#e10600] pl-3 sm:pl-4">
          <p className="mb-1 font-nav text-[10px] font-bold uppercase tracking-[0.16em] text-[#e10600]">
            FÓRMULA 1 · ESTADÍSTICAS
          </p>
          <h1 className="m-0 flex items-center gap-2 font-racing text-2xl font-extrabold uppercase italic tracking-tight sm:text-3xl lg:text-4xl">
            <GitCompareArrows className="h-6 w-6 shrink-0 text-[#e10600] sm:h-7 sm:w-7" strokeWidth={2.2} aria-hidden="true" />
            Comparativas históricas
          </h1>
          <p className="mt-1.5 max-w-2xl font-nav text-sm leading-snug text-gray-600 dark:text-gray-400">
            Compará puntos, victorias y clasificación de una misma temporada. Datos importados en MySQL.
          </p>
        </div>
      </header>
      <div className="mt-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2 dark:border-white/10 dark:bg-[#1b1c25]">
        <label className="flex flex-col gap-2 font-nav text-sm font-bold">Temporada
          <select value={temporada} onChange={(e) => { setTemporada(e.target.value); setSeleccionA(""); setSeleccionB(""); }} className={estiloCampo}>
            {TEMPORADAS.map((anio) => <option value={anio} key={anio}>{anio}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-2 font-nav text-sm font-bold">Categoría
          <select value={categoria} onChange={(e) => { setCategoria(e.target.value); setSeleccionA(""); setSeleccionB(""); }} className={estiloCampo}>
            {opciones.map((op) => <option key={op.valor} value={op.valor}>{op.nombre}</option>)}
          </select>
        </label>
      </div>
      {isPending ? <p role="status" className="mt-6">Cargando clasificaciones...</p> :
        isError ? <div role="alert" className="mt-6">No se pudieron cargar los datos. <button type="button" onClick={() => refetch()} className="font-bold text-[#e10600] underline">Reintentar</button></div> :
        elementos.length < 2 ? <p className="mt-6">Todavía no hay suficientes datos importados para comparar esta temporada.</p> : (
          <>
            <motion.section
              key={`${temporada}-${categoria}`}
              className="mt-6 grid gap-4 md:grid-cols-2"
              aria-label="Participantes de la comparación"
              initial={reducirMovimiento ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducirMovimiento ? 0 : 0.3, ease: "easeOut" }}
            >
              {[
                { clave: "a", elegido: primero, valor: primero?.id ?? "", cambiar: setSeleccionA },
                { clave: "b", elegido: segundo, valor: segundo?.id ?? "", cambiar: setSeleccionB },
              ].map(({ clave, elegido, valor, cambiar }) => (
                <div
                  key={clave}
                  className="group relative isolate flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-300/80 border-t-4 bg-white p-5 text-[#15151d] shadow-[0_12px_30px_rgba(0,0,0,0.12)] dark:border-white/20 dark:bg-[#171923] dark:text-white dark:shadow-[0_12px_30px_rgba(0,0,0,0.20)]"
                  style={{
                    borderTopColor:
                      categoria === "escuderias"
                        ? obtenerColorEscuderia(elegido?.id)
                        : "#e10600",
                  }}
                >
                  <FondoComparativaAnimado
                    src={categoria === "pilotos" ? fondoPiloto(elegido) : fondoEscuderia(elegido)}
                    clave={`${temporada}-${categoria}-${elegido?.id ?? "vacio"}`}
                  />
                  <div className="relative z-10 flex h-full flex-col">
                  <label className="inline-flex items-center gap-2 font-nav text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-white/85" htmlFor={`comparar-${clave}`}>
                    {categoria === "pilotos" ? <UserRound className="h-4 w-4" aria-hidden="true" /> : <Flag className="h-4 w-4" aria-hidden="true" />}
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: categoria === "escuderias" ? obtenerColorEscuderia(elegido?.id) : "#e10600" }} aria-hidden="true" />
                    Participante {clave.toUpperCase()}
                  </label>
                  <select id={`comparar-${clave}`} className={`${estiloCampo} mt-2`} value={valor}
                    onChange={(e) => cambiar(e.target.value)}>
                    {elementos.filter(e => clave === "a" ? e.id !== segundo?.id : e.id !== primero?.id).map(e => <option key={e.id} value={e.id}>{e.nombre}</option>)}
                  </select>
                  {elegido && <>
                    <h2 className="mt-5 flex min-h-12 items-center gap-2 font-racing text-xl font-bold leading-tight">
                      {categoria === "pilotos" ? <UserRound className="h-5 w-5 shrink-0 text-[#e10600]" aria-hidden="true" /> : <Flag className="h-5 w-5 shrink-0" style={{ color: obtenerColorEscuderia(elegido.id) }} aria-hidden="true" />}
                      <span className="min-w-0 break-words">{elegido.nombre}</span>
                    </h2>
                    <dl className="mt-3 grid grid-cols-3 gap-2 text-center">
                      {[
                        ["Posición", elegido.posicion ? `${elegido.posicion}°` : "—"],
                        ["Puntos", elegido.puntos],
                        ["Victorias", elegido.victorias],
                      ].map(([etiqueta, numero]) => <div key={etiqueta} className="min-w-0 rounded-lg border border-slate-200/90 bg-white/85 p-3 text-center shadow-sm backdrop-blur-[3px] dark:border-white/10 dark:bg-black/35 dark:shadow-none">
                        <dt className="font-nav text-[10px] font-bold uppercase tracking-wide text-slate-600 dark:text-white/70">{etiqueta}</dt>
                        <dd className="mt-1 break-words font-racing text-xl font-bold tabular-nums text-[#15151d] dark:text-white sm:text-2xl">{numero}</dd>
                      </div>)}
                    </dl>
                    <Link className="mt-auto inline-block w-fit pt-5 font-nav text-sm font-bold text-[#ce1e19] underline dark:text-[#ff8b86]" to={`${rutaDetalle(elegido.id)}?temporada=${temporada}`}>Ver perfil</Link>
                  </>}
                  </div>
                </div>
              ))}
            </motion.section>
            {primero && segundo && <p className="mt-4 font-nav text-sm text-slate-600 dark:text-slate-300">
              Diferencia de puntos: <strong>{Math.abs(primero.puntos - segundo.puntos).toLocaleString("es-AR")}</strong> · Diferencia de victorias: <strong>{Math.abs(primero.victorias - segundo.victorias)}</strong>
            </p>}
            <p className="mt-3 font-nav text-xs text-slate-500 dark:text-slate-400">{data?.actualizadoEn ? `Última escritura de clasificaciones: ${new Date(data.actualizadoEn).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })} (Argentina).` : "Todavía no se registró una fecha de sincronización para esta temporada."}</p>
          </>
        )}
    </main>
  );
}
