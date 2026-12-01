import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

// Fondo decorativo de TODO el banner. En móvil no se monta ningún <video>.
export default function FondoVideoGP({ esSemanaCarrera }) {
  const videoRef = useRef(null);
  const reducirMovimiento = useReducedMotion();
  const [mostrarVideo, setMostrarVideo] = useState(false);
  // El tema se controla en App con la clase "dark" del elemento html.
  const [esModoOscuro, setEsModoOscuro] = useState(() =>
    typeof document !== "undefined" && document.documentElement.classList.contains("dark")
  );

  useEffect(() => {
    const raiz = document.documentElement;
    const actualizarTema = () => setEsModoOscuro(raiz.classList.contains("dark"));
    const observador = new MutationObserver(actualizarTema);
    observador.observe(raiz, { attributes: true, attributeFilter: ["class"] });
    actualizarTema();
    return () => observador.disconnect();
  }, []);

  useEffect(() => {
    // Solo escritorio real: tablet/móvil o ahorro de datos reciben el fondo estático.
    const escritorio = window.matchMedia("(min-width: 1024px) and (hover: hover)");
    const conexion = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    function actualizar() {
      const conexionLenta = conexion?.saveData || ["slow-2g", "2g", "3g"].includes(conexion?.effectiveType);
      setMostrarVideo(esModoOscuro && escritorio.matches && !conexionLenta && !document.hidden && !reducirMovimiento);
    }
    actualizar();
    escritorio.addEventListener("change", actualizar);
    conexion?.addEventListener?.("change", actualizar);
    document.addEventListener("visibilitychange", actualizar);
    return () => {
      escritorio.removeEventListener("change", actualizar);
      conexion?.removeEventListener?.("change", actualizar);
      document.removeEventListener("visibilitychange", actualizar);
    };
  }, [esModoOscuro, reducirMovimiento]);

  useEffect(() => {
    if (!mostrarVideo || !videoRef.current) return;
    const video = videoRef.current;
    video.play().catch(() => {}); // Rechazo normal si el navegador bloquea autoplay.
    return () => video.pause();
  }, [mostrarVideo]);

  // En modo claro ni siquiera montamos la capa de video ni sus filtros.
  if (!esModoOscuro) return null;

  return (
    <motion.div
      aria-hidden="true"
      initial={reducirMovimiento ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.8 }}
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
    >
      {mostrarVideo && (
        <motion.video
          ref={videoRef}
          muted
          loop
          playsInline
          autoPlay
          preload="none"
          initial={false}
          animate={{ opacity: esSemanaCarrera ? 0.85 : 0.45 }}
          transition={{ duration: reducirMovimiento ? 0 : 0.55 }}
          className="absolute inset-0 h-full w-full object-cover"
        >
          <source src="/videos/raceweek-ligero.mp4" type="video/mp4" />
        </motion.video>
      )}

      {/* Mantener filtros y legibilidad con o sin video. */}
      <div className="absolute inset-0 bg-black/35" />
      <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(8,10,18,0.65)_0%,rgba(8,10,18,0.35)_55%,rgba(8,10,18,0.48)_100%)]" />
      <motion.div
        className="absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(225,6,0,0.15),transparent_58%)]"
        initial={false}
        animate={{ opacity: esSemanaCarrera ? 1 : 0.45 }}
        transition={{ duration: reducirMovimiento ? 0 : 0.65 }}
      />
    </motion.div>
  );
}
