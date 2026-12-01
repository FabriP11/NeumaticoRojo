import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { LockKeyhole } from "lucide-react";
export default function RestablecerContrasena() {
  const [params] = useSearchParams();
  const [token] = useState(() => params.get("token") || "");
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const recibido = params.get("token");
    if (!recibido) return;
    const sinToken = new URLSearchParams(params);
    sinToken.delete("token");
    navigate({
      pathname: location.pathname,
      search: sinToken.toString() ? `?${sinToken}` : "",
      hash: location.hash,
    }, { replace: true });
  }, [params, navigate, location.pathname, location.hash]);
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [correcto, setCorrecto] = useState(false);
  const [cargando, setCargando] = useState(false);
  async function guardar(e) {
    e.preventDefault();
    if (contrasena !== confirmacion) { setMensaje("Las contraseñas no coinciden"); return; }
    setCargando(true); setMensaje("");
    try {
      const res = await fetch("/api/restablecer-contrasena", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, contrasena }),
      });
      const datos = await res.json();
      if (!res.ok) throw new Error(datos.mensaje || "No se pudo actualizar");
      setCorrecto(true); setMensaje(datos.mensaje); setContrasena(""); setConfirmacion("");
    } catch (error) { setMensaje(error.message); }
    finally { setCargando(false); }
  }
  return (
    <main className="mx-auto min-h-[65vh] max-w-lg px-4 py-12 text-[#15151d] dark:text-white">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-lg sm:p-9 dark:border-white/10 dark:bg-[#1b1c25]">
        <LockKeyhole className="mb-4 text-[#e10600]" size={29} aria-hidden="true" />
        <h1 className="font-racing text-2xl font-bold">Nueva contraseña</h1>
        {!correcto && <form onSubmit={guardar} className="mt-6 flex flex-col gap-3">
          <label htmlFor="nueva-clave" className="text-sm font-bold">Nueva contraseña</label>
          <input id="nueva-clave" type="password" autoComplete="new-password" required minLength={8} maxLength={72}
            value={contrasena} onChange={e => setContrasena(e.target.value)}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-4 text-base dark:border-white/20 dark:bg-[#101116]" />
          <label htmlFor="confirmar-clave" className="text-sm font-bold">Confirmar contraseña</label>
          <input id="confirmar-clave" type="password" autoComplete="new-password" required minLength={8}
            value={confirmacion} onChange={e => setConfirmacion(e.target.value)}
            className="min-h-12 rounded-xl border border-slate-300 bg-white px-4 text-base dark:border-white/20 dark:bg-[#101116]" />
          <button disabled={!token || cargando} className="mt-2 min-h-12 rounded-xl bg-[#e10600] font-bold text-white disabled:opacity-60">
            {cargando ? "Guardando…" : "Actualizar contraseña"}
          </button>
        </form>}
        {mensaje && <p role="status" aria-live="polite" className="mt-5 text-sm">{mensaje}</p>}
        {correcto && <Link to="/login" className="mt-5 inline-block font-bold text-[#d31712] dark:text-[#ff6762]">Iniciar sesión</Link>}
        {!token && <p role="alert" className="mt-4 text-sm">Falta el token. Solicitá un enlace nuevo.</p>}
      </section>
    </main>
  );
}
