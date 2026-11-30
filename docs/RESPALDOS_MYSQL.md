# Respaldos de Neumático Rojo — procedimiento

La base local se llama `neumaticorojo`. La base de Railway se llama `railway`.
No son intercambiables. El proyecto usa credenciales `root` para administrar y `nr_app` para operaciones normales.

## 1. Copia antes de una migración

1. Abrir MySQL Workbench con la conexión que corresponda. Para producción, abrir primero el túnel de Railway y verificar el destino con `SELECT DATABASE();` y `SELECT @@hostname;`.
2. Ir a **Server → Data Export**, elegir la base **railway** (o **neumaticorojo** para local) y marcar **Dump Structure and Data**.
3. Exportar a **Self-Contained File** en una carpeta privada con nombre que incluya fecha y entorno.
4. Confirmar que el archivo existe y tiene contenido. No subir copias de MySQL a GitHub ni al ZIP del proyecto.

## 2. Prueba de restauración

1. Crear una **base local de prueba nueva**, no sobrescribir `railway` ni `neumaticorojo`.
2. Usar **Server → Data Import → Import from Self-Contained File** apuntando al respaldo.
3. Verificar tablas, conteos y al menos las relaciones críticas en la base de prueba.
4. Borrar esa base de prueba únicamente después de confirmar la restauración.

## 3. Antes de producción

- Verificar rama `main` y copia de seguridad.
- Revisar los scripts SQL: algunos antiguos incluyen `USE neumaticorojo;` y no deben ejecutarse sin adaptarlos.
- Registrar fecha, base objetivo, script aplicado y resultado de restauración.
- No aplicar migraciones automáticamente desde GitHub Actions.

**Pendiente operativo:** ejecutar y comprobar una restauración real. Documentar este procedimiento no equivale a un backup probado.
