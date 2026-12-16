// Constante de presentación independiente del proveedor de datos.
const MINUTO = 60 * 1000;

const ZONA_ARGENTINA = "America/Argentina/Buenos_Aires";
const AHORA_AL_CARGAR_MODULO = Date.now();

const TIPOS_RESULTADO = {
  FirstPractice: "fp1",
  SecondPractice: "fp2",
  ThirdPractice: "fp3",
  SprintQualifying: "clasificacion_sprint",
  SprintShootout: "clasificacion_sprint",
  Qualifying: "clasificacion",
  Sprint: "sprint",
  Carrera: "carrera",
};

// Duración orientativa (en minutos) de cada sesión. La publicación real depende de la API.
const MINUTOS_ESTIMADOS_SESION = {
  FirstPractice: 60,
  SecondPractice: 60,
  ThirdPractice: 60,
  SprintQualifying: 45,
  SprintShootout: 45,
  Qualifying: 60,
  Sprint: 45,
  Carrera: 120,
};
const MARGEN_PUBLICACION_PRACTICAS = 5 * MINUTO;

// Obtener el día calendario de Argentina
function diaCalendarioArgentina(fecha) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONA_ARGENTINA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(fecha);

  const valores = Object.fromEntries(
    partes.map((parte) => [parte.type, parte.value]),
  );

  return Date.UTC(
    Number(valores.year),
    Number(valores.month) - 1,
    Number(valores.day),
  );
}

// Fecha en Argentina
function formatearFecha(fecha) {
  if (!fecha) return "Fecha por confirmar";

  return fecha.toLocaleDateString("es-AR", {
    timeZone: ZONA_ARGENTINA,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// Hora en Argentina
function formatearHora(fecha) {
  if (!fecha) return "Horario por confirmar";

  return fecha.toLocaleTimeString("es-AR", {
    timeZone: ZONA_ARGENTINA,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

// Cuenta regresiva
function calcularCuentaRegresiva(milisegundos) {
  if (milisegundos <= 0) {
    return "Inicio transcurrido";
  }

  const segundosTotales = Math.ceil(milisegundos / 1000);

  const dias = Math.floor(segundosTotales / 86400);

  const horas = Math.floor((segundosTotales % 86400) / 3600);

  const minutos = Math.floor((segundosTotales % 3600) / 60);

  const segundos = segundosTotales % 60;

  const dosDigitos = (numero) => String(numero).padStart(2, "0");

  return [
    dias > 0 ? `${dias}d` : null,
    `${dosDigitos(horas)}h`,
    `${dosDigitos(minutos)}m`,
    `${dosDigitos(segundos)}s`,
  ]
    .filter(Boolean)
    .join(" ");
}

// Código ISO para mostrar una bandera circular junto al país del GP.
// Se aplica solamente a países; no se confunde Miami o Las Vegas con un país.
const BANDERAS = {
  Australia: "au",
  China: "cn",
  Japan: "jp",
  Bahrain: "bh",
  "Saudi Arabia": "sa",
  Saudi: "sa",
  USA: "us",
  "United States": "us",
  Canada: "ca",
  Monaco: "mc",
  Spain: "es",
  Austria: "at",
  "Great Britain": "gb",
  "United Kingdom": "gb",
  UK: "gb",
  Portugal: "pt",
  Turkey: "tr",
  Türkiye: "tr",
  Hungary: "hu",
  Belgium: "be",
  Netherlands: "nl",
  Italy: "it",
  Azerbaijan: "az",
  Singapore: "sg",
  Mexico: "mx",
  Brazil: "br",
  Qatar: "qa",
  "United Arab Emirates": "ae",
  UAE: "ae",
};

const cajaMensaje =
  "w-full rounded-xl border border-[#dfe1e6] bg-white p-8 text-center font-nav text-base text-[#575b68] dark:border-white/10 dark:bg-[#15151d] dark:text-[#bfc1cc]";

// Distribución equilibrada: 5 sesiones = 3 arriba y 2 abajo.
function columnasSesion(cantidad, indice) {
  if (cantidad === 1) return "sm:col-span-2 lg:col-span-6";
  if (cantidad === 2 || cantidad === 4) return "lg:col-span-3";
  if (cantidad === 5 && indice === 4) return "sm:col-span-2 lg:col-span-3";
  if (cantidad === 5 && indice === 3) return "lg:col-span-3";
  if (cantidad === 3 && indice === 2) return "sm:col-span-2 lg:col-span-2";
  return "lg:col-span-2";
}


export { AHORA_AL_CARGAR_MODULO, ZONA_ARGENTINA, TIPOS_RESULTADO, MINUTOS_ESTIMADOS_SESION, MARGEN_PUBLICACION_PRACTICAS, diaCalendarioArgentina, formatearFecha, formatearHora, calcularCuentaRegresiva, BANDERAS, cajaMensaje, columnasSesion };
