import { TEMPORADA_ACTUAL } from "../utils/temporadas";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link } from "react-router";
import { ArrowLeft, LoaderCircle, LockKeyhole, UserRound } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { fetchConSesion } from "../utils/fetchConSesion";
import EliminarCuenta from "../components/EliminarCuenta";
import EstadoCorreo from "../components/EstadoCorreo";
import ResumenCuenta from "../components/perfil/ResumenCuenta";
import FotoPerfil from "../components/perfil/FotoPerfil";
import FavoritosPerfil from "../components/perfil/FavoritosPerfil";
import CanalesNotificacion from "../components/perfil/CanalesNotificacion";
import { TARJETA } from "../components/perfil/estilos";

function MiPerfil() {
  const { usuario, comprobandoSesion, iniciarSesion } = useAuth();

  const [pilotos, setPilotos] = useState([]);
  const [escuderias, setEscuderias] = useState([]);
  const [temporadaFavoritos, setTemporadaFavoritos] = useState(TEMPORADA_ACTUAL);
  const [pilotoSeleccionado, setPilotoSeleccionado] = useState("");
  const [escuderiaSeleccionada, setEscuderiaSeleccionada] = useState("");
  const [cargandoDatos, setCargandoDatos] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [errorCarga, setErrorCarga] = useState("");
  const [errorGuardado, setErrorGuardado] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [guardandoAvatar, setGuardandoAvatar] = useState(false);
  const [errorAvatar, setErrorAvatar] = useState("");
  const [mensajeAvatar, setMensajeAvatar] = useState("");
  const [avatarSeleccionado, setAvatarSeleccionado] = useState("");

  // Canal de Telegram: configuración independiente de las sesiones de Race Week.
  const [canales, setCanales] = useState(null);
  const [eleccionCanales, setEleccionCanales] = useState({ correo: true, telegram: false });
  const [cargandoCanales, setCargandoCanales] = useState(true);
  const [guardandoCanales, setGuardandoCanales] = useState(false);
  const [enlaceTelegram, setEnlaceTelegram] = useState("");
  const [gestionandoTelegram, setGestionandoTelegram] = useState(false);
  const [probandoTelegram, setProbandoTelegram] = useState(false);
  const [probandoCorreo, setProbandoCorreo] = useState(false);
  const [errorTelegram, setErrorTelegram] = useState("");

  async function actualizarCanales() {
    const respuesta = await fetchConSesion("/api/notificaciones/canales", {
      credentials: "include",
      cache: "no-store",
    });
    const datos = await respuesta.json();
    if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudieron cargar los canales");
    setCanales(datos);
    setEleccionCanales({ correo: Boolean(datos.correo), telegram: Boolean(datos.telegram) });
    if (datos.vinculado) setEnlaceTelegram("");
    return datos;
  }

  useEffect(() => {
    if (!usuario) return;
    let vigente = true;
    async function comprobar() {
      try {
        await actualizarCanales();
      } catch (error) {
        if (vigente) setErrorTelegram(error.message);
      } finally {
        if (vigente) setCargandoCanales(false);
      }
    }
    void comprobar();
    // Al volver de Telegram, comprobar si el usuario pulsó Iniciar.
    function alVolver() {
      if (document.visibilityState === "visible") void comprobar();
    }
    window.addEventListener("focus", alVolver);
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      vigente = false;
      window.removeEventListener("focus", alVolver);
      document.removeEventListener("visibilitychange", alVolver);
    };
  }, [usuario?.id_usuario]);

  async function crearEnlaceTelegram() {
    setGestionandoTelegram(true);
    setErrorTelegram("");
    try {
      const respuesta = await fetchConSesion("/api/notificaciones/telegram/enlace", {
        method: "POST",
        credentials: "include",
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo crear el enlace");
      setEnlaceTelegram(datos.url);
      toast.success("Enlace preparado. Abrí Telegram y pulsá Iniciar.");
    } catch (error) {
      setErrorTelegram(error.message);
      toast.error(error.message);
    } finally {
      setGestionandoTelegram(false);
    }
  }

  async function guardarCanalesTelegram() {
    setGuardandoCanales(true);
    setErrorTelegram("");
    try {
      const respuesta = await fetchConSesion("/api/notificaciones/canales", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(eleccionCanales),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudieron guardar los canales");
      await actualizarCanales();
      toast.success("Canales de notificación guardados");
    } catch (error) {
      setErrorTelegram(error.message);
      toast.error(error.message);
    } finally {
      setGuardandoCanales(false);
    }
  }

  async function probarMensajeTelegram() {
    setProbandoTelegram(true);
    setErrorTelegram("");
    try {
      const respuesta = await fetchConSesion("/api/notificaciones/telegram/prueba", {
        method: "POST",
        credentials: "include",
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo enviar la prueba");
      toast.success("Mensaje de prueba enviado a Telegram");
    } catch (error) {
      setErrorTelegram(error.message);
      toast.error(error.message);
    } finally {
      setProbandoTelegram(false);
    }
  }

  // Comprueba el remitente verificado sin esperar al siguiente Gran Premio.
  async function probarCorreoElectronico() {
    if (probandoCorreo) return;
    setProbandoCorreo(true);
    setErrorTelegram("");
    try {
      const respuesta = await fetchConSesion("/api/notificaciones/correo/prueba", {
        method: "POST",
        credentials: "include",
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo enviar el correo de prueba");
      toast.success(datos.mensaje || "Resend aceptó el correo de prueba");
    } catch (error) {
      setErrorTelegram(error.message);
      toast.error(error.message);
    } finally {
      setProbandoCorreo(false);
    }
  }

  async function quitarVinculacionTelegram() {
    if (!window.confirm("¿Querés desvincular Telegram de tu cuenta?")) return;
    setGestionandoTelegram(true);
    setErrorTelegram("");
    try {
      const respuesta = await fetchConSesion("/api/notificaciones/telegram", {
        method: "DELETE",
        credentials: "include",
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.mensaje || "No se pudo desvincular Telegram");
      setEnlaceTelegram("");
      await actualizarCanales();
      toast.success("Telegram desvinculado correctamente");
    } catch (error) {
      setErrorTelegram(error.message);
      toast.error(error.message);
    } finally {
      setGestionandoTelegram(false);
    }
  }

  const pilotoAvatar = pilotos.find(
    (piloto) => String(piloto.id_piloto) === String(usuario?.id_piloto_avatar),
  );

  const nombreAvatar = pilotoAvatar
    ? `${pilotoAvatar.nombre} ${pilotoAvatar.apellido}`
    : usuario?.nombre_avatar || "";

  // Cargar opciones y favoritos guardados en MySQL.
  useEffect(() => {
    if (!usuario) return;

    const controller = new AbortController();

    async function cargarDatos() {
      setCargandoDatos(true);
      setErrorCarga("");

      try {
        const [respuestaOpciones, respuestaCuenta] = await Promise.all([
          fetch("/api/opciones-favoritos", {
            signal: controller.signal,
          }),
          fetchConSesion("/api/usuario-actual", {
            credentials: "include",
            signal: controller.signal,
          }),
        ]);

        if (!respuestaOpciones.ok || !respuestaCuenta.ok) {
          throw new Error("No se pudieron cargar los datos del perfil");
        }

        const [opciones, cuenta] = await Promise.all([
          respuestaOpciones.json(),
          respuestaCuenta.json(),
        ]);

        if (
          !Array.isArray(opciones.pilotos) ||
          !Array.isArray(opciones.escuderias) ||
          !cuenta.usuario
        ) {
          throw new Error("Los datos recibidos no son válidos");
        }

        if (controller.signal.aborted) return;

        setTemporadaFavoritos(String(opciones.temporada ?? TEMPORADA_ACTUAL));
        setPilotos(opciones.pilotos);
        setEscuderias(opciones.escuderias);
        setAvatarSeleccionado(cuenta.usuario.id_piloto_avatar || "");

        setPilotoSeleccionado(
          opciones.pilotos.some(
            (piloto) => piloto.id_piloto === cuenta.usuario.id_piloto_favorito,
          )
            ? cuenta.usuario.id_piloto_favorito
            : "",
        );

        setEscuderiaSeleccionada(
          opciones.escuderias.some(
            (equipo) =>
              equipo.id_escuderia === cuenta.usuario.id_escuderia_favorita,
          )
            ? cuenta.usuario.id_escuderia_favorita
            : "",
        );

        iniciarSesion(cuenta.usuario);
      } catch (error) {
        if (error.name !== "AbortError" && !controller.signal.aborted) {
          setErrorCarga(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCargandoDatos(false);
        }
      }
    }

    cargarDatos();
    return () => controller.abort();
  }, [usuario?.id_usuario]);

  // Guardar favoritos sin modificar la lógica de la API.
  async function guardarFavoritos(evento) {
    evento.preventDefault();
    setErrorGuardado("");
    setMensaje("");
    setGuardando(true);

    try {
      const respuesta = await fetchConSesion("/api/mis-favoritos", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id_piloto_favorito: pilotoSeleccionado || null,
          id_escuderia_favorita: escuderiaSeleccionada || null,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok) {
        throw new Error(
          datos.mensaje || "No se pudieron guardar los favoritos",
        );
      }

      if (
        !datos.usuario ||
        !Object.prototype.hasOwnProperty.call(datos.usuario, "id_piloto_avatar")
      ) {
        throw new Error("El servidor no devolvió el perfil actualizado");
      }

      iniciarSesion(datos.usuario);
      setMensaje("¡Favoritos guardados correctamente!");
      toast.success("Favoritos guardados correctamente");
    } catch (error) {
      setErrorGuardado(error.message);
      toast.error(error.message);
    } finally {
      setGuardando(false);
    }
  }

  async function guardarAvatar() {
    if (guardandoAvatar) return;

    setGuardandoAvatar(true);
    setErrorAvatar("");
    setMensajeAvatar("");

    try {
      const respuesta = await fetchConSesion("/api/mi-avatar", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id_piloto_avatar: avatarSeleccionado || null,
        }),
      });

      const datos = await respuesta.json();

      if (!respuesta.ok || !datos.usuario) {
        throw new Error(datos.mensaje || "No se pudo guardar la foto");
      }

      if (
        !Object.prototype.hasOwnProperty.call(datos.usuario, "id_piloto_avatar")
      ) {
        throw new Error("El servidor no devolvió el avatar actualizado");
      }

      iniciarSesion(datos.usuario);
      setAvatarSeleccionado(datos.usuario.id_piloto_avatar || "");
      setMensajeAvatar("¡Foto de perfil actualizada!");
      toast.success("Foto de perfil actualizada");
    } catch (error) {
      setErrorAvatar(error.message);
      toast.error(error.message);
    } finally {
      setGuardandoAvatar(false);
    }
  }

  const pilotoFavorito = pilotos.find(
    (piloto) => piloto.id_piloto === usuario?.id_piloto_favorito,
  );
  const escuderiaFavorita = escuderias.find(
    (equipo) => equipo.id_escuderia === usuario?.id_escuderia_favorita,
  );

  if (comprobandoSesion) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f3f4f7] px-4 text-[#15151d] dark:bg-[#111218] dark:text-white">
        <p
          className="flex items-center gap-3 text-sm text-slate-600 dark:text-gray-300"
          role="status"
        >
          <LoaderCircle
            className="h-5 w-5 animate-spin text-[#e10600]"
            aria-hidden="true"
          />
          Comprobando sesión...
        </p>
      </main>
    );
  }

  if (!usuario) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center bg-[#f3f4f7] px-4 py-12 text-[#15151d] dark:bg-[#111218] dark:text-white">
        <div className={`${TARJETA} w-full max-w-md p-7 text-center sm:p-9`}>
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#e10600]/15 text-[#e10600]">
            <LockKeyhole className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-black uppercase italic tracking-tight">
            Iniciá sesión para ver tu perfil
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-500 dark:text-gray-400">
            Necesitás una cuenta para acceder a tus datos y favoritos.
          </p>
          <Link
            to="/login"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-[#e10600] px-6 py-3 text-sm font-bold text-white no-underline transition-colors hover:bg-[#b90500]"
          >
            <UserRound className="h-4 w-4" aria-hidden="true" />
            Iniciar sesión
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f4f7] px-4 py-5 text-[#15151d] dark:bg-[#111218] dark:text-white sm:px-6 sm:py-7 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* ENCABEZADO COMPACTO */}
        <header className="flex flex-col gap-2 border-l-4 border-[#e10600] pl-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#e10600]">
              MI CUENTA · NEUMATICOROJO
            </p>
            <h1 className="m-0 font-racing text-2xl font-black uppercase italic tracking-tight sm:text-3xl">
              Mi perfil
            </h1>
            <p className="mt-1 text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
              Administrá tu cuenta y tus favoritos.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-gray-300 no-underline transition-colors hover:text-[#c5221d] dark:hover:text-white sm:text-sm"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver al inicio
          </Link>
        </header>

        <EstadoCorreo idUsuario={usuario.id_usuario} />

        <ResumenCuenta
          usuario={usuario}
          pilotoAvatar={pilotoAvatar}
          nombreAvatar={nombreAvatar}
          pilotoFavorito={pilotoFavorito}
        />

        <FotoPerfil
          pilotos={pilotos}
          cargandoDatos={cargandoDatos}
          errorCarga={errorCarga}
          avatarSeleccionado={avatarSeleccionado}
          guardandoAvatar={guardandoAvatar}
          setAvatarSeleccionado={setAvatarSeleccionado}
          setMensajeAvatar={setMensajeAvatar}
          setErrorAvatar={setErrorAvatar}
          guardarAvatar={guardarAvatar}
          usuario={usuario}
          mensajeAvatar={mensajeAvatar}
          errorAvatar={errorAvatar}
        />

        <FavoritosPerfil
          usuario={usuario}
          pilotoFavorito={pilotoFavorito}
          escuderiaFavorita={escuderiaFavorita}
          temporadaFavoritos={temporadaFavoritos}
          pilotos={pilotos}
          escuderias={escuderias}
          cargandoDatos={cargandoDatos}
          errorCarga={errorCarga}
          errorGuardado={errorGuardado}
          mensaje={mensaje}
          guardarFavoritos={guardarFavoritos}
          guardando={guardando}
          pilotoSeleccionado={pilotoSeleccionado}
          escuderiaSeleccionada={escuderiaSeleccionada}
          setPilotoSeleccionado={setPilotoSeleccionado}
          setEscuderiaSeleccionada={setEscuderiaSeleccionada}
          setMensaje={setMensaje}
        />

        <CanalesNotificacion
          canales={canales}
          eleccionCanales={eleccionCanales}
          setEleccionCanales={setEleccionCanales}
          cargandoCanales={cargandoCanales}
          guardandoCanales={guardandoCanales}
          enlaceTelegram={enlaceTelegram}
          gestionandoTelegram={gestionandoTelegram}
          probandoTelegram={probandoTelegram}
          probandoCorreo={probandoCorreo}
          errorTelegram={errorTelegram}
          guardarCanalesTelegram={guardarCanalesTelegram}
          probarCorreoElectronico={probarCorreoElectronico}
          crearEnlaceTelegram={crearEnlaceTelegram}
          probarMensajeTelegram={probarMensajeTelegram}
          quitarVinculacionTelegram={quitarVinculacionTelegram}
          actualizarCanales={actualizarCanales}
          setErrorTelegram={setErrorTelegram}
        />

        <EliminarCuenta />
      </div>
    </main>
  );
}

export default MiPerfil;
