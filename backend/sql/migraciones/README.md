# Migraciones MySQL

Base local: `neumaticorojo`. Railway: `railway`. Seleccionar la conexión y la base explícitamente; comprobar `SELECT DATABASE();`. Nunca restaurar sobre una base en servicio.

El historial anterior a 005 se conserva en `backend/sql/`: son scripts históricos, no una instalación desde cero. `telegram_migracion.sql` contiene ALTER no repetibles. No ejecutar otra vez los scripts históricos sobre una instalación operativa. Antes de construir una base desde cero, exportar **solo estructura** de la instalación verificada y revisar claves, tipos y versiones; no se incluye un esquema maestro inferido de datos personales.

005: `005_cierre_auditoria.sql` crea tres tablas nuevas con `IF NOT EXISTS`. Ejecutar primero local, probar y después aplicar con respaldo en Railway. No contiene `USE`, DROP, ni modifica tablas existentes. Verificar con `SHOW TABLES` y `SHOW CREATE TABLE`. DDL MySQL realiza commit implícito. Si se desactivan las flags, el código anterior puede seguir usando la base con las tablas adicionales. No borrar las tablas para revertir código.

Registrar en el historial de despliegues cuándo se aplicó cada migración. Las migraciones no se ejecutan automáticamente al iniciar Node. Los permisos de ejecución de la app deben limitarse a lectura/escritura de las tablas necesarias, no DDL.
