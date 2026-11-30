# Verificaciones obligatorias — Etapa B

La revisión del código no reemplaza las pruebas con Railway, Cloudflare ni MySQL.

## 1. Proxy y limitadores

- Confirmar que `NODE_ENV=production` y que Railway usa `main` para el dominio público.
- Revisar el valor real de `TRUST_PROXY_HOPS` en Railway. **No aumentar ni usar `true` sin verificar los saltos**.
- En un entorno autorizado, comprobar que los límites de login (10 fallos/15 min) y registro (12/h) funcionan desde dos redes con IP distintas. No probar en masa contra usuarios reales.
- Si se usa más de una réplica de servidor, los límites en memoria deben migrarse a un almacén compartido.
- No confiar en cabeceras de IP suministradas por navegadores como si siempre fueran fiables; revisar el recorrido Railway/Cloudflare.

## 2. CSP y HTTP

En PowerShell:

```powershell
curl.exe -I https://neumaticorojo.com
```

Revisar `Content-Security-Policy-Report-Only`, `Strict-Transport-Security`, `X-Content-Type-Options`, `Referrer-Policy` y `X-Frame-Options`.

- Mantener CSP en modo reporte (`CSP_ENFORCE` sin activar) hasta revisar los avisos reales.
- No activar HSTS `includeSubDomains` sin verificar cada subdominio HTTPS.
- Repetir pruebas en modo claro y oscuro, móvil y PC antes de imponer CSP.

## 3. Cuenta y privacidad

- La nueva ruta `DELETE /api/mi-cuenta` exige JWT activo, Origin/Referer permitido, contraseña actual y confirmación `ELIMINAR`.
- Probar **exclusivamente con una cuenta de prueba** en la base local `neumaticorojo`.
- Verificar eliminación de favoritos, sesiones y registros de notificaciones. Revisar tablas adicionales y claves foráneas reales con `SHOW CREATE TABLE` antes de publicar.
- Revisar, antes de activar la función en producción, todas las claves foráneas hacia `usuarios`:

```sql
SELECT TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = DATABASE()
  AND REFERENCED_TABLE_NAME = 'usuarios';
```

- Confirmar que `nr_app` tiene permisos `DELETE` solo sobre las tablas necesarias (sin otorgar privilegios globales).
- Verificar que la cuenta no pueda iniciar sesión después de la eliminación.
- La información de privacidad debe revisarse con las prácticas reales de retención y un canal de contacto verificable. **No supone certificación legal**.

## 4. Sincronización de clasificaciones

- `GET /api/tablas-inicio` es solo lectura.
- En producción se inicia un worker que actualiza clasificaciones cada 15 minutos; se deshabilita con `SINCRONIZAR_CLASIFICACIONES=false`.
- **Una sola réplica debe ejecutar este worker.** Si se escala a más réplicas, apagarlo en las web adicionales y programar un worker único.
- Comprobar que las tablas se actualicen tras una carrera y que sigan mostrando los últimos datos si falla Jolpica.
- En desarrollo, ejecutar importación de manera explícita; el worker no se inicia automáticamente fuera de producción.

## 5. Backups y GitHub Actions

- Hacer un respaldo de `railway` y restaurarlo en una base **de prueba** distinta antes de considerar completada la auditoría.
- Confirmar en GitHub → Actions que tests, lint y build pasan en `beta` y `main`.
- El lint mostraba 24 advertencias en la ejecución anterior: las que sigan presentes deben analizarse con su salida completa. `0 errors` no significa `0 warnings`.
