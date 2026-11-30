import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../context/AuthContext";
import { fetchConSesion } from "../utils/fetchConSesion";

export default function EliminarCuenta() {
  const { usuario } = useAuth();
  const navegar = useNavigate();
  const [abierto, setAbierto] = useState(false);
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [procesando, setProcesando] = useState(false);
  const [error, setError] = useState("");

  if (!usuario) return null;

  async function eliminar(evento) {
    evento.preventDefault();
    if (procesando || !contrasena || confirmacion !== "ELIMINAR") return;
    setProcesando(true);
    setError("");
    try {
      const respuesta = await fetchConSesion("/api/mi-cuenta", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contrasena, confirmacion }),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo eliminar la cuenta");
      window.dispatchEvent(new Event("nr:sesion-expirada"));
      navegar("/", { replace: true });
    } catch (fallo) {
      setError(fallo.message);
    } finally {
      setProcesando(false);
    }
  }

  return (
    <section className="rounded-2xl border border-red-300/60 bg-white p-5 shadow-sm dark:border-red-500/30 dark:bg-[#1b1c25]" aria-labelledby="eliminar-cuenta-titulo">
      <h2 id="eliminar-cuenta-titulo" className="m-0 font-nav text-lg font-bold text-red-700 dark:text-red-300">Eliminar mi cuenta</h2>
      <p className="mt-2 text-sm text-slate-600 dark:text-gray-300">
        Esta operación elimina tu cuenta y tus preferencias de la base de datos activa.
        No se puede deshacer. Consultá la <a href="/privacidad" className="underline">política de privacidad</a> para conocer los límites relativos a respaldos y terceros.
      </p>
      {!abierto ? (
        <button type="button" onClick={() => setAbierto(true)} className="mt-3 rounded-xl border border-red-500 px-4 py-2.5 text-sm font-bold text-red-700 dark:text-red-300">
          Solicitar eliminación
        </button>
      ) : (
        <form onSubmit={eliminar} className="mt-4 flex max-w-md flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Contraseña actual
            <input type="password" autoComplete="current-password" required maxLength={72} value={contrasena} onChange={e => setContrasena(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 dark:border-white/25" />
          </label>
          <label className="flex flex-col gap-1 text-sm font-semibold">
            Escribí ELIMINAR para confirmar
            <input type="text" autoComplete="off" required value={confirmacion} onChange={e => setConfirmacion(e.target.value)} className="rounded-xl border border-slate-300 bg-transparent px-3 py-2.5 dark:border-white/25" />
          </label>
          {error && <p role="alert" className="m-0 text-sm text-red-700 dark:text-red-300">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={procesando || !contrasena || confirmacion !== "ELIMINAR"} className="rounded-xl bg-red-700 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {procesando ? "Eliminando..." : "Eliminar definitivamente"}
            </button>
            <button type="button" disabled={procesando} onClick={() => { setAbierto(false); setContrasena(""); setConfirmacion(""); setError(""); }} className="rounded-xl border border-slate-400 px-4 py-2.5 text-sm font-semibold dark:border-white/25">
              Cancelar
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
