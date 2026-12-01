import { useEffect, useState } from "react";

// Mantiene la hora actualizada sin renderizados innecesarios cuando la pestaña está oculta.
export default function useRelojVisible(intervaloMs = 1000) {
  const [ahora, setAhora] = useState(() => Date.now());

  useEffect(() => {
    const actualizar = () => {
      if (!document.hidden) setAhora(Date.now());
    };
    const intervalo = window.setInterval(actualizar, intervaloMs);
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, [intervaloMs]);

  return ahora;
}
