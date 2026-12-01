import { useState } from "react";

const EXTENSIONES_BANDERAS = ["avif", "webp", "png", "jpg", "jpeg"];

export default function BanderaFondoGP({ archivo }) {
  const [indice, setIndice] = useState(0);
  const [lista, setLista] = useState(false);

  if (!archivo || indice >= EXTENSIONES_BANDERAS.length) return null;

  return (
    <img
      src={`/banderas/${archivo}.${EXTENSIONES_BANDERAS[indice]}`}
      alt=""
      aria-hidden="true"
      decoding="async"
      draggable="false"
      style={{ objectPosition: "center 38%" }}
      onLoad={() => setLista(true)}
      onError={() => {
        setLista(false);
        setIndice((actual) => actual + 1);
      }}
      className={`pointer-events-none absolute inset-0 h-full w-full scale-[1.06] object-cover saturate-75 blur-[1px] transition-opacity duration-300 dark:scale-100 dark:saturate-110 dark:brightness-110 dark:blur-none ${
        lista ? "opacity-85 dark:opacity-90" : "opacity-0"
      }`}
    />
  );
}

