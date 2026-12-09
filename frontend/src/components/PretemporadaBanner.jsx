import { useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Flag, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import FondoVideoGP from './FondoVideoGP';
import { obtenerImagenCircuito } from '../utils/imagenesCircuitos';

const tarjeta = 'rounded-xl border border-[#dfe3ec] bg-white/90 p-4 shadow-sm dark:border-white/15 dark:bg-black/45 dark:shadow-none sm:p-5';

function MapaBarein() {
  const [fallo, setFallo] = useState(false);
  const imagen = obtenerImagenCircuito('bahrain');
  return (
    <div className="flex min-h-36 flex-col items-center justify-center overflow-hidden rounded-xl border border-[#d6dae3] bg-[#f4f5f9] p-1.5 dark:border-white/15 dark:bg-[#181b26]">
      {imagen && !fallo ? (
        <img src={imagen} alt="Trazado del Circuito Internacional de Baréin" className="w-full rounded-lg object-contain" decoding="async" onError={() => setFallo(true)} />
      ) : (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <img src="/banderas/barein.avif" alt="" className="h-14 w-24 rounded-md object-cover" />
          <span className="font-racing text-lg font-bold uppercase">Sakhir · Baréin</span>
          <a href="https://www.formula1.com/en/racing/2027/pre-season-testing" target="_blank" rel="noreferrer" className="font-nav text-sm font-bold text-[#b90000] underline dark:text-[#ff7772]">Ver trazado oficial</a>
        </div>
      )}
    </div>
  );
}

export default function PretemporadaBanner({ estado, primerGP = false, onAnterior }) {
  const reducirMovimiento = useReducedMotion();
  const dias = primerGP ? estado.diasHastaGP : estado.diasHastaTests;
  const jornadas = primerGP ? ['2027-03-12', '2027-03-13', '2027-03-14'].map((fecha, i) => ({ fecha, numero: i + 1, estado: fecha < estado.hoy ? 'Jornada pasada' : fecha === estado.hoy ? 'Hoy' : 'Próximamente' })) : estado.jornadas;
  const enFecha = dias === 0;
  return (
    <motion.section initial={reducirMovimiento ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducirMovimiento ? 0 : 0.35 }} className="relative isolate w-full min-w-0 overflow-hidden rounded-2xl border border-[#dde1e9] bg-[#f4f5f9] p-3 text-[#171923] dark:border-0 dark:bg-[#0c0e16] dark:text-white sm:p-5" aria-label={primerGP ? 'Gran Premio de Baréin 2027' : 'Tests de pretemporada 2027'}>
      <FondoVideoGP esSemanaCarrera={false} />
      {onAnterior && (
        <nav className="relative z-20 mb-4 flex items-center justify-between gap-2" aria-label="Navegación entre Grandes Premios y pretemporada">
          <button type="button" onClick={onAnterior} aria-label="Ver último Gran Premio de 2026" title="Último Gran Premio de 2026" className="inline-flex items-center gap-1 rounded-lg border border-[#d7dce6] bg-white/90 px-3 py-2 font-nav text-xs font-bold text-[#292d37] shadow-sm transition-colors hover:border-[#e10600] hover:bg-[#e10600] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] sm:text-sm dark:border-white/20 dark:bg-black/55 dark:text-white dark:shadow-none dark:hover:bg-[#e10600] dark:focus-visible:outline-white">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline">Anterior</span>
          </button>
          <span className="rounded-full border border-[#d7dce6] bg-white/85 px-3 py-1.5 text-center font-nav text-xs font-semibold dark:border-white/15 dark:bg-black/45">{primerGP ? 'GP 1 · 2027' : 'Tests · 2027'}</span>
          <button type="button" disabled aria-label="No hay evento siguiente" className="inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-[#d7dce6] bg-white/90 px-3 py-2 font-nav text-xs font-bold opacity-35 sm:text-sm dark:border-white/20 dark:bg-black/55">
            <span className="hidden sm:inline">Siguiente</span><ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
      <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 rounded-full bg-[#e10600] px-4 py-2 font-nav text-xs font-bold uppercase tracking-wider text-white sm:text-sm"><Flag className="h-4 w-4" aria-hidden="true" />{enFecha ? (primerGP ? 'Fin de semana programado' : 'Semana de tests') : 'Próximamente'}</span>
        <span className="rounded-full border border-[#d7dce6] bg-white/85 px-3 py-1.5 font-nav text-xs font-semibold dark:border-white/15 dark:bg-black/45">{primerGP ? 'Ronda 1 · 2027' : 'Pretemporada 2027'}</span>
      </div>
      <div className="relative z-10 grid min-w-0 gap-4 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.7fr)] xl:gap-6">
        <div className="grid min-w-0 gap-3">
          <div className={tarjeta}>
            <h2 className="mb-4 font-racing text-3xl font-extrabold uppercase italic leading-tight sm:text-4xl">{primerGP ? 'Gran Premio de Baréin' : 'Tests de Baréin'}</h2>
            <div className="flex flex-col gap-3 font-nav text-base font-semibold text-[#4c5361] dark:text-white/85">
              <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#e10600]" aria-hidden="true" />Bahrain International Circuit</p>
              <p className="flex items-center gap-2"><img src="/banderas/barein.avif" alt="" className="h-5 w-7 rounded-sm object-cover" />Sakhir · Baréin</p>
              <p className="flex items-center gap-2"><CalendarDays className="h-5 w-5 shrink-0 text-[#e10600]" aria-hidden="true" />{primerGP ? '12 al 14 de marzo de 2027' : '24 al 27 de febrero de 2027'}</p>
              <p className="flex items-center gap-2"><Clock3 className="h-5 w-5 shrink-0 text-[#e10600]" aria-hidden="true" />Horarios a confirmar</p>
            </div>
          </div>
          <MapaBarein />
        </div>
        <div className="min-w-0">
          <div className={`${tarjeta} mb-4 text-center`}>
            <p className="font-nav text-xs font-bold uppercase tracking-widest text-[#b90000] dark:text-[#ff7772]">{enFecha ? 'Fecha programada' : (primerGP ? 'Faltan para el primer Gran Premio' : 'Faltan para los tests')}</p>
            {enFecha ? <p className="my-3 font-racing text-3xl font-bold uppercase">{primerGP ? 'Fin de semana de carrera' : 'Jornadas de pretemporada'}</p> : <div className="my-3 flex items-baseline justify-center gap-2"><strong className="font-racing text-5xl font-extrabold tabular-nums sm:text-6xl">{dias}</strong><span className="font-nav text-lg font-bold uppercase">{dias === 1 ? 'día' : 'días'}</span></div>}
            <p className="font-nav text-sm text-[#4c5361] dark:text-white/75">Cuenta por fecha local de Baréin. La hora de inicio aún no está confirmada.</p>
          </div>
          <h3 className="mb-3 font-racing text-xl font-bold uppercase sm:text-2xl">{primerGP ? 'Fechas del fin de semana' : 'Programa de pretemporada'}</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {jornadas.map(jornada => (
              <article key={jornada.fecha} className={`${tarjeta} ${jornada.estado === 'Hoy' ? 'border-[#e10600] dark:border-[#e10600]' : ''}`}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><span className="rounded-md bg-[#edf0f5] px-2.5 py-1 font-racing text-xs font-extrabold dark:bg-white/15">DÍA {jornada.numero}</span><span className="font-nav text-xs font-bold text-[#b90000] dark:text-[#ff7772]">{jornada.estado}</span></div>
                <p className="font-racing text-xl font-bold uppercase">{new Date(`${jornada.fecha}T12:00:00Z`).toLocaleDateString('es-AR', { timeZone: 'Asia/Bahrain', weekday: 'long', day: 'numeric', month: 'long' })}</p>
                <p className="mt-2 flex items-center gap-2 font-nav text-sm font-semibold text-[#4c5361] dark:text-white/75"><Clock3 className="h-4 w-4 shrink-0 text-[#e10600]" aria-hidden="true" />Horarios a confirmar</p>
              </article>
            ))}
          </div>
          <p className="mt-4 font-nav text-xs text-[#4c5361] dark:text-white/75">{primerGP ? "Fechas oficiales; el programa de sesiones se cargará cuando esté disponible en el calendario." : "Fechas oficiales. Los tests no cuentan para el campeonato. Los horarios se mostrarán como pendientes hasta actualizar esta configuración."}</p>
        </div>
      </div>
    </motion.section>
  );
}
