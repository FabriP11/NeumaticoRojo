-- Ejecutar en MySQL Workbench conectado como root a la BD de Railway.
-- Seleccioná la base correcta antes de ejecutar. NO borra datos ni tablas.
USE railway;

CREATE TABLE IF NOT EXISTS pruebas_correo (
  id_usuario INT NOT NULL PRIMARY KEY,
  ultimo_intento DATETIME NULL DEFAULT NULL,
  ultimo_envio DATETIME NULL DEFAULT NULL,
  fecha_utc DATE NULL DEFAULT NULL,
  intentos_dia TINYINT UNSIGNED NOT NULL DEFAULT 0,
  ultimo_error VARCHAR(400) NULL DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- El usuario de la aplicación nr_app ya debe tener SELECT/INSERT/UPDATE
-- sobre railway.* como en la comprobación de permisos anterior.
