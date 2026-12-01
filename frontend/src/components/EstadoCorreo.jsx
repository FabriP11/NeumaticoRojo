import { useEffect, useState } from "react";
import { MailCheck } from "lucide-react";
export default function EstadoCorreo({ idUsuario }) {
  const [verificado, setVerificado] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  useEffect(() => {
    if (!idUsuario) return;
    const controller = new AbortController();
    fetch("/api/correo-verificado", { credentials: "include", cache: "no-store", signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error("No disponible"); return r.json(); })
      .then(d => setVerificado(Boolean(d.verificado)))
      .catch(e => { if (e.name !== "AbortError") setMensaje("Estado del correo no disponible"); });
    return () => controller.abort();
  }, [idUsuario]);
  async function solicitar() {
    setCargando(true); setMensaje("");
    try {
      const respuesta = await fetch("/api/solicitar-verificacion-correo", {
        method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo enviar");
      setMensaje(datos.mensaje);
    } catch (e) { setMensaje(e.message); }
    finally { setCargando(false); }
  }
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#1b1c25]" aria-label="Verificación del correo">
      <h2 className="flex items-center gap-2 font-nav text-lg font-bold"><MailCheck size={20} className="text-[#e10600]" aria-hidden="true"/> Verificación de correo</h2>
      {verificado === true ? <p className="mt-2 text-sm text-emerald-700 dark:text-emerald-300">Correo verificado.</p>
        : <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{verificado === null ? "Consultando estado…" : "Todavía no verificaste tu correo."}</p>}
      {verificado === false && <button type="button" disabled={cargando} onClick={solicitar}
        className="mt-3 min-h-11 rounded-xl bg-[#e10600] px-4 text-sm font-bold text-white disabled:opacity-60">
        {cargando ? "Enviando…" : "Enviar enlace de verificación"}
      </button>}
      {mensaje && <p role="status" aria-live="polite" className="mt-3 text-sm">{mensaje}</p>}
    </section>
  );
}
