import { useState } from "react";
import { motion } from "motion/react";
import { Globe2, UserRound } from "lucide-react";


// Banderas pequeñas, sin fondo ni cápsula, como en Clasificaciones.
const CODIGOS_NACIONALIDAD = {
  american: "us",
  australian: "au",
  argentine: "ar",
  argentinian: "ar",
  austrian: "at",
  belgian: "be",
  brazilian: "br",
  british: "gb",
  canadian: "ca",
  chinese: "cn",
  danish: "dk",
  dutch: "nl",
  finnish: "fi",
  french: "fr",
  german: "de",
  hungarian: "hu",
  indian: "in",
  indonesian: "id",
  irish: "ie",
  italian: "it",
  japanese: "jp",
  malaysian: "my",
  mexican: "mx",
  monegasque: "mc",
  "new zealander": "nz",
  polish: "pl",
  portuguese: "pt",
  russian: "ru",
  southafrican: "za",
  "south african": "za",
  spanish: "es",
  swedish: "se",
  swiss: "ch",
  thai: "th",
  turkish: "tr",
  venezuelan: "ve",
};

export function BanderaNacionalidad({ nacionalidad }) {
  const codigo =
    CODIGOS_NACIONALIDAD[
      String(nacionalidad || "")
        .trim()
        .toLowerCase()
    ];
  if (!codigo)
    return <Globe2 className="h-4 w-4 shrink-0" aria-hidden="true" />;
  return (
    <img
      src={`https://flagcdn.com/w80/${codigo}.png`}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className="h-3 w-[18px] shrink-0 rounded-[2px] object-cover"
      onError={(evento) => {
        evento.currentTarget.style.display = "none";
      }}
    />
  );
}

// Banderas del historial: mismo origen y estilo que la bandera de nacionalidad del piloto.
// La API de F1 devuelve el país del circuito (por ejemplo, "UK" para Silverstone).
const CODIGOS_PAIS_GP = {
  australia: "au",
  austria: "at",
  azerbaijan: "az",
  bahrain: "bh",
  bahrein: "bh",
  belgium: "be",
  brazil: "br",
  brasil: "br",
  canada: "ca",
  china: "cn",
  france: "fr",
  germany: "de",
  hungary: "hu",
  india: "in",
  italy: "it",
  japan: "jp",
  malaysia: "my",
  mexico: "mx",
  monaco: "mc",
  netherlands: "nl",
  holland: "nl",
  portugal: "pt",
  qatar: "qa",
  russia: "ru",
  saudi_arabia: "sa",
  saudiarabia: "sa",
  singapore: "sg",
  spain: "es",
  turkey: "tr",
  turkiye: "tr",
  united_arab_emirates: "ae",
  uae: "ae",
  uk: "gb",
  britain: "gb",
  british: "gb",
  great_britain: "gb",
  united_kingdom: "gb",
  england: "gb",
  usa: "us",
  us: "us",
  united_states: "us",
  united_states_of_america: "us",
};

export function BanderaGranPremio({ carrera }) {
  const pais = carrera?.Circuit?.Location?.country || "";
  const clave = String(pais)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z]+/g, "_")
    .replace(/^_|_$/g, "");
  const codigo = CODIGOS_PAIS_GP[clave];
  if (!codigo) return null;
  return (
    <img
      src={`https://flagcdn.com/w80/${codigo}.png`}
      alt=""
      aria-hidden="true"
      title={pais}
      loading="lazy"
      decoding="async"
      className="h-3 w-[18px] shrink-0 rounded-[2px] object-cover"
      onError={(evento) => {
        evento.currentTarget.style.display = "none";
      }}
    />
  );
}

// Las letras de Jolpica se muestran como estados habituales de F1.
export function formatearResultadoFinal(valor) {
  const texto = String(valor ?? "").trim();
  if (texto === "R") return "DNF";
  if (texto === "W") return "DNS";
  return texto || "—";
}

// Formato corto de puestos solo para tarjetas móviles del historial.
export function formatearPuestoMovil(valor) {
  const texto = String(valor ?? "").trim();
  if (!/^\d+$/.test(texto)) return texto || "—";
  const numero = Number(texto);
  const sufijos = {
    1: "ro",
    2: "do",
    3: "ro",
    4: "to",
    5: "to",
    6: "to",
    7: "mo",
    8: "vo",
    9: "no",
    10: "mo",
  };
  return sufijos[numero] ? `${numero}${sufijos[numero]}` : `${numero}°`;
}

// Acabado metálico compartido por el puesto final en móvil y escritorio.
export const ESTILOS_PODIO_HISTORIAL = {
  1: {
    background:
      "radial-gradient(circle at 25% 15%, rgba(255,245,195,.35), transparent 62%), linear-gradient(130deg, #71501d 0%, #bd872b 52%, #81531a 100%)",
    borderColor: "rgba(255,219,141,.5)",
    boxShadow:
      "inset 0 1px 0 rgba(255,246,213,.34), inset 0 -12px 20px rgba(59,32,2,.24)",
  },
  2: {
    background:
      "radial-gradient(circle at 25% 15%, rgba(255,255,255,.33), transparent 62%), linear-gradient(130deg, #535e6d 0%, #929fad 52%, #56616e 100%)",
    borderColor: "rgba(225,233,242,.48)",
    boxShadow:
      "inset 0 1px 0 rgba(255,255,255,.34), inset 0 -12px 20px rgba(28,35,45,.25)",
  },
  3: {
    background:
      "radial-gradient(circle at 25% 15%, rgba(255,221,183,.32), transparent 62%), linear-gradient(130deg, #76411f 0%, #af7040 52%, #78421f 100%)",
    borderColor: "rgba(235,164,113,.5)",
    boxShadow:
      "inset 0 1px 0 rgba(255,222,188,.28), inset 0 -12px 20px rgba(61,28,8,.25)",
  },
};

// Misma paleta de fondo que usamos en el perfil de las escuderías.
const FONDOS_ESCUDERIAS = {
  mercedes: ["#034c49", "#13bea9"],
  ferrari: ["#720016", "#f00630"],
  red_bull: ["#142a50", "#3974c8"],
  mclaren: ["#844400", "#ff8700"],
  rb: ["#0738a8", "#4678ec"],
  racing_bulls: ["#0738a8", "#4678ec"],
  alpine: ["#044d70", "#148fce"],
  aston_martin: ["#064741", "#149b85"],
  williams: ["#073c9d", "#4d83ec"],
  haas: ["#101116", "#31333d"],
  audi: ["#17171c", "#595a65"],
  cadillac: ["#1b2431", "#56617a"],
  sauber: ["#16301f", "#4db54a"],
  alfa: ["#49111c", "#b31732"],
  alfa_romeo: ["#49111c", "#b31732"],
  renault: ["#38311a", "#bd9223"],
  racing_point: ["#622c49", "#d67da4"],
  toro_rosso: ["#17224c", "#3267ac"],
  alpha_tauri: ["#132b3d", "#47728b"],
  alphatauri: ["#132b3d", "#47728b"],
};

export function obtenerFondoEquipo(idEquipo, color) {
  const [inicio, fin] = FONDOS_ESCUDERIAS[idEquipo] || ["#18202b", color];
  return `linear-gradient(115deg, ${inicio} 0%, ${fin} 100%)`;
}

// Las rutas vienen ordenadas por prioridad y el error de carga prueba la siguiente.
// El componente se monta de nuevo al cambiar piloto, equipo o temporada.
export function RetratoPiloto({ retratos, nombre, temporada, nombreEquipo, reducirMovimiento }) {
  const [indiceImagen, setIndiceImagen] = useState(0);
  const retrato = retratos[indiceImagen];
  const reutilizado = retrato && retrato.anioFoto !== String(temporada);

  return (
    <div className="relative flex h-full min-h-[250px] w-full min-w-0 items-end justify-center overflow-hidden sm:min-h-[400px]">
      <div
        className="pointer-events-none absolute -bottom-24 left-1/2 h-[260px] w-[260px] -translate-x-1/2 rounded-full border border-white/15 bg-black/10 sm:-bottom-[175px] sm:h-[460px] sm:w-[460px]"
        aria-hidden="true"
      />
      {retrato ? (
        <motion.img
          key={retrato.src}
          initial={reducirMovimiento ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reducirMovimiento ? 0 : 0.6,
            ease: "easeOut",
          }}
          src={retrato.src}
          alt={`Fotografía de ${nombre} con ${nombreEquipo} en ${retrato.anioFoto}`}
          className="pointer-events-none relative top-2 z-10 block h-full w-full max-w-[480px] origin-bottom scale-[0.93] object-contain object-bottom drop-shadow-[0_12px_18px_rgba(0,0,0,.35)] sm:top-0 sm:scale-100"
          loading="eager"
          decoding="async"
          onError={() => setIndiceImagen(indiceImagen + 1)}
        />
      ) : (
        <div className="relative z-10 flex h-full items-center justify-center text-white/55">
          <UserRound
            className="h-16 w-16 sm:h-32 sm:w-32"
            strokeWidth={1.25}
            aria-hidden="true"
          />
        </div>
      )}
      {reutilizado && (
        <span className="absolute bottom-2 right-2 z-20 rounded-md border border-white/20 bg-black/65 px-2 py-1 text-[10px] font-semibold text-white sm:text-xs">
          Foto de {retrato.anioFoto}
        </span>
      )}
    </div>
  );
}

