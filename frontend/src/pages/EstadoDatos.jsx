import { useQuery } from "@tanstack/react-query";
import { META_PUBLICA } from "../utils/cachePublica";

export default function EstadoDatos() {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: ["publico", "estado-datos"],
    queryFn: async ({ signal }) => {
      const respuesta = await fetch("/api/estado-datos", { signal });
      const contenido = await respuesta.json();
      if (!respuesta.ok) throw new Error(contenido.mensaje || "Datos no disponibles");
      return contenido;
    },
    staleTime: 60_000,
    meta: META_PUBLICA,
  });
  const fecha = data?.ultimoGuardadoCacheJolpica
    ? new Date(data.ultimoGuardadoCacheJolpica).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }) : null;
  return (
    <main className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="font-racing text-3xl font-bold uppercase italic">Estado de los datos</h1>
      <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">Información de la caché y de las temporadas importadas. No equivale al estado en directo de las APIs externas.</p>
      {isPending ? <p role="status" className="mt-6">Consultando...</p> : isError ? (
        <p role="alert" className="mt-6">No se pudo consultar el estado. <button type="button" onClick={() => refetch()} className="font-bold text-[#e10600] underline">Reintentar</button></p>
      ) : <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#1b1c25]">
          <h2 className="font-nav text-sm font-bold uppercase">Última entrada guardada de Jolpica</h2>
          <p className="mt-2 text-xl font-bold">{fecha || "Todavía sin datos"}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#1b1c25]">
          <h2 className="font-nav text-sm font-bold uppercase">Última temporada en MySQL</h2>
          <p className="mt-2 text-xl font-bold">{data.ultimaTemporadaImportada ?? "Sin registros"}</p>
        </div>
      </div>}
      {Boolean(data?.sincronizacionesClasificaciones?.length) && <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 dark:border-white/10 dark:bg-[#1b1c25]">
        <h2 className="font-nav text-lg font-bold">Última escritura de clasificaciones por temporada</h2>
        <dl className="mt-3 space-y-2 text-sm">{data.sincronizacionesClasificaciones.map(f => <div key={f.temporada} className="flex flex-wrap justify-between gap-2"><dt>{f.temporada}</dt><dd>{f.actualizadoEn ? new Date(f.actualizadoEn).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }) : "Sin fecha"}</dd></div>)}</dl>
      </section>}
      <p className="mt-5 font-nav text-sm text-slate-500 dark:text-slate-300">Los resultados pueden modificarse después de una carrera por penalizaciones o correcciones oficiales. La fecha de caché no certifica la frescura de cada resultado.</p>
    </main>
  );
}
