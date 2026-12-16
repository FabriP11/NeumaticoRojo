import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { HORARIOS_PROVISIONALES_2027, horarioProvisional } from '../utils/pretemporada2027';
import { CalendarDays, ChevronLeft, ChevronRight, Clock3, Flag, MapPin } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import FondoVideoGP from './FondoVideoGP';
import { obtenerImagenCircuito } from '../utils/imagenesCircuitos';

const tarjeta = 'min-w-0 rounded-xl border border-[#dfe3ec] bg-white/85 p-3 shadow-sm backdrop-blur-[3px] dark:border-white/15 dark:bg-black/45 dark:shadow-none sm:p-4';
const tarjetaJornada = 'flex min-w-0 flex-col justify-center rounded-xl border border-[#dce1e9] bg-white/90 p-2.5 shadow-sm backdrop-blur-[8px] sm:p-3 dark:border-white/20 dark:bg-[#181b26]/75 dark:shadow-none';

function MapaBarein() {
  const [fallo, setFallo] = useState(false);
  const imagen = obtenerImagenCircuito('bahrain');
  return (
    <div className="relative flex aspect-[16/9] min-h-0 w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-[#d6dae3] bg-[#16141d] shadow-md xl:aspect-auto dark:border-white/20 dark:bg-[#121218]/85 dark:shadow-lg">
      {imagen && !fallo ? (
        <img src={imagen} alt="Trazado del Circuito Internacional de Baréin" className="absolute inset-0 h-full w-full object-contain" decoding="async" onError={() => setFallo(true)} />
      ) : (
        <div className="flex min-h-0 flex-col items-center justify-center gap-2 p-2 text-center text-white">
          <img src="/banderas/barein.avif" alt="" className="h-10 w-16 rounded-md object-cover" />
          <span className="font-racing text-lg font-bold uppercase">Sakhir · Baréin</span>
          <a href="https://www.formula1.com/en/racing/2027/pre-season-testing" target="_blank" rel="noreferrer" className="font-nav text-sm font-bold text-[#ff7772] underline">Ver trazado oficial</a>
        </div>
      )}
    </div>
  );
}

export default function PretemporadaBanner({ estado, primerGP = false, onAnterior, onSiguiente, etiquetaAnterior = "Ver último Gran Premio de 2026" }) {
  const reducirMovimiento = useReducedMotion();
  const consultaHorarios = useQuery({
    queryKey: ['publico', 'pretemporada', '2027'],
    queryFn: async ({ signal }) => {
      const respuesta = await fetch('/api/pretemporada?temporada=2027', { signal });
      if (!respuesta.ok) throw new Error('Horarios de tests no disponibles');
      const datos = await respuesta.json();
      if (!Array.isArray(datos.jornadas)) throw new Error('Programa inválido');
      return datos;
    },
    enabled: !primerGP,
    staleTime: 30 * 60 * 1000,
    refetchInterval: 30 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: true,
  });
  const horarios = primerGP ? [] : consultaHorarios.data?.jornadas ?? HORARIOS_PROVISIONALES_2027;
  const etiquetaHorarios = primerGP || horarios.length === 0 ? 'Horarios a confirmar' : 'Horarios provisionales (ARG)';
  const dias = primerGP ? estado.diasHastaGP : estado.diasHastaTests;
  const jornadas = primerGP ? ['2027-03-12', '2027-03-13', '2027-03-14'].map((fecha, i) => ({ fecha, numero: i + 1, estado: fecha < estado.hoy ? 'Jornada pasada' : fecha === estado.hoy ? 'Hoy' : 'Próximamente' })) : estado.jornadas;
  const enFecha = dias === 0;
  return (
    <motion.section initial={reducirMovimiento ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reducirMovimiento ? 0 : 0.35 }} className="relative isolate w-full min-w-0 overflow-hidden rounded-2xl border border-[#dde1e9] bg-[#f4f5f9] p-3 text-[#171923] shadow-[0_12px_30px_rgba(25,28,40,0.08)] sm:p-3.5 xl:p-4 dark:border-0 dark:bg-[#0c0e16] dark:text-white dark:shadow-none" aria-label={primerGP ? 'Gran Premio de Baréin 2027' : 'Tests de pretemporada 2027'}>
      <FondoVideoGP esSemanaCarrera={false} />
      {onAnterior && (
        <nav className="relative z-20 mb-2 flex items-center justify-between gap-2" aria-label="Navegación entre Grandes Premios y pretemporada">
          <button type="button" onClick={onAnterior} aria-label={etiquetaAnterior} title={etiquetaAnterior} className="inline-flex items-center gap-1 rounded-lg border border-[#d7dce6] bg-white/90 px-3 py-2 font-nav text-xs font-bold text-[#292d37] shadow-sm transition-colors hover:border-[#e10600] hover:bg-[#e10600] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] sm:text-sm dark:border-white/20 dark:bg-black/55 dark:text-white dark:shadow-none dark:hover:bg-[#e10600] dark:focus-visible:outline-white">
            <ChevronLeft className="h-4 w-4" aria-hidden="true" /><span className="hidden sm:inline">Anterior</span>
          </button>
          <span className="rounded-full border border-[#d7dce6] bg-white/85 px-3 py-1.5 text-center font-nav text-xs font-semibold dark:border-white/15 dark:bg-black/45">{primerGP ? 'GP 1 · 2027' : 'Tests · 2027'}</span>
          <button type="button" onClick={onSiguiente} disabled={!onSiguiente} aria-label={onSiguiente ? "Ver primer Gran Premio de 2027" : "No hay evento siguiente"} title={onSiguiente ? "Primer Gran Premio de 2027" : undefined} className="inline-flex items-center gap-1 rounded-lg border border-[#d7dce6] bg-white/90 px-3 py-2 font-nav text-xs font-bold text-[#292d37] shadow-sm transition-colors hover:border-[#e10600] hover:bg-[#e10600] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-white/90 sm:text-sm dark:border-white/20 dark:bg-black/55 dark:text-white dark:hover:bg-[#e10600] dark:disabled:hover:bg-black/55">
            <span className="hidden sm:inline">Siguiente</span><ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </nav>
      )}
      <div className="relative z-10 grid min-w-0 grid-cols-1 gap-3 xl:min-h-[530px] xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.7fr)] xl:gap-4">
        {/* Misma distribución compacta que RaceWeekCarreras. */}
        <div className="grid min-w-0 gap-2 xl:grid-rows-2">
          <div className={tarjeta}>
            <span className="inline-flex w-fit max-w-full items-center gap-2 rounded-full bg-[#e10600] px-4 py-2 font-nav text-sm font-bold uppercase tracking-wider text-white">
              <Flag className="h-4 w-4 shrink-0" aria-hidden="true" />
              {enFecha ? (primerGP ? 'Fin de semana programado' : 'Semana de tests') : 'Próximamente'}
            </span>
            <h2 className="my-2 font-racing text-3xl font-extrabold uppercase italic leading-tight tracking-tight sm:text-3xl xl:text-[2rem]">{primerGP ? 'Gran Premio de Baréin' : 'Tests de Baréin'}</h2>
            <div className="flex flex-col gap-2 font-nav text-base font-semibold text-[#4c5361] dark:text-white/85">
              <p className="m-0 flex items-start gap-2"><MapPin className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#e10600]" aria-hidden="true" />Bahrain International Circuit</p>
              <p className="m-0 flex items-center gap-2.5"><span className="inline-flex h-6 w-6 shrink-0 overflow-hidden rounded-full border border-black/10 dark:border-white/20"><img src="/banderas/barein.avif" alt="" className="h-full w-full object-cover" /></span>Sakhir · Baréin</p>
              <p className="m-0 flex items-center gap-2"><CalendarDays className="h-[18px] w-[18px] shrink-0 text-[#e10600]" aria-hidden="true" />{primerGP ? '12 al 14 de marzo de 2027' : '24 al 27 de febrero de 2027'}</p>
              <p className="m-0 flex items-center gap-2"><Clock3 className="h-[18px] w-[18px] shrink-0 text-[#e10600]" aria-hidden="true" />{etiquetaHorarios}</p>
            </div>
          </div>
          <MapaBarein />
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="m-0 font-racing text-xl font-bold uppercase leading-tight sm:text-2xl">{primerGP ? 'Fechas del fin de semana' : 'Programa de pretemporada'}</h3>
              <p className="mb-0 mt-2 font-nav text-sm font-semibold text-[#667085] dark:text-white/75">{etiquetaHorarios}</p>
            </div>
            <span className="inline-flex shrink-0 rounded-full border border-[#d6dce6] bg-white/80 px-3 py-1 font-nav text-sm font-semibold text-[#505869] backdrop-blur-sm dark:border-white/20 dark:bg-black/40 dark:text-white/90">{jornadas.length} jornadas</span>
          </div>
          <div className={`${tarjeta} text-center`}>
            <p className="m-0 font-nav text-xs font-bold uppercase tracking-widest text-[#b90000] dark:text-[#ff7772]">{enFecha ? 'Fecha programada' : (primerGP ? 'Faltan para el primer Gran Premio' : 'Faltan para los tests')}</p>
            {enFecha ? <p className="my-1 font-racing text-2xl font-bold uppercase">{primerGP ? 'Fin de semana de carrera' : 'Jornadas de pretemporada'}</p> : <div className="my-1 flex items-baseline justify-center gap-2"><strong className="font-racing text-4xl font-extrabold leading-none tabular-nums sm:text-5xl">{dias}</strong><span className="font-nav text-base font-bold uppercase">{dias === 1 ? 'día' : 'días'}</span></div>}
            <p className="m-0 font-nav text-sm text-[#4c5361] dark:text-white/75">Cuenta por fecha local de Baréin. Los horarios aún no son oficiales.</p>
          </div>
          <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2 xl:flex-1 xl:auto-rows-fr">
            {jornadas.map(jornada => (
              <article key={jornada.fecha} className={`${tarjetaJornada} ${jornada.estado === 'Hoy' ? 'border-[#e10600] dark:border-[#e10600]' : ''}`}>
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2"><span className="rounded-md bg-[#edf0f5] px-2.5 py-1 font-racing text-xs font-extrabold text-[#374151] dark:bg-white/15 dark:text-white">DÍA {jornada.numero}</span><span className="font-nav text-xs font-bold text-[#b90000] dark:text-[#ff7772]">{jornada.estado}</span></div>
                <p className="m-0 font-racing text-sm font-extrabold uppercase leading-snug sm:text-base">{new Date(`${jornada.fecha}T12:00:00Z`).toLocaleDateString('es-AR', { timeZone: 'Asia/Bahrain', weekday: 'long', day: 'numeric', month: 'long' })}</p>
                <p className="mb-0 mt-2 flex items-center gap-2 font-nav text-sm font-semibold text-[#4c5361] dark:text-white/75"><Clock3 className="h-4 w-4 shrink-0 text-[#e10600]" aria-hidden="true" />{horarioProvisional(jornada, horarios) || 'Horario a confirmar'}</p>
              </article>
            ))}
          </div>
          <p className="m-0 font-nav text-xs text-[#4c5361] dark:text-white/75">{primerGP ? 'Fechas oficiales; el programa de sesiones se cargará cuando esté disponible en el calendario.' : (consultaHorarios.data ? 'Horarios provisionales de OpenF1, expresados en hora argentina y sujetos a cambios. Los tests no cuentan para el campeonato.' : 'Últimos horarios provisionales de OpenF1 (16/12/2026), sujetos a cambios. Los tests no cuentan para el campeonato.')}</p>
        </div>
      </div>
    </motion.section>
  );
}
