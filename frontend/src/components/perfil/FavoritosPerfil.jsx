import { AlertCircle, ArrowUpRight, CheckCircle2, ChevronDown, Flag, LoaderCircle, Save, Star, UserRound } from "lucide-react";
import { Link } from "react-router";
import FondoTarjetaInicio from "../FondoTarjetaInicio";
import { obtenerColorEscuderia } from "../../utils/coloresF1";
import { fondoPiloto, fondoEscuderia } from "../../utils/fondosFavoritos";
import { TARJETA, SELECT } from "./estilos";

export default function FavoritosPerfil({
  usuario,
  pilotoFavorito,
  escuderiaFavorita,
  temporadaFavoritos,
  pilotos,
  escuderias,
  cargandoDatos,
  errorCarga,
  errorGuardado,
  mensaje,
  guardarFavoritos,
  guardando,
  pilotoSeleccionado,
  escuderiaSeleccionada,
  setPilotoSeleccionado,
  setEscuderiaSeleccionada,
  setMensaje
}) {
  return (
    <>
        {/* FAVORITOS: tres tarjetas en una misma fila en pantallas grandes */}
        <section aria-labelledby="perfil-favoritos">
          <div className="mb-3 flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e10600]/15 text-[#e10600]">
              <Star className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="perfil-favoritos"
                className="text-lg font-black uppercase italic tracking-tight sm:text-xl"
              >
                Mis favoritos
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
                Tu piloto y escudería favoritos.
              </p>
            </div>
          </div>

          <div className="grid items-stretch gap-3 md:grid-cols-2 xl:grid-cols-3">
            {/* PILOTO FAVORITO: fondo idéntico al utilizado en Inicio */}
            <article
              className={`${TARJETA} group relative isolate flex h-full min-h-48 min-w-0 flex-col overflow-hidden border-t-[3px] p-4 text-[#15151d] dark:text-white`}
              style={{
                borderTopColor: pilotoFavorito
                  ? obtenerColorEscuderia(pilotoFavorito.id_escuderia)
                  : "#e10600",
              }}
            >
              <FondoTarjetaInicio
                destacarFoto
                src={fondoPiloto(
                  pilotoFavorito
                    ? {
                        id: pilotoFavorito.id_piloto,
                        nombre: `${pilotoFavorito.nombre} ${pilotoFavorito.apellido}`,
                      }
                    : null,
                )}
              />
              <div className="pointer-events-none absolute inset-0 z-[1] bg-transparent dark:bg-gradient-to-r dark:from-[#101119]/80 dark:via-[#101119]/55 dark:to-[#101119]/30" />
              <div className="relative z-10 flex h-full flex-col">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-white/85">
                  <UserRound
                    className="h-4 w-4 shrink-0 text-[#e10600] dark:text-[#ff6660]"
                    aria-hidden="true"
                  />
                  Piloto favorito
                </p>
                <h3 className="mt-3 break-words font-racing text-lg font-extrabold text-[#15151d] dark:text-white dark:drop-shadow-md">
                  {pilotoFavorito
                    ? `${pilotoFavorito.nombre} ${pilotoFavorito.apellido}`
                    : usuario.id_piloto_favorito || "Sin seleccionar"}
                </h3>
                {pilotoFavorito ? (
                  <Link
                    to={`/pilotos/${pilotoFavorito.id_piloto}?temporada=${temporadaFavoritos}`}
                    className="mt-auto inline-flex w-fit items-center gap-1.5 pt-4 text-xs font-bold text-[#bc2420] no-underline transition-colors hover:text-[#e10600] dark:text-[#ff9893] dark:hover:text-white"
                  >
                    Ver perfil del piloto
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href="#personalizar-favoritos"
                    className="mt-auto inline-flex w-fit items-center gap-1.5 pt-4 text-xs font-bold text-[#bc2420] no-underline hover:text-[#e10600] dark:text-[#ff9893] dark:hover:text-white"
                  >
                    Elegir piloto
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>

            {/* ESCUDERÍA FAVORITA: fondo idéntico al utilizado en Inicio */}
            <article
              className={`${TARJETA} group relative isolate flex h-full min-h-48 min-w-0 flex-col overflow-hidden border-t-[3px] p-4 text-[#15151d] dark:text-white`}
              style={{
                borderTopColor: escuderiaFavorita
                  ? obtenerColorEscuderia(escuderiaFavorita.id_escuderia)
                  : "#e10600",
              }}
            >
              <FondoTarjetaInicio
                destacarFoto
                src={fondoEscuderia(
                  escuderiaFavorita
                    ? {
                        id: escuderiaFavorita.id_escuderia,
                        nombre: escuderiaFavorita.nombre,
                      }
                    : null,
                )}
              />
              <div className="pointer-events-none absolute inset-0 z-[1] bg-transparent dark:bg-gradient-to-r dark:from-[#101119]/80 dark:via-[#101119]/55 dark:to-[#101119]/30" />
              <div className="relative z-10 flex h-full flex-col">
                <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-700 dark:text-white/85">
                  <Flag
                    className="h-4 w-4 shrink-0 text-[#e10600] dark:text-[#ff6660]"
                    aria-hidden="true"
                  />
                  Escudería favorita
                </p>
                <h3 className="mt-3 break-words font-racing text-lg font-extrabold text-[#15151d] dark:text-white dark:drop-shadow-md">
                  {escuderiaFavorita
                    ? escuderiaFavorita.nombre
                    : usuario.id_escuderia_favorita || "Sin seleccionar"}
                </h3>
                {escuderiaFavorita ? (
                  <Link
                    to={`/escuderias/${escuderiaFavorita.id_escuderia}?temporada=${temporadaFavoritos}`}
                    className="mt-auto inline-flex w-fit items-center gap-1.5 pt-4 text-xs font-bold text-[#bc2420] no-underline transition-colors hover:text-[#e10600] dark:text-[#ff9893] dark:hover:text-white"
                  >
                    Ver perfil de escudería
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <a
                    href="#personalizar-favoritos"
                    className="mt-auto inline-flex w-fit items-center gap-1.5 pt-4 text-xs font-bold text-[#bc2420] no-underline hover:text-[#e10600] dark:text-[#ff9893] dark:hover:text-white"
                  >
                    Elegir escudería
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </article>

            {/* PERSONALIZAR FAVORITOS: tercera tarjeta de la misma fila */}
            <section
              id="personalizar-favoritos"
              className={`${TARJETA} min-w-0 scroll-mt-28 border-t-[3px] border-t-[#e10600] p-4 md:col-span-2 xl:col-span-1`}
              aria-labelledby="personalizar-titulo"
            >
              <h3
                id="personalizar-titulo"
                className="flex items-center gap-2 text-sm font-black uppercase italic tracking-tight text-[#15151d] dark:text-white"
              >
                <Star
                  className="h-4 w-4 shrink-0 text-[#e10600]"
                  aria-hidden="true"
                />
                Personalizar mis favoritos
              </h3>
              <form onSubmit={guardarFavoritos} className="mt-3">
                {cargandoDatos && (
                  <p
                    className="flex items-center gap-2 text-sm text-slate-600 dark:text-gray-300"
                    role="status"
                  >
                    <LoaderCircle
                      className="h-4 w-4 animate-spin text-[#e10600]"
                      aria-hidden="true"
                    />
                    Cargando opciones...
                  </p>
                )}

                {errorCarga && (
                  <p
                    className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-700 dark:text-red-200"
                    role="alert"
                  >
                    <AlertCircle
                      className="h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                    {errorCarga}
                  </p>
                )}

                {!cargandoDatos && !errorCarga && (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1">
                      <div className="min-w-0">
                        <label
                          htmlFor="piloto-favorito"
                          className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-gray-300"
                        >
                          <UserRound
                            className="h-3.5 w-3.5 text-[#e10600]"
                            aria-hidden="true"
                          />
                          Piloto
                        </label>
                        <div className="relative">
                          <select
                            id="piloto-favorito"
                            className={SELECT}
                            value={pilotoSeleccionado}
                            onChange={(e) => {
                              setPilotoSeleccionado(e.target.value);
                              setMensaje("");
                            }}
                            disabled={guardando}
                          >
                            <option value="">Sin seleccionar</option>
                            {pilotos.map((piloto) => (
                              <option
                                key={piloto.id_piloto}
                                value={piloto.id_piloto}
                              >
                                {piloto.nombre} {piloto.apellido}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-gray-400"
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      <div className="min-w-0">
                        <label
                          htmlFor="escuderia-favorita"
                          className="mb-1 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-slate-600 dark:text-gray-300"
                        >
                          <Flag
                            className="h-3.5 w-3.5 text-[#e10600]"
                            aria-hidden="true"
                          />
                          Escudería
                        </label>
                        <div className="relative">
                          <select
                            id="escuderia-favorita"
                            className={SELECT}
                            value={escuderiaSeleccionada}
                            onChange={(e) => {
                              setEscuderiaSeleccionada(e.target.value);
                              setMensaje("");
                            }}
                            disabled={guardando}
                          >
                            <option value="">Sin seleccionar</option>
                            {escuderias.map((equipo) => (
                              <option
                                key={equipo.id_escuderia}
                                value={equipo.id_escuderia}
                              >
                                {equipo.nombre}
                              </option>
                            ))}
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-gray-400"
                            aria-hidden="true"
                          />
                        </div>
                      </div>
                    </div>

                    {errorGuardado && (
                      <p
                        className="mt-3 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-2.5 text-xs text-red-700 dark:text-red-200"
                        role="alert"
                      >
                        <AlertCircle
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        {errorGuardado}
                      </p>
                    )}

                    {mensaje && (
                      <p
                        className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-xs text-emerald-700 dark:text-emerald-300"
                        role="status"
                      >
                        <CheckCircle2
                          className="h-4 w-4 shrink-0"
                          aria-hidden="true"
                        />
                        {mensaje}
                      </p>
                    )}

                    <div className="mt-3 flex justify-end border-t border-slate-200 pt-3 dark:border-white/10">
                      <button
                        type="submit"
                        disabled={guardando}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#e10600] px-4 py-2.5 text-xs font-extrabold uppercase tracking-wide text-white transition-colors hover:bg-[#b90500] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto xl:w-full"
                      >
                        {guardando ? (
                          <LoaderCircle
                            className="h-4 w-4 animate-spin"
                            aria-hidden="true"
                          />
                        ) : (
                          <Save className="h-4 w-4" aria-hidden="true" />
                        )}
                        {guardando ? "Guardando..." : "Guardar favoritos"}
                      </button>
                    </div>
                  </>
                )}
              </form>
            </section>
          </div>
        </section>

    </>
  );
}
