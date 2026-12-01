import { ArrowDownRight, Mail, UserRound, UsersRound } from "lucide-react";
import FotoPiloto from "../FotoPiloto";
import { obtenerColorEscuderia } from "../../utils/coloresF1";
import { TARJETA } from "./estilos";

export default function ResumenCuenta({
  usuario,
  pilotoAvatar,
  nombreAvatar,
  pilotoFavorito
}) {
  return (
    <>
        {/* INFORMACIÓN DE LA CUENTA - RESUMEN COMPACTO */}
        <section
          className={`${TARJETA} overflow-hidden`}
          aria-labelledby="perfil-cuenta"
        >
          <div className="h-1 bg-[#e10600]" />
          <div className="flex items-center gap-3 p-4 sm:gap-4 sm:px-5 sm:py-4">
            {usuario.id_piloto_avatar ? (
              <FotoPiloto
                idPiloto={usuario.id_piloto_avatar}
                nombre={nombreAvatar}
                colorEquipo={obtenerColorEscuderia(
                  pilotoAvatar?.id_escuderia || usuario.id_escuderia_avatar,
                )}
                temporada="2026"
                tamano="lg"
                className="!h-14 !w-14"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#e10600] text-xl font-black text-white">
                {usuario.nombre_usuario?.charAt(0).toUpperCase() || "U"}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#c92420] dark:text-[#ff6862]">
                Cuenta personal
              </p>
              <h2
                id="perfil-cuenta"
                className="mt-0.5 break-words text-xl font-extrabold sm:text-2xl"
              >
                {usuario.nombre_usuario}
              </h2>
              <p className="mt-0.5 break-all text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
                {usuario.correo}
              </p>
            </div>
          </div>
          <div className="grid gap-px border-t border-slate-200 bg-slate-200/70 dark:border-white/10 dark:bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="min-w-0 bg-white px-4 py-3 dark:bg-[#1b1c25] sm:px-5">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                <UserRound
                  className="h-4 w-4 shrink-0 text-[#e10600]"
                  aria-hidden="true"
                />
                Nombre de usuario
              </p>
              <strong className="mt-1 block break-words text-sm font-bold text-[#15151d] dark:text-white">
                {usuario.nombre_usuario}
              </strong>
            </div>
            <div className="min-w-0 bg-white px-4 py-3 dark:bg-[#1b1c25] sm:px-5">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                <Mail
                  className="h-4 w-4 shrink-0 text-[#e10600]"
                  aria-hidden="true"
                />
                Correo electrónico
              </p>
              <strong className="mt-1 block break-all text-sm font-bold text-[#15151d] dark:text-white">
                {usuario.correo}
              </strong>
            </div>
            <div className="min-w-0 bg-white px-4 py-3 dark:bg-[#1b1c25] sm:px-5">
              <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-gray-400">
                <UsersRound
                  className="h-4 w-4 shrink-0 text-[#e10600]"
                  aria-hidden="true"
                />
                Tipo de cuenta
              </p>
              <strong className="mt-1 block text-sm font-bold text-[#15151d] dark:text-white">
                {usuario.rol === "admin" ? "Administrador" : "Usuario"}
              </strong>
            </div>
            <a
              href="#personalizar-favoritos"
              className="group block min-w-0 bg-white px-4 py-3 text-[#15151d] no-underline transition-colors hover:bg-slate-50 dark:bg-[#1b1c25] dark:text-white dark:hover:bg-[#252632] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#e10600] sm:px-5"
              aria-label="Ir a cambiar mi piloto favorito"
              title="Ir a cambiar mi piloto favorito"
            >
              <span className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 group-hover:text-slate-700 dark:text-gray-400 dark:group-hover:text-gray-200">
                <UserRound
                  className="h-4 w-4 shrink-0 text-[#e10600]"
                  aria-hidden="true"
                />
                Piloto favorito
              </span>
              <span className="mt-1 flex items-center gap-2 text-sm font-bold text-[#15151d] group-hover:text-[#b91c1c] dark:text-white dark:group-hover:text-[#ff7772]">
                <span className="min-w-0 truncate">
                  {pilotoFavorito
                    ? `${pilotoFavorito.nombre} ${pilotoFavorito.apellido}`
                    : usuario.id_piloto_favorito || "Elegir piloto"}
                </span>
                <ArrowDownRight
                  className="h-4 w-4 shrink-0 text-[#c92420] dark:text-[#ff7772]"
                  aria-hidden="true"
                />
              </span>
            </a>
          </div>
        </section>

    </>
  );
}
