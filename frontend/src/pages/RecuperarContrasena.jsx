import { useState } from "react";
import { Link } from "react-router";
import { ArrowLeft, Mail } from "lucide-react";
export default function RecuperarContrasena() {
  const [correo, setCorreo] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(false);
  async function enviar(e) {
    e.preventDefault(); setCargando(true); setMensaje("");
    try {
      const res = await fetch("/api/recuperar-contrasena", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo }),
      });
      const datos = await res.json();
      if (!res.ok) throw new Error(datos.mensaje || "No se pudo procesar la solicitud");
      setMensaje(datos.mensaje);
    } catch (error) { setMensaje(error.message); }
    finally { setCargando(false); }
  }
  return (
    <main className="mx-auto min-h-[65vh] w-full max-w-lg px-4 py-12 text-[#15151d] dark:text-white">
      <Link to="/login" className="mb-8 inline-flex items-center gap-2 text-sm text-[#d31712] dark:text-[#ff6762]"><ArrowLeft size={16} /> Volver a iniciar sesión</Link>
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-9 dark:border-white/10 dark:bg-[#1b1c25]">
        <Mail className="mb-4 text-[#e10600]" size={29} aria-hidden="true" />
        <h1 className="font-racing text-2xl font-bold">Recuperar contraseña</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Te enviaremos un enlace al correo asociado a tu cuenta.</p>
        <form onSubmit={enviar} className="mt-6 flex flex-col gap-4">
          <label className="text-sm font-bold" htmlFor="recuperar-email">Correo electrónico</label>
          <input id="recuperar-email" type="email" autoComplete="email" maxLength={150} required
            value={correo} onChange={e => setCorreo(e.target.value)}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-4 text-base dark:border-white/20 dark:bg-[#101116]" />
          <button disabled={cargando} className="min-h-12 rounded-xl bg-[#e10600] px-4 font-bold text-white disabled:opacity-60">
            {cargando ? "Enviando…" : "Enviar enlace"}
          </button>
        </form>
        {mensaje && <p role="status" aria-live="polite" className="mt-5 text-sm">{mensaje}</p>}
      </section>
    </main>
  );
}
