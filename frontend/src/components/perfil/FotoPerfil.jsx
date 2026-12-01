import { LoaderCircle, Save } from "lucide-react";
import FotoPiloto, { obtenerArchivoPiloto } from "../FotoPiloto";
import { obtenerColorEscuderia } from "../../utils/coloresF1";
import { TARJETA } from "./estilos";

export default function FotoPerfil({
  pilotos,
  cargandoDatos,
  errorCarga,
  avatarSeleccionado,
  guardandoAvatar,
  setAvatarSeleccionado,
  setMensajeAvatar,
  setErrorAvatar,
  guardarAvatar,
  usuario,
  mensajeAvatar,
  errorAvatar
}) {
  return (
    <>
        {/* FOTO DE PERFIL */}
        <section className={`${TARJETA} p-5 sm:p-7`}>
          <h2 className="text-xl font-black uppercase italic sm:text-2xl">
            Elegir foto de perfil
          </h2>

          <p className="mt-2 text-sm text-slate-500 dark:text-gray-400">
            Seleccioná un piloto disponible y guardá los cambios.
          </p>

          {!cargandoDatos && !errorCarga && (
            <>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {pilotos
                  .filter(
                    (piloto) =>
                      piloto.apellido?.trim().toLowerCase() !== "ocon" &&
                      obtenerArchivoPiloto(
                        piloto.id_piloto,
                        `${piloto.nombre} ${piloto.apellido}`,
                      ),
                  )
                  .map((piloto) => {
                    const seleccionado =
                      String(avatarSeleccionado) === String(piloto.id_piloto);

                    const color = obtenerColorEscuderia(piloto.id_escuderia);

                    return (
                      <button
                        key={piloto.id_piloto}
                        type="button"
                        disabled={guardandoAvatar}
                        onClick={() => {
                          setAvatarSeleccionado(piloto.id_piloto);
                          setMensajeAvatar("");
                          setErrorAvatar("");
                        }}
                        aria-pressed={seleccionado}
                        className={`flex w-[calc(50%-0.375rem)] flex-col items-center gap-3 rounded-xl border p-3 transition-all hover:brightness-105 dark:hover:brightness-125 disabled:opacity-60 [--avatar-fondo:#f8fafc] dark:[--avatar-fondo:#1b1c25] sm:w-[calc(33.333%-0.5rem)] lg:w-[calc(16.666%-0.625rem)] ${
                          seleccionado ? "ring-2 ring-[#e10600]" : ""
                        }`}
                        style={{
                          backgroundImage: `linear-gradient(145deg, ${color}55, var(--avatar-fondo, #1b1c25) 85%)`,
                          borderColor: seleccionado ? "#e10600" : `${color}88`,
                        }}
                      >
                        <FotoPiloto
                          idPiloto={piloto.id_piloto}
                          nombre={`${piloto.nombre} ${piloto.apellido}`}
                          colorEquipo={color}
                          temporada="2026"
                          tamano="lg"
                          className="!h-20 !w-20"
                        />

                        <span className="text-center text-xs font-semibold text-[#15151d] dark:text-white">
                          {piloto.nombre} {piloto.apellido}
                        </span>
                      </button>
                    );
                  })}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setAvatarSeleccionado("");
                    setMensajeAvatar("");
                    setErrorAvatar("");
                  }}
                  disabled={guardandoAvatar}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-[#15151d] hover:bg-slate-100 dark:border-white/20 dark:text-white dark:hover:bg-white/10 disabled:opacity-60"
                >
                  Quitar foto de perfil
                </button>

                <button
                  type="button"
                  onClick={guardarAvatar}
                  disabled={
                    guardandoAvatar ||
                    (avatarSeleccionado || null) ===
                      (usuario.id_piloto_avatar || null)
                  }
                  className="inline-flex items-center gap-2 rounded-xl bg-[#e10600] px-6 py-3 text-sm font-bold text-white hover:bg-[#b90500] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {guardandoAvatar ? (
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {guardandoAvatar ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </>
          )}

          {cargandoDatos && (
            <p className="mt-4 text-sm text-slate-500 dark:text-gray-400">Cargando pilotos...</p>
          )}

          {errorCarga && (
            <p className="mt-4 text-sm text-red-700 dark:text-red-400" role="alert">
              {errorCarga}
            </p>
          )}

          {mensajeAvatar && (
            <p className="mt-4 text-sm text-emerald-700 dark:text-emerald-400" role="status">
              {mensajeAvatar}
            </p>
          )}

          {errorAvatar && (
            <p className="mt-4 text-sm text-red-700 dark:text-red-400" role="alert">
              {errorAvatar}
            </p>
          )}
        </section>

    </>
  );
}
