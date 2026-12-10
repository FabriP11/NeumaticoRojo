import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { CalendarDays, ChevronDown } from "lucide-react";

// El recorte reserva la altura natural del texto. No se anima el layout.
// Las líneas explícitas (si existen) entran con un ligero stagger.
export function TextoRevelado({ children, lineas, animar = true, onMostrado }) {
  const reducirMovimiento = useReducedMotion();
  const contenido = lineas ?? [children];
  // La decisión se toma al montar: una actualización del padre no corta el reveal.
  const [animarAlMontar] = useState(() => animar);

  useEffect(() => {
    onMostrado?.();
  }, [onMostrado]);

  return contenido.map((linea, indice) => (
    <span key={indice} className="-ml-[0.1em] block overflow-hidden pb-[0.12em] pl-[0.1em] pr-[0.16em]">
      <motion.span
        className="block"
        initial={animarAlMontar && !reducirMovimiento ? { y: "115%" } : false}
        animate={{ y: "0%" }}
        transition={{
          duration: animarAlMontar && !reducirMovimiento ? 0.65 : 0,
          delay: animarAlMontar && !reducirMovimiento ? indice * 0.065 : 0,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {linea}
      </motion.span>
    </span>
  ));
}

export default function EncabezadoSeccion({ titulo, icono: Icono, children, lineas }) {
  return (
    <header className="mb-6 flex min-w-0 flex-col gap-3 sm:min-h-[68px] sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-h-12 min-w-0 items-center gap-2.5 border-l-4 border-[#e10600] pl-3 sm:min-h-14 sm:gap-3 sm:pl-4">
        {Icono && (
          <Icono className="h-6 w-6 shrink-0 text-[#e10600] sm:h-7 sm:w-7 lg:h-8 lg:w-8" strokeWidth={2.2} aria-hidden="true" />
        )}
        <h1 className="m-0 min-w-0 break-words font-racing text-2xl font-extrabold uppercase italic leading-[1.15] tracking-tight text-[#15151d] sm:text-3xl lg:text-4xl dark:text-white">
          <TextoRevelado lineas={lineas}>{titulo}</TextoRevelado>
        </h1>
      </div>
      {children && <div className="w-full shrink-0 sm:w-auto">{children}</div>}
    </header>
  );
}

export function SelectorTemporadaEncabezado({ id, temporada, temporadas, onChange }) {
  return (
    <div className="w-full sm:w-60">
      <label htmlFor={id} className="mb-1 block font-nav text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#aeb4c2]">
        Elegir temporada
      </label>
      <div className="relative">
        <CalendarDays className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#e10600]" aria-hidden="true" />
        <select
          id={id}
          value={temporada}
          onChange={(evento) => onChange(evento.target.value)}
          className="min-h-11 w-full cursor-pointer appearance-none rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-10 font-nav text-base font-bold text-[#15151d] shadow-sm outline-none transition-colors hover:border-[#e10600] focus-visible:border-[#e10600] focus-visible:ring-2 focus-visible:ring-[#e10600]/20 dark:border-[#424653] dark:bg-[#20212b] dark:text-white dark:focus-visible:ring-[#e10600]/30"
        >
          {temporadas.map((anio) => <option key={anio} value={anio}>Temporada {anio}</option>)}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#e10600]" aria-hidden="true" />
      </div>
    </div>
  );
}
