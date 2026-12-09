import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Toaster } from "sonner";
import { Routes, Route, Link, NavLink, useLocation } from "react-router";
import {
  ArrowRight,
  CalendarDays,
  Flag,
  Home,
  Menu,
  Moon,
  Sun,
  Trophy,
  GitCompareArrows,
  UsersRound,
  UserRound,
  X,
} from "lucide-react";

import { useAuth } from "./context/AuthContext";
import useRelojVisible from "./hooks/useRelojVisible";
import RaceWeekBanner from "./components/RaceWeekBanner";
import { estadoPretemporada } from "./utils/pretemporada2027";
import BuscadorGlobal from "./components/BuscadorGlobal";
// Cargar las páginas secundarias solo cuando el usuario navega hacia ellas.
const Calendario = lazy(() => import("./pages/Calendario"));
const Clasificaciones = lazy(() => import("./pages/Clasificaciones"));
const PilotoDetalle = lazy(() => import("./pages/PilotoDetalle"));
const Resultados = lazy(() => import("./pages/Resultados"));
const Pilotos = lazy(() => import("./pages/Pilotos"));
const Escuderias = lazy(() => import("./pages/Escuderias"));
const EscuderiaDetalle = lazy(() => import("./pages/EscuderiaDetalle"));
const Registro = lazy(() => import("./pages/Registro"));
const Login = lazy(() => import("./pages/Login"));
import SesionMenu from "./components/SesionMenu";
const MiPerfil = lazy(() => import("./pages/MiPerfil"));
const Privacidad = lazy(() => import("./pages/Privacidad"));
const RecuperarContrasena = lazy(() => import("./pages/RecuperarContrasena"));
const RestablecerContrasena = lazy(() => import("./pages/RestablecerContrasena"));
const VerificarCorreo = lazy(() => import("./pages/VerificarCorreo"));
const Comparativas = lazy(() => import("./pages/Comparativas"));
const EstadoDatos = lazy(() => import("./pages/EstadoDatos"));
const Administracion = lazy(() => import("./pages/Administracion"));
import FavoritosInicio from "./components/FavoritosInicio";
import TablasInicio from "./components/TablasInicio";
import Footer from "./components/Footer";

import "./tailwind.css";
import "./App.css";

const enlacesNavegacion = [
  { ruta: "/", nombre: "Inicio", Icono: Home },
  { ruta: "/calendario", nombre: "Calendario", Icono: CalendarDays },
  { ruta: "/resultados", nombre: "Resultados", Icono: Flag },
  { ruta: "/clasificaciones", nombre: "Clasificaciones", Icono: Trophy },
  { ruta: "/pilotos", nombre: "Pilotos", Icono: UserRound },
  { ruta: "/escuderias", nombre: "Escuderías", Icono: UsersRound },
  { ruta: "/comparativas", nombre: "Comparar", Icono: GitCompareArrows },
];

// La barra inferior muestra los cuatro accesos principales y un botón «Más».
const enlacesInferiores = enlacesNavegacion.slice(0, 4);

const titulosSecciones = {
  "/": "Inicio",
  "/calendario": "Calendario",
  "/resultados": "Resultados",
  "/clasificaciones": "Clasificaciones",
  "/pilotos": "Pilotos",
  "/escuderias": "Escuderías",
  "/login": "Iniciar sesión",
  "/registro": "Registro",
  "/mi-perfil": "Mi perfil",
  "/comparativas": "Comparativas",
  "/estado-datos": "Estado de datos",
  "/administracion": "Administración",
  "/privacidad": "Privacidad",
  "/recuperar-contrasena": "Recuperar contraseña",
  "/restablecer-contrasena": "Nueva contraseña",
  "/verificar-correo": "Verificar correo",
};

function nombrePagina(ruta) {
  return titulosSecciones[ruta] ||
    (ruta.startsWith("/pilotos/") ? "Piloto" :
      ruta.startsWith("/escuderias/") ? "Escudería" : "Neumático Rojo");
}

function ScrollArriba() {
  const location = useLocation();

  useEffect(() => {
    // Respetar las anclas internas, como #personalizar-favoritos.
    if (location.hash) return;
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname, location.search, location.hash]);

  return null;
}

function Inicio() {
  const { usuario } = useAuth();
  const reducirMovimiento = useReducedMotion();
  // Recibimos del banner si hay un Gran Premio esta semana (hora argentina).
  const [esSemanaCarrera, setEsSemanaCarrera] = useState(null);

  const ahora = useRelojVisible(10000);
  const [viendoHistorico, setViendoHistorico] = useState(false);
  const esPretemporada = estadoPretemporada(ahora).fase === "tests" && !viendoHistorico;

  const diaArgentina = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Argentina/Buenos_Aires",
    weekday: "long",
  }).format(new Date(ahora));

  const esFinDeSemana = ["Friday", "Saturday", "Sunday"].includes(diaArgentina);

  return (
    <main
      id="inicio"
      className="mx-auto w-full max-w-[1500px] px-3 pb-14 pt-5 sm:px-6 sm:pt-7 lg:px-8 lg:pt-8"
    >
      {/* FIN DE SEMANA DE CARRERA */}
      <section>
        <motion.div
          initial={reducirMovimiento ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducirMovimiento ? 0 : 0.4 }}
          className="mb-4 flex flex-col gap-3 border-l-4 border-[#e10600] pl-4 sm:mb-5 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <p className="mb-1 font-nav text-xs font-bold uppercase tracking-[0.2em] text-[#e10600]">
              {viendoHistorico ? "FORMULA 1 · HISTORIAL" : esPretemporada ? "FORMULA 1 · PRETEMPORADA" : esSemanaCarrera === true
                ? "FORMULA 1 · RACE WEEK"
                : "FORMULA 1 · CALENDARIO"}
            </p>
            <h2 className="m-0 font-racing text-2xl font-extrabold uppercase italic tracking-tight text-[#15151d] sm:text-3xl dark:text-white">
              {viendoHistorico ? "Temporada 2026" : esPretemporada ? "Pretemporada 2027" : esSemanaCarrera === null
                ? "Calendario de Fórmula 1"
                : esSemanaCarrera
                  ? esFinDeSemana
                    ? "Fin de semana de carrera"
                    : "Semana de carrera"
                  : "Semana de descanso"}
            </h2>
          </div>

          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[#d6d9e0] bg-white px-4 py-2 font-nav text-sm font-semibold text-[#40424c] dark:border-white/15 dark:bg-white/5 dark:text-gray-300">
            <CalendarDays
              className="h-4 w-4 text-[#e10600]"
              aria-hidden="true"
            />
            {esPretemporada ? "Horarios a confirmar" : "Horarios de Argentina"}
          </span>
        </motion.div>

        <div className="w-full overflow-hidden rounded-2xl border border-[#d9dce3] bg-white shadow-[0_18px_60px_rgba(0,0,0,0.08)] dark:border-white/10 dark:bg-[#20212b] dark:shadow-[0_18px_60px_rgba(0,0,0,0.3)]">
          <RaceWeekBanner onEstadoSemana={setEsSemanaCarrera} onVistaHistorica={setViendoHistorico} />
        </div>
      </section>

      {/* FAVORITOS Y CLASIFICACIONES: ALINEADOS CON EL RACE WEEK */}
      <div
        className={`inicio-paneles mx-auto! mt-10! grid! w-full! max-w-none! grid-cols-1! items-start! gap-6! px-0! ${
          usuario ? "xl:grid-cols-2!" : "xl:grid-cols-1!"
        }`}
      >
        {usuario && <FavoritosInicio />}
        <TablasInicio />
      </div>
    </main>
  );
}

function PaginaNoEncontrada() {
  return (
    <main className="mx-auto flex min-h-[55vh] max-w-3xl flex-col items-center justify-center gap-4 px-4 py-12 text-center">
      <p className="font-racing text-5xl font-black italic text-[#e10600]">404</p>
      <h1 className="font-racing text-2xl font-bold uppercase italic">Página no encontrada</h1>
      <p className="text-sm text-gray-500 dark:text-gray-400">La dirección que buscás no existe.</p>
      <Link to="/" className="min-h-11 rounded-xl bg-[#e10600] px-5 py-3 font-nav text-sm font-bold text-white no-underline hover:bg-[#b90500]">
        Volver al inicio
      </Link>
    </main>
  );
}

function App() {
  const location = useLocation();
  const reducirMovimiento = useReducedMotion();
  const lateralRef = useRef(null);

  // Título legible al navegar y al volver con el historial del navegador.
  useEffect(() => {
    document.title = `${nombrePagina(location.pathname)} | Neumático Rojo`;
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.href = new URL(location.pathname, 'https://neumaticorojo.com').href;
    }
  }, [location.pathname]);
  const [menuAbierto, setMenuAbierto] = useState(false);
  const [headerConSombra, setHeaderConSombra] = useState(false);
  const [headerCompacto, setHeaderCompacto] = useState(false);
  const seccionEnMas = ["/pilotos", "/escuderias", "/comparativas", "/mi-perfil", "/login", "/registro"].some(
    (ruta) => location.pathname === ruta || location.pathname.startsWith(`${ruta}/`),
  );

  // Modo oscuro predeterminado, con preferencia guardada en el navegador.
  const [modoOscuro, setModoOscuro] = useState(() => {
    try {
      return window.localStorage.getItem("nr-tema") !== "claro";
    } catch {
      return true;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle("dark", modoOscuro);
    document.documentElement.style.colorScheme = modoOscuro ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content", modoOscuro ? "#101116" : "#f4f5f8",
    );

    try {
      window.localStorage.setItem("nr-tema", modoOscuro ? "oscuro" : "claro");
    } catch {
      // La interfaz sigue funcionando si el almacenamiento está deshabilitado.
    }
  }, [modoOscuro]);

  // En móvil el encabezado se compacta al bajar y recupera su altura al subir.
  // Dos umbrales evitan que oscile cuando cambia la altura del propio header.
  useEffect(() => {
    const actualizar = () => {
      const scroll = Math.max(0, window.scrollY);
      setHeaderConSombra(scroll > 16);
      setHeaderCompacto((actual) => (actual ? scroll > 48 : scroll > 120));
    };
    actualizar();
    window.addEventListener("scroll", actualizar, { passive: true });
    return () => window.removeEventListener("scroll", actualizar);
  }, []);

  // Cerrar el menú al navegar (también mediante Atrás/Adelante).
  useEffect(() => {
    setMenuAbierto(false);
  }, [location.pathname]);

  // Cerrar el menú con Escape, atrapar Tab y bloquear el scroll del fondo.
  useEffect(() => {
    if (!menuAbierto) return;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focoAnterior = document.activeElement;
    const panel = lateralRef.current;
    panel?.querySelector("button")?.focus();

    function manejarTeclado(evento) {
      if (evento.key === "Escape") {
        setMenuAbierto(false);
        return;
      }
      if (evento.key !== "Tab" || !panel) return;

      const elementos = [
        ...panel.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ].filter((elemento) => elemento.getClientRects().length > 0);
      if (!elementos.length) return;
      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];
      if (evento.shiftKey && document.activeElement === primero) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener("keydown", manejarTeclado);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", manejarTeclado);
      if (focoAnterior && typeof focoAnterior.focus === "function")
        focoAnterior.focus();
    };
  }, [menuAbierto]);

  return (
    <div className="flex min-h-screen flex-col bg-[#f4f5f8] pb-[calc(5rem+env(safe-area-inset-bottom))] text-[#15151d] transition-colors duration-300 lg:pb-0 dark:bg-[#101116] dark:text-white">
      <ScrollArriba />
      <a href="#nr-contenido" className="nr-saltar-contenido">
        Saltar al contenido
      </a>
      {/* BARRA SUPERIOR */}
      <header
        style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
        className={`sticky top-0 z-40 border-b border-[#dedfe5] backdrop-blur-xl transition-[background-color,box-shadow] duration-300 dark:border-white/10 ${
          headerConSombra
            ? "bg-white/90 shadow-[0_12px_30px_rgba(0,0,0,0.10)] dark:bg-[#15151d]/90 dark:shadow-[0_12px_30px_rgba(0,0,0,0.35)]"
            : "bg-white/95 shadow-sm dark:bg-[#15151d]/95"
        }`}
      >
        <div className="h-1 w-full bg-[#e10600]" />

        <div
          className={`mx-auto flex w-full max-w-[1500px] items-center justify-between gap-4 px-4 transition-[min-height] duration-300 ease-out motion-reduce:transition-none sm:px-6 lg:min-h-[76px] lg:px-8 ${
            headerCompacto ? "min-h-[60px]" : "min-h-[76px]"
          }`}
        >
          {/* IDENTIDAD VISUAL */}
          <Link
            to="/"
            className="group flex min-w-0 shrink-0 flex-col no-underline transition-transform duration-200 hover:scale-[1.015] motion-reduce:transform-none"
          >
            <span
              className={`font-racing font-extrabold uppercase italic tracking-tight text-[#15151d] transition-[font-size] duration-300 motion-reduce:transition-none dark:text-white ${
                headerCompacto
                  ? "text-lg sm:text-xl lg:text-2xl"
                  : "text-xl sm:text-2xl"
              }`}
            >
              NEUMATICO
              <span className="text-[#e10600] transition-colors group-hover:text-red-500">
                ROJO
              </span>
            </span>
            <span
              className={`font-nav text-[10px] font-bold uppercase tracking-[0.24em] text-[#777b86] transition-[max-height,opacity] duration-300 motion-reduce:transition-none dark:text-[#a5a8b4] ${
                headerCompacto
                  ? "max-h-0 overflow-hidden opacity-0 lg:max-h-5 lg:opacity-100"
                  : "max-h-5 opacity-100"
              }`}
            >
              FORMULA 1 · ESTADÍSTICAS
            </span>
          </Link>

          {/* ENLACES VISIBLES EN ESCRITORIO */}
          <nav
            aria-label="Navegación principal"
            className="hidden items-center gap-0.5 lg:flex xl:gap-1"
          >
            {enlacesNavegacion.map((enlace) => (
              <NavLink
                key={enlace.ruta}
                to={enlace.ruta}
                end={enlace.ruta === "/"}
                className={({ isActive }) =>
                  `relative ${enlace.ruta === "/comparativas" ? "hidden xl:block" : ""} rounded-lg px-2.5 py-3 font-nav text-[14px] font-bold no-underline transition-colors xl:px-3 xl:text-[15px] ${
                    isActive
                      ? "bg-[#e10600]/10 text-[#e10600] dark:bg-[#e10600]/15 dark:text-[#ff4c46]"
                      : "text-[#292b34] hover:bg-[#f0f1f4] hover:text-[#e10600] dark:text-[#e7e7eb] dark:hover:bg-white/10 dark:hover:text-white"
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span className="relative z-10">{enlace.nombre}</span>
                    {isActive && (
                      <motion.span
                        layoutId="indicador-navegacion"
                        className="absolute inset-x-3 bottom-1 h-[2px] rounded-full bg-[#e10600]"
                        transition={{ duration: reducirMovimiento ? 0 : 0.22 }}
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          {/* TEMA, CUENTA Y MENÚ LATERAL */}
          <div className="flex shrink-0 items-center gap-2">
            <BuscadorGlobal />
            <button
              type="button"
              onClick={() => setModoOscuro((anterior) => !anterior)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#dedfe5] bg-[#f6f7fa] text-[#282a34] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#e10600] hover:text-[#e10600] hover:shadow-md active:scale-95 motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] dark:border-white/15 dark:bg-[#292b35] dark:text-white dark:hover:text-[#ff5c56]"
              aria-label={
                modoOscuro ? "Activar modo claro" : "Activar modo oscuro"
              }
              title={modoOscuro ? "Activar modo claro" : "Activar modo oscuro"}
            >
              {modoOscuro ? (
                <Sun className="h-5 w-5" />
              ) : (
                <Moon className="h-5 w-5" />
              )}
            </button>

            <div className="hidden xl:block">
              <SesionMenu />
            </div>

            <button
              type="button"
              onClick={() => setMenuAbierto(true)}
              className="hidden lg:inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#dedfe5] bg-[#f6f7fa] text-[#282a34] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#e10600] hover:text-[#e10600] hover:shadow-md active:scale-95 motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e10600] dark:border-white/15 dark:bg-[#292b35] dark:text-white dark:hover:text-[#ff5c56]"
              aria-label="Abrir menú de navegación"
              aria-expanded={menuAbierto}
              aria-controls="nr-menu-lateral"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* MENÚ LATERAL - MÓVILES Y ESCRITORIO */}
      <AnimatePresence>
        {menuAbierto && (
          <>
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducirMovimiento ? 0 : 0.2 }}
              aria-label="Cerrar menú"
              onClick={() => setMenuAbierto(false)}
              className="fixed inset-0 z-[90] cursor-default bg-black/65 backdrop-blur-[2px]"
            />

            <motion.aside
              ref={lateralRef}
              initial={reducirMovimiento ? false : { x: "100%" }}
              animate={{ x: 0 }}
              exit={reducirMovimiento ? { opacity: 0 } : { x: "100%" }}
              transition={{
                duration: reducirMovimiento ? 0 : 0.32,
                ease: [0.22, 1, 0.36, 1],
              }}
              id="nr-menu-lateral"
              role="dialog"
              aria-modal="true"
              aria-label="Menú de navegación"
              style={{ paddingTop: "max(1.25rem, env(safe-area-inset-top))", paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
              className="fixed inset-y-0 right-0 z-[100] flex w-[min(88vw,390px)] flex-col overflow-y-auto border-l border-[#dedfe5] bg-[#fafbfc] p-5 shadow-2xl sm:p-7 dark:border-white/10 dark:bg-[#16171e]"
            >
              <div className="mb-7 flex items-center justify-between border-b border-[#dfe1e6] pb-5 dark:border-white/15">
                <div>
                  <span className="font-racing text-xl font-extrabold uppercase italic text-[#15151d] dark:text-white">
                    NEUMATICO<span className="text-[#e10600]">ROJO</span>
                  </span>
                  <p className="mt-1 font-nav text-xs font-semibold uppercase tracking-widest text-[#777b86] dark:text-[#a5a8b4]">
                    MENÚ PRINCIPAL
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setMenuAbierto(false)}
                  className="flex h-11 w-11 items-center justify-center rounded-lg text-[#292b34] hover:bg-[#eceef2] dark:text-white dark:hover:bg-white/10"
                  aria-label="Cerrar menú lateral"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <nav
                aria-label="Navegación lateral"
                className="flex flex-col gap-1"
              >
                {enlacesNavegacion.map(({ ruta, nombre, Icono }) => (
                  <NavLink
                    key={ruta}
                    to={ruta}
                    end={ruta === "/"}
                    onClick={() => setMenuAbierto(false)}
                    className={({ isActive }) =>
                      `group flex items-center justify-between gap-3 rounded-xl border-l-[3px] px-4 py-3.5 font-nav text-lg font-bold no-underline transition-colors ${
                        isActive
                          ? "border-[#e10600] bg-[#e10600]/10 text-[#c50500] dark:bg-[#e10600]/15 dark:text-[#ff5b55]"
                          : "border-transparent text-[#262831] hover:border-[#e10600] hover:bg-[#f0f1f4] dark:text-[#f1f1f3] dark:hover:bg-white/10"
                      }`
                    }
                  >
                    <span className="flex items-center gap-3">
                      <Icono
                        className="h-5 w-5 shrink-0 text-[#e10600]"
                        aria-hidden="true"
                      />
                      {nombre}
                    </span>
                    <ArrowRight
                      className="h-4 w-4 opacity-50 transition-transform group-hover:translate-x-1"
                      aria-hidden="true"
                    />
                  </NavLink>
                ))}
              </nav>

              {/* CUENTA Y PIE AGRUPADOS AL FINAL DEL MENÚ */}
              <div className="mt-auto pt-6">
                <div className="border-t border-[#dfe1e6] pt-5 xl:hidden dark:border-white/15">
                  <p className="mb-3 font-nav text-xs font-bold uppercase tracking-widest text-[#777b86] dark:text-[#a5a8b4]">
                    MI CUENTA
                  </p>
                  <SesionMenu desplegarArriba />
                </div>

                <p className="mt-4 border-t border-[#dfe1e6] pt-3 font-nav text-xs text-[#777b86] dark:border-white/15 dark:text-[#9da0ab]">
                  Resultados, calendario y estadísticas de Fórmula 1.
                </p>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* RUTAS EXISTENTES: mismas URLs y componentes, entrada/salida suave. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={location.pathname}
          id="nr-contenido"
          tabIndex={-1}
          initial={reducirMovimiento ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducirMovimiento ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: reducirMovimiento ? 0 : 0.18 }}
        >
          <Suspense
            fallback={
              <div role="status" className="flex min-h-[45vh] items-center justify-center font-nav text-sm text-gray-500 dark:text-gray-300">
                Cargando página...
              </div>
            }
          >
            <Routes location={location}>
              <Route path="/" element={<Inicio />} />
              <Route path="/calendario" element={<Calendario />} />
              <Route path="/clasificaciones" element={<Clasificaciones />} />
              <Route path="/pilotos" element={<Pilotos />} />
              <Route path="/pilotos/:id" element={<PilotoDetalle />} />
              <Route path="/resultados" element={<Resultados />} />
              <Route path="/escuderias" element={<Escuderias />} />
              <Route path="/escuderias/:id" element={<EscuderiaDetalle />} />
              <Route path="/registro" element={<Registro />} />
              <Route path="/login" element={<Login />} />
              <Route path="/mi-perfil" element={<MiPerfil />} />
              <Route path="/privacidad" element={<Privacidad />} />
              <Route path="/recuperar-contrasena" element={<RecuperarContrasena />} />
              <Route path="/restablecer-contrasena" element={<RestablecerContrasena />} />
              <Route path="/verificar-correo" element={<VerificarCorreo />} />
              <Route path="/comparativas" element={<Comparativas />} />
              <Route path="/estado-datos" element={<EstadoDatos />} />
              <Route path="/administracion" element={<Administracion />} />
              <Route path="*" element={<PaginaNoEncontrada />} />
            </Routes>
          </Suspense>
        </motion.div>
      </AnimatePresence>
      <Toaster
        theme={modoOscuro ? "dark" : "light"}
        position="top-center"
        richColors
        closeButton
        duration={3200}
        toastOptions={{
          style: {
            fontFamily: "Rajdhani, sans-serif",
            fontSize: "14px",
            fontWeight: 600,
          },
        }}
      />
      <Footer />

      {/* NAVEGACIÓN INFERIOR: solo en móvil y tablet. */}
      <nav
        aria-label="Navegación rápida móvil"
        className="fixed inset-x-0 bottom-0 z-[60] border-t border-[#dedfe5] bg-white/95 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur-xl lg:hidden dark:border-white/10 dark:bg-[#15151d]/95 dark:shadow-[0_-8px_30px_rgba(0,0,0,0.35)]"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <div className="mx-auto grid max-w-xl grid-cols-5 gap-0.5 px-2 pb-1 pt-2">
          {enlacesInferiores.map(({ ruta, nombre, Icono }) => (
            <NavLink
              key={ruta}
              to={ruta}
              end={ruta === "/"}
              aria-label={nombre}
              className={({ isActive }) =>
                `flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl font-nav text-xs font-bold no-underline transition-transform active:scale-95 motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-[#e10600] ${
                  isActive
                    ? "text-[#d10702] dark:text-[#ff625c]"
                    : "text-[#666a75] dark:text-[#a8aab5]"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="relative flex h-8 w-12 items-center justify-center rounded-xl">
                    {isActive && (
                      <motion.span
                        layoutId="indicador-navegacion-movil"
                        className="absolute inset-0 rounded-xl bg-[#e10600]/10 dark:bg-[#e10600]/20"
                        transition={
                          reducirMovimiento
                            ? { duration: 0 }
                            : { type: "spring", stiffness: 450, damping: 36 }
                        }
                      />
                    )}
                    <Icono className="relative z-10 h-5 w-5" aria-hidden="true" />
                  </span>
                  <span>{ruta === "/clasificaciones" ? "Clasif." : nombre}</span>
                </>
              )}
            </NavLink>
          ))}

          <button
            type="button"
            onClick={() => setMenuAbierto(true)}
            aria-label="Abrir más opciones"
            aria-expanded={menuAbierto}
            aria-controls="nr-menu-lateral"
            className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 rounded-xl font-nav text-xs font-bold transition-transform active:scale-95 motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-[#e10600] ${
              seccionEnMas || menuAbierto
                ? "text-[#d10702] dark:text-[#ff625c]"
                : "text-[#666a75] dark:text-[#a8aab5]"
            }`}
          >
            <span className="relative flex h-8 w-12 items-center justify-center rounded-xl">
              {seccionEnMas && (
                <motion.span
                  layoutId="indicador-navegacion-movil"
                  className="absolute inset-0 rounded-xl bg-[#e10600]/10 dark:bg-[#e10600]/20"
                  transition={
                    reducirMovimiento
                      ? { duration: 0 }
                      : { type: "spring", stiffness: 450, damping: 36 }
                  }
                />
              )}
              <Menu className="relative z-10 h-5 w-5" aria-hidden="true" />
            </span>
            <span>Más</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

export default App;
