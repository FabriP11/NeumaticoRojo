-- COMPROBACIÓN ÚNICAMENTE DE LECTURA: válida en local y Railway.
-- En Workbench, conectar al esquema correcto y ejecutar el script completo.
-- No ejecuta USE, CREATE, INSERT, UPDATE ni DELETE.
SELECT DATABASE() AS esquema_activo;

-- Deben aparecer las cuatro tablas. Si falta alguna, aún NO publicar.
SELECT tabla_requerida, IF(t.TABLE_NAME IS NULL, 'FALTA', 'OK') AS estado
FROM (
 SELECT 'sesiones_usuarios' AS tabla_requerida UNION ALL
 SELECT 'recuperacion_contrasenas' UNION ALL
 SELECT 'verificacion_correos' UNION ALL
 SELECT 'tokens_verificacion_correos'
) r
LEFT JOIN information_schema.TABLES t
  ON t.TABLE_SCHEMA = DATABASE() AND t.TABLE_NAME = r.tabla_requerida
ORDER BY tabla_requerida;

-- Columnas que necesita la API de seguridad.
SELECT TABLE_NAME, COLUMN_NAME, COLUMN_TYPE, IS_NULLABLE
FROM information_schema.COLUMNS
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('sesiones_usuarios', 'recuperacion_contrasenas',
                     'verificacion_correos', 'tokens_verificacion_correos')
ORDER BY TABLE_NAME, ORDINAL_POSITION;

-- Las 3 FK nuevas deben tener DELETE_RULE = CASCADE.
SELECT rc.TABLE_NAME, rc.CONSTRAINT_NAME, rc.DELETE_RULE
FROM information_schema.REFERENTIAL_CONSTRAINTS rc
WHERE rc.CONSTRAINT_SCHEMA = DATABASE()
  AND rc.TABLE_NAME IN ('recuperacion_contrasenas',
                        'verificacion_correos', 'tokens_verificacion_correos')
ORDER BY rc.TABLE_NAME;

-- Permisos del usuario conectado (sin mostrar contraseñas).
SELECT CURRENT_USER() AS usuario_mysql;
