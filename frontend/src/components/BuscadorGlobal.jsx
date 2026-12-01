import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { Search, X, Flag, UserRound, UsersRound } from "lucide-react";

export default function BuscadorGlobal() {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [buscando, setBuscando] = useState(false);
  const campo = useRef(null);
  const botonAbrir = useRef(null);

  useEffect(() => {
    if (!abierto) return;
    campo.current?.focus();
    const scrollAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function tecla(evento) {
      if (evento.key === "Escape") setAbierto(false);
      if (evento.key !== "Tab") return;
      const modal = document.getElementById("nr-buscador-dialogo");
      const disponibles = Array.from(modal?.querySelectorAll('button:not([disabled]), a[href], input') || []);
      if (!disponibles.length) return;
      if (evento.shiftKey && document.activeElement === disponibles[0]) {
        evento.preventDefault(); disponibles.at(-1).focus();
      } else if (!evento.shiftKey && document.activeElement === disponibles.at(-1)) {
        evento.preventDefault(); disponibles[0].focus();
      }
    }
    document.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = scrollAnterior;
      document.removeEventListener("keydown", tecla);
      botonAbrir.current?.focus();
    };
  }, [abierto]);

  useEffect(() => {
    if (!abierto || texto.trim().length < 2) return;
    const controller = new AbortController();
    const espera = window.setTimeout(async () => {
      setBuscando(true); setError("");
      try {
        const respuesta = await fetch(`/api/buscar?q=${encodeURIComponent(texto.trim())}`, { signal: controller.signal });
        const resultado = await respuesta.json();
        if (!respuesta.ok) throw new Error(resultado.mensaje || "No se pudo buscar");
        setDatos(resultado);
      } catch (e) {
        if (e.name !== "AbortError") { setError(e.message); setDatos(null); }
      } finally {
        if (!controller.signal.aborted) setBuscando(false);
      }
    }, 280);
    return () => { window.clearTimeout(espera); controller.abort(); };
  }, [texto, abierto]);

  function abrir() { setTexto(""); setDatos(null); setError(""); setAbierto(true); }
  const categorias = [
    { titulo: "Pilotos", Icono: UserRound, valores: datos?.pilotos || [], destino: x => `/pilotos/${encodeURIComponent(x.id)}` },
    { titulo: "Escuderías", Icono: UsersRound, valores: datos?.escuderias || [], destino: x => `/escuderias/${encodeURIComponent(x.id)}` },
    { titulo: "Grandes Premios", Icono: Flag, valores: datos?.grandesPremios || [], destino: x => `/resultados?temporada=${x.anio}&ronda=${x.ronda}` },
  ];
  return (
    <>
      <button ref={botonAbrir} type="button" onClick={abrir} aria-label="Buscar pilotos, escuderías y Grandes Premios"
        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#dedfe5] bg-[#f6f7fa] text-[#282a34] hover:border-[#e10600] hover:text-[#e10600] focus-visible:outline-2 focus-visible:outline-[#e10600] dark:border-white/15 dark:bg-[#292b35] dark:text-white">
        <Search size={20} aria-hidden="true" />
      </button>
      {abierto && createPortal(<div className="fixed inset-0 z-[150] flex items-start justify-center bg-black/75 px-3 pt-[10vh] backdrop-blur-sm"
        onMouseDown={e => { if (e.target === e.currentTarget) setAbierto(false); }}>
        <section id="nr-buscador-dialogo" role="dialog" aria-modal="true" aria-label="Buscar en Neumático Rojo"
          className="max-h-[80vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-[#15151d] shadow-2xl sm:p-7 dark:border-white/15 dark:bg-[#171821] dark:text-white">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="m-0 font-racing text-xl font-bold">Buscador</h2>
            <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar búsqueda"
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg hover:bg-slate-100 dark:hover:bg-white/10">
              <X size={22} aria-hidden="true" />
            </button>
          </div>
          <label htmlFor="nr-busqueda-global" className="block text-sm font-semibold">Nombre de piloto, equipo o Gran Premio</label>
          <input ref={campo} id="nr-busqueda-global" type="search" autoComplete="off" maxLength={60}
            placeholder="Ejemplo: Ferrari, Verstappen, Mónaco"
            value={texto} onChange={e => { setTexto(e.target.value); setDatos(null); }}
            className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-4 text-base outline-none focus:border-[#e10600] focus:ring-2 focus:ring-[#e10600]/25 dark:border-white/20 dark:bg-[#101116]" />
          <div aria-live="polite" role="status" className="mt-4 min-h-5 text-sm text-slate-500 dark:text-slate-300">
            {texto.trim().length < 2 ? "Escribí al menos 2 caracteres." : buscando ? "Buscando…" : error || ""}
          </div>
          {datos && !buscando && <div className="mt-3 space-y-4">
            {categorias.map(({ titulo, Icono, valores, destino }) => valores.length > 0 &&
              <div key={titulo}>
                <h3 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase"><Icono size={16} className="text-[#e10600]" />{titulo}</h3>
                <div className="flex flex-col gap-1">
                  {valores.map((x, i) => <Link key={`${titulo}-${i}`} to={destino(x)} onClick={() => setAbierto(false)}
                    className="min-h-10 rounded-lg px-3 py-2 text-sm font-semibold no-underline text-[#15151d] hover:bg-red-50 hover:text-[#e10600] focus-visible:outline-2 focus-visible:outline-[#e10600] dark:text-white dark:hover:bg-white/10">
                    {x.nombre} {x.anio ? `(${x.anio}, ronda ${x.ronda})` : ""}
                  </Link>)}
                </div>
              </div>)}
            {categorias.every(c => c.valores.length === 0) && <p className="text-sm">No se encontraron coincidencias.</p>}
          </div>}
        </section>
      </div>, document.body)}
    </>
  );
}
