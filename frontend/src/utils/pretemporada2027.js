// Fechas oficiales (sin horas publicadas): https://www.formula1.com/en/racing/2027/pre-season-testing
// La fecha se interpreta en Baréin, no como un horario de salida confirmado.
const DIA = 86400000;
const fechaLocal = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Bahrain', year: 'numeric', month: '2-digit', day: '2-digit',
});
export const DIAS_TEST = ['2027-02-24', '2027-02-25', '2027-02-26', '2027-02-27'];
export const FECHA_PRIMER_GP = '2027-03-12';
function diaLocal(ahora) {
  const partes = Object.fromEntries(fechaLocal.formatToParts(new Date(ahora)).map(p => [p.type, p.value]));
  return `${partes.year}-${partes.month}-${partes.day}`;
}
export function estadoPretemporada(ahora) {
  const hoy = diaLocal(ahora);
  const fase = hoy >= '2026-12-08' && hoy <= DIAS_TEST.at(-1)
    ? 'tests'
    : hoy > DIAS_TEST.at(-1) && hoy <= '2027-03-14' ? 'primer-gp' : null;
  const diasHasta = fecha => Math.max(0, (Date.parse(fecha) - Date.parse(hoy)) / DIA);
  return {
    fase, hoy, diasHastaTests: diasHasta(DIAS_TEST[0]),
    diasHastaGP: diasHasta(FECHA_PRIMER_GP),
    jornadas: DIAS_TEST.map((fecha, i) => ({
      fecha, numero: i + 1,
      estado: fecha < hoy ? 'Jornada pasada' : fecha === hoy ? 'Hoy' : 'Próximamente',
    })),
  };
}
