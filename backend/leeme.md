# Neumático Rojo — backend

Node.js 22, Express y MySQL. React y Express comparten dominio en producción. En local se usa el backend en el puerto 3001 y el frontend Vite en el 5173.

## Instalación

- `npm ci --prefix backend` desde la raíz.
- Configurar `backend/.env` local con `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=neumaticorojo`, `JWT_SECRET` y `FRONTEND_URL=http://localhost:5173`. No versionar credenciales.
- `npm run dev --prefix backend` y `npm test --prefix backend`.
- Railway: `DB_NAME=railway`, `FRONTEND_URL=https://neumaticorojo.com`; verificar las variables reales, no copiar automáticamente la configuración local.

## Arquitectura

`server.js` arranca Express y los workers. `app.js` configura seguridad y rutas. `routes/` define los 48 endpoints, `controllers/` contiene la lógica HTTP, `models/` el acceso a datos y `services/` las integraciones Jolpica, OpenF1, Resend y Telegram. `tests/rutas.test.js` documenta el contrato de rutas vigente.

Importaciones administrativas: `POST /api/importar-*` requiere sesión válida y rol de administrador comprobado en MySQL; además se valida Origin/Referer. El panel `/administracion` usa el endpoint protegido `/api/admin/resumen` y permite solicitar una sincronización de clasificaciones mediante la ruta administrativa existente. No expone datos de usuarios individuales. Las tareas automáticas y la sincronización de clasificaciones emplean bloqueos MySQL para coordinar instancias.

## Operación y seguridad

Cookies HttpOnly, revocación de JWT en MySQL, CORS restringido, CSP configurable con `CSP_ENFORCE`, límites por solicitud y caché privada deshabilitada en rutas de cuenta. Las alertas administrativas son distintas de los recordatorios: `ALERTAS_ADMIN_HABILITADAS=true`, `ALERTAS_ADMIN_CORREO` y las variables existentes `RESEND_API_KEY` y `RESEND_FROM`.

Después de aplicar `sql/migraciones/005_cierre_auditoria.sql`, se pueden habilitar `PERSISTENCIA_OPERATIVA_MYSQL=true` (historial operativo sin IP ni email y fecha de escritura por temporada) y `LIMITES_MYSQL=true` (contadores compartidos). Las flags se dejan desactivadas por defecto; probar en local antes de producción. Los identificadores de los limitadores se almacenan como HMAC, no como IP/usuario en texto plano. El almacenamiento operativo es de mejor esfuerzo y conserva aproximadamente 30 días; los eventos no guardados durante fallos de BD no se reconstruyen. El envío de alertas mantiene su intervalo por instancia. El limitador compartido falla cerrado si la base no está disponible. Todas las réplicas deben compartir el mismo JWT_SECRET y configuración.

Revisar `TRUST_PROXY_HOPS` y el comportamiento de `X-Real-IP` en Railway/Cloudflare antes de modificar la confianza de proxy. El valor predeterminado no es una garantía de que los encabezados entrantes sean confiables. La cuenta de aplicación no debería tener permisos DDL, GRANT o acceso a otras bases.

## Base de datos y despliegue

Consultar `sql/migraciones/README.md`. Antes de migrar, exportar un respaldo completo de la base y verificarlo en una base aislada. No subir dumps ni `.env` al repositorio. Railway despliega desde `main`; validar antes los cambios en `beta` y GitHub Actions. La fecha de sincronización significa última escritura exitosa en MySQL, no fecha oficial de publicación.
