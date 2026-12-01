import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { MailCheck } from "lucide-react";
export default function VerificarCorreo() {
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
  const [cargando, setCargando] = useState(false);
  const [mensaje, setMensaje] = useState("");
  async function confirmar() {
    if (!token || cargando) return;
    setCargando(true);
    try {
      const respuesta = await fetch("/api/verificar-correo", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo verificar");
      setMensaje(datos.mensaje);
    } catch (error) { setMensaje(error.message); }
    finally { setCargando(false); }
  }
  return (
    <main className="mx-auto min-h-[65vh] max-w-lg px-4 py-12 text-[#15151d] dark:text-white">
      <section className="rounded-2xl border border-slate-200 bg-white p-7 shadow-lg dark:border-white/10 dark:bg-[#1b1c25]">
        <MailCheck className="mb-4 text-[#e10600]" size={30} aria-hidden="true" />
        <h1 className="font-racing text-2xl font-bold">Verificar correo</h1>
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">Confirmá que sos titular de la dirección de correo asociada a tu cuenta.</p>
        <button disabled={!token || cargando || Boolean(mensaje)} onClick={confirmar}
          className="mt-6 min-h-12 w-full rounded-xl bg-[#e10600] px-4 font-bold text-white disabled:opacity-60">
          {cargando ? "Verificando…" : "Confirmar correo"}
        </button>
        {mensaje && <p role="status" aria-live="polite" className="mt-5 text-sm">{mensaje}</p>}
        {!token && <p role="alert" className="mt-4 text-sm">El enlace no contiene un token.</p>}
        <Link to="/mi-perfil" className="mt-5 inline-block text-sm font-semibold text-[#e10600]">Volver al perfil</Link>
      </section>
    </main>
  );
}
