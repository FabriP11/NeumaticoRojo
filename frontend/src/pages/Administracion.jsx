import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useAuth } from "../context/AuthContext";
import { fetchConSesion } from "../utils/fetchConSesion";

function fechaArgentina(valor) {
  if (!valor) return "Sin datos";
  return new Date(valor).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
}

export default function Administracion() {
  const { usuario, comprobandoSesion: cargandoSesion } = useAuth();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [revision, setRevision] = useState(0);
  const administrador = ["admin", "administrador"].includes(usuario?.rol);

  useEffect(() => {
    if (!administrador) return;
    const controller = new AbortController();
    async function consultar() {
      try {
        const respuesta = await fetchConSesion("/api/admin/resumen", {
          signal: controller.signal,
          cache: "no-store",
        });
        const contenido = await respuesta.json();
        if (!respuesta.ok) throw new Error(contenido.mensaje || "No se pudo consultar el panel");
        if (!controller.signal.aborted) { setDatos(contenido); setError(""); }
      } catch (e) {
        if (!controller.signal.aborted) setError(e.message);
      } finally {
        if (!controller.signal.aborted) setCargando(false);
      }
    }
    // El estado inicial se maneja fuera del efecto para no modificar el render.
    consultar();
    return () => controller.abort();
  }, [administrador, revision]);

  if (cargandoSesion) return <main className="mx-auto max-w-5xl px-4 py-8">Comprobando sesión...</main>;
  if (!administrador) return <main className="mx-auto max-w-5xl px-4 py-8"><h1 className="text-2xl font-bold">Acceso restringido</h1><Link to="/">Volver a Inicio</Link></main>;

  return <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="font-racing text-3xl font-bold uppercase italic">Administración</h1>
      <button type="button" onClick={() => { setCargando(true); setRevision(n => n + 1); }} disabled={cargando}
        className="min-h-11 rounded-xl bg-[#e10600] px-5 py-2 font-nav text-sm font-bold text-white disabled:opacity-50">
        {cargando ? "Consultando..." : "Actualizar diagnóstico"}
      </button>
    </div>
    <p className="mt-2 font-nav text-sm text-slate-600 dark:text-slate-300">Panel de solo lectura. No ejecuta importaciones ni envía notificaciones.</p>
    {error && <p className="mt-5 rounded-xl border border-red-300 p-4 text-red-700 dark:text-red-300" role="alert">{error}</p>}
    {datos && <>
      <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">Consultado: {fechaArgentina(datos.consultadoEn)}</p>
      <section className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ["MySQL", datos.mysql],
          ["Entradas en caché Jolpica", datos.cacheJolpica?.entradas ?? "—"],
          ["Último guardado en caché", fechaArgentina(datos.cacheJolpica?.ultimoGuardado)],
          ["Recordatorios", datos.workers?.recordatoriosHabilitados ? "Activados" : "Desactivados"],
          ["Clasificaciones", datos.workers?.clasificacionesHabilitadas ? "Worker habilitado" : "Worker deshabilitado"],
          ["Alertas por correo", datos.workers?.alertasHabilitadas ? "Habilitadas" : "Desactivadas"],
        ].map(([titulo, valor]) => <div key={titulo} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#1b1c25]">
          <h2 className="font-nav text-xs font-bold uppercase text-slate-500 dark:text-slate-400">{titulo}</h2>
          <p className="mt-2 font-nav text-lg font-bold">{valor}</p>
        </div>)}
      </section>
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#1b1c25]">
        <h2 className="font-racing text-xl font-bold">Notificaciones · últimas 24 horas</h2>
        {datos.notificacionesUltimas24h?.length ? <ul className="mt-3 space-y-2 font-nav text-sm">
          {datos.notificacionesUltimas24h.map(n => <li key={n.estado}>{n.estado}: <strong>{n.cantidad}</strong></li>)}
        </ul> : <p className="mt-3 text-sm">No hay intentos registrados en las últimas 24 horas.</p>}
      </section>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#1b1c25]">
        <h2 className="font-racing text-xl font-bold">Incidencias de esta instancia (10 minutos)</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Estos contadores se reinician con cada despliegue y no agrupan otras réplicas.</p>
        <div className="mt-3 flex flex-wrap gap-3">
          {Object.entries(datos.incidencias?.contadores ?? {}).map(([nombre, cantidad]) => <span key={nombre} className="rounded-lg bg-slate-100 px-3 py-2 text-sm dark:bg-white/10">{nombre}: <strong>{cantidad}</strong></span>)}
        </div>
        <h3 className="mt-5 text-sm font-bold">Eventos recientes</h3>
        <ul className="mt-2 max-h-64 space-y-1 overflow-y-auto font-nav text-sm">
          {(datos.incidencias?.eventos ?? []).map((e, i) => <li key={`${e.fecha}-${i}`}>{fechaArgentina(e.fecha)} · {e.tipo}</li>)}
        </ul>
      </section>
    </>}
  </main>;
}
