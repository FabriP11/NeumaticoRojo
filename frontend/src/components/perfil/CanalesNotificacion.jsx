import { BellRing, Send, RefreshCw, LoaderCircle, Mail, Save } from "lucide-react";
import { TARJETA } from "./estilos";

export default function CanalesNotificacion({
  canales,
  eleccionCanales,
  setEleccionCanales,
  cargandoCanales,
  guardandoCanales,
  enlaceTelegram,
  gestionandoTelegram,
  probandoTelegram,
  probandoCorreo,
  errorTelegram,
  guardarCanalesTelegram,
  probarCorreoElectronico,
  crearEnlaceTelegram,
  probarMensajeTelegram,
  quitarVinculacionTelegram,
  actualizarCanales,
  setErrorTelegram
}) {
  return (
    <>
        {/* TELEGRAM: canales de notificación sin almacenar datos personales. */}
        <section className={`${TARJETA} scroll-mt-28 p-5 sm:p-7`} aria-labelledby="perfil-notificaciones">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 id="perfil-notificaciones" className="flex items-center gap-2 font-racing text-xl font-black uppercase italic sm:text-2xl">
                <BellRing className="h-5 w-5 text-[#e10600]" aria-hidden="true" />
                Notificaciones
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-gray-300">
                Elegí si querés recibir los recordatorios por correo, Telegram o ambos.
              </p>
            </div>
            {canales?.vinculado && (
              <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                Telegram vinculado
              </span>
            )}
          </div>

          {cargandoCanales ? (
            <p className="mt-5 flex items-center gap-2 text-sm text-slate-600 dark:text-gray-300">
              <LoaderCircle className="h-4 w-4 animate-spin text-[#e10600]" /> Consultando notificaciones...
            </p>
          ) : canales ? (
            <div className="mt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#111219]">
                  <input
                    type="checkbox"
                    checked={eleccionCanales.correo}
                    onChange={(e) => setEleccionCanales((anterior) => ({ ...anterior, correo: e.target.checked }))}
                    className="h-4 w-4 accent-[#e10600]"
                  />
                  <Mail className="h-5 w-5 text-[#e10600]" aria-hidden="true" />
                  <span className="text-sm font-semibold">Correo electrónico</span>
                </label>
                <label className={`flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-white/10 dark:bg-[#111219] ${canales.vinculado ? "cursor-pointer" : "opacity-60"}`}>
                  <input
                    type="checkbox"
                    checked={eleccionCanales.telegram}
                    disabled={!canales.vinculado || !canales.bot_disponible}
                    onChange={(e) => setEleccionCanales((anterior) => ({ ...anterior, telegram: e.target.checked }))}
                    className="h-4 w-4 accent-[#e10600]"
                  />
                  <Send className="h-5 w-5 text-[#229ed9]" aria-hidden="true" />
                  <span className="text-sm font-semibold">Telegram</span>
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={guardarCanalesTelegram} disabled={guardandoCanales}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#e10600] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#b90500] disabled:opacity-50">
                  {guardandoCanales ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Guardar canales
                </button>
                <button
                  type="button"
                  onClick={probarCorreoElectronico}
                  disabled={probandoCorreo || !canales.correo}
                  title={!canales.correo ? "Primero activá el correo y guardá los canales" : "Enviar un correo al email de tu cuenta"}
                  className="inline-flex items-center gap-2 rounded-xl border border-red-300 px-4 py-2.5 text-sm font-bold text-[#b91c1c] transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-red-500/40 dark:text-[#ff8b86] dark:hover:bg-red-500/10"
                >
                  {probandoCorreo ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                  {probandoCorreo ? "Enviando correo..." : "Enviar correo de prueba"}
                </button>
                {!canales.vinculado && canales.bot_disponible && (
                  <button type="button" onClick={crearEnlaceTelegram} disabled={gestionandoTelegram}
                    className="rounded-xl border border-[#229ed9]/40 px-4 py-2.5 text-sm font-bold text-[#177cb3] hover:bg-[#229ed9]/10 disabled:opacity-50 dark:text-[#7ad1ff]">
                    Vincular Telegram
                  </button>
                )}
                {canales.vinculado && (
                  <button type="button" onClick={probarMensajeTelegram} disabled={probandoTelegram}
                    className="rounded-xl border border-[#229ed9]/40 px-4 py-2.5 text-sm font-bold text-[#177cb3] hover:bg-[#229ed9]/10 disabled:opacity-50 dark:text-[#7ad1ff]">
                    {probandoTelegram ? "Enviando..." : "Enviar prueba"}
                  </button>
                )}
                {canales.vinculado && (
                  <button type="button" onClick={quitarVinculacionTelegram} disabled={gestionandoTelegram}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-white/20 dark:text-gray-200 dark:hover:bg-white/10">
                    Desvincular Telegram
                  </button>
                )}
                <button type="button" onClick={() => { setErrorTelegram(""); void actualizarCanales().catch(e => setErrorTelegram(e.message)); }}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 dark:text-gray-300 dark:hover:bg-white/10">
                  <RefreshCw className="h-4 w-4" /> Comprobar vinculación
                </button>
              </div>
              {enlaceTelegram && !canales.vinculado && (
                <div className="rounded-xl border border-[#229ed9]/25 bg-[#229ed9]/5 p-3 text-sm dark:bg-[#229ed9]/10">
                  <p className="mb-2 text-slate-700 dark:text-gray-200">
                    Abrí el bot, pulsá <strong>Iniciar</strong> y regresá a esta página. El enlace vence en 10 minutos.
                  </p>
                  <a href={enlaceTelegram} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 font-bold text-[#177cb3] underline dark:text-[#7ad1ff]">
                    <Send className="h-4 w-4" /> Abrir bot de Telegram
                  </a>
                </div>
              )}
              <p className="text-xs text-slate-600 dark:text-gray-400">
                La prueba se envía a tu correo registrado. Máximo 3 intentos diarios, con 10 minutos entre intentos.
              </p>
              {!canales.bot_disponible && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  El bot todavía no está configurado en Railway.
                </p>
              )}
              {!canales.envio_habilitado && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  El envío automático está deshabilitado en Railway (RECORDATORIOS_HABILITADOS).
                </p>
              )}
              {!eleccionCanales.correo && !eleccionCanales.telegram && (
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  No seleccionaste ningún canal: no recibirás avisos.
                </p>
              )}
              <p className="text-xs text-slate-600 dark:text-gray-400">
                {canales.activo && canales.sesiones_configuradas
                  ? "Tus sesiones están configuradas. Los avisos se enviarán por los canales que guardes arriba."
                  : "Para recibir avisos, activá las sesiones y elegí 5 o 10 minutos desde la campanita de Race Week."}
              </p>
              {errorTelegram && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{errorTelegram}</p>}
            </div>
          ) : (
            <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-300">
              {errorTelegram || "No se pudieron consultar las notificaciones"}
            </p>
          )}
        </section>
    </>
  );
}
