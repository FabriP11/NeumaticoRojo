import { Link } from "react-router";

export default function Privacidad() {
  return (
    <main className="mx-auto min-h-[65vh] w-full max-w-4xl px-5 py-10 font-nav text-slate-900 dark:text-white sm:px-8">
      <Link to="/" className="text-sm font-bold text-[#d3130d] dark:text-[#ff6a62]">Volver a Inicio</Link>
      <h1 className="mt-5 font-racing text-3xl font-bold">Privacidad y datos personales</h1>
      <p className="text-sm text-slate-600 dark:text-slate-300">Neumático Rojo · Información sobre el tratamiento de datos del sitio</p>
      <div className="mt-6 space-y-6 text-sm leading-7">
        <section><h2 className="text-lg font-bold">Datos utilizados</h2>
          <p>Al registrarte se guardan tu nombre de usuario, correo electrónico y contraseña protegida mediante un hash. También se almacenan los favoritos, el avatar y las preferencias de recordatorios que elijas.</p>
        </section>
        <section><h2 className="text-lg font-bold">Sesiones y seguridad</h2>
          <p>El inicio de sesión utiliza cookies protegidas. En cuentas de usuario, una cookie adicional mantiene la sesión hasta 365 días y se renueva automáticamente cuando utilizás el sitio. Las cuentas administrativas conservan el vencimiento de siete días. El servidor mantiene un registro de sesiones activas para poder invalidarlas cuando cerrás sesión o restablecés la contraseña.</p>
        </section>
        <section><h2 className="text-lg font-bold">Correo y Telegram</h2>
          <p>Si activás recordatorios por correo, Neumático Rojo utiliza Resend para enviarlos. Si vinculás Telegram, se guardan los datos necesarios de esa vinculación para entregar tus avisos. Podés desactivar cada canal desde Mi Perfil.</p>
        </section>
        <section><h2 className="text-lg font-bold">Infraestructura y servicios externos</h2>
          <p>El sitio utiliza Railway para alojar la aplicación y su base de datos. También consulta proveedores externos de resultados deportivos. Los servicios utilizados pueden tratar información técnica necesaria para operar el sitio.</p>
        </section>
        <section><h2 className="text-lg font-bold">Eliminación de cuenta</h2>
          <p>Podés eliminar tu cuenta desde <Link className="font-semibold underline" to="/mi-perfil">Mi Perfil</Link>, confirmando la operación con tu contraseña. Se eliminan los registros asociados de la base activa. Las copias de seguridad, registros técnicos de proveedores y mensajes entregados previamente pueden estar sujetos a plazos de conservación distintos; el proceso no los borra automáticamente.</p>
        </section>
        <section><h2 className="text-lg font-bold">Consultas</h2>
          <p>Para consultas generales, utilizá los enlaces de contacto publicados en el pie de página. No publiques contraseñas, códigos de acceso ni información personal en incidencias públicas.</p>
        </section>
      </div>
    </main>
  );
}
