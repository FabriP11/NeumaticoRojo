export const ESTILOS_PODIO_CARRERA = {
  1: {
    background:
      "radial-gradient(ellipse at 25% 15%, #fff0b0 0%, #d9a93b 46%, #80520b 100%)",
    color: "#2b1c05",
    borderColor: "#e6c66e",
    boxShadow:
      "inset 0 1px 2px rgba(255,255,255,.5), inset 0 -5px 9px rgba(63,37,0,.28)",
  },
  2: {
    background:
      "radial-gradient(ellipse at 25% 15%, #f8fbff 0%, #b9c1cc 46%, #727b8c 100%)",
    color: "#222938",
    borderColor: "#c9d0d9",
    boxShadow:
      "inset 0 1px 2px rgba(255,255,255,.65), inset 0 -5px 9px rgba(40,47,62,.26)",
  },
  3: {
    background:
      "radial-gradient(ellipse at 25% 15%, #f5c89e 0%, #be7547 46%, #704021 100%)",
    color: "#2b160a",
    borderColor: "#d49970",
    boxShadow:
      "inset 0 1px 2px rgba(255,255,255,.38), inset 0 -5px 9px rgba(55,25,7,.28)",
  },
};


const BANDERAS_POR_PAIS = {
  australia: "australia",
  austria: "austria",
  bahrain: "barein",
  bahrein: "barein",
  barein: "barein",
  azerbaijan: "azerbaiyan",
  belgium: "belgica",
  brazil: "brasil",
  brasil: "brasil",
  canada: "canada",
  china: "china",
  hungary: "hungria",
  italy: "italia",
  japan: "japon",
  malaysia: "malasia",
  mexico: "mexico",
  monaco: "monaco",
  netherlands: "holanda",
  holland: "holanda",
  qatar: "qatar",
  saudi_arabia: "arabia",
  saudiarabia: "arabia",
  arabia_saudita: "arabia",
  singapore: "singapur",
  spain: "españa",
  united_arab_emirates: "emiratos",
  uae: "emiratos",
  united_kingdom: "reino_unido",
  great_britain: "reino_unido",
  uk: "reino_unido",
  usa: "usa",
  united_states: "usa",
  united_states_of_america: "usa",
};

export function archivoBanderaPais(pais) {
  const clave = String(pais || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z]+/g, "_")
    .replace(/^_|_$/g, "");
  return BANDERAS_POR_PAIS[clave] || null;
}

