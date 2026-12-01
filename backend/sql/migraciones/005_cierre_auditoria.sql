-- 005: ejecutar en la BD seleccionada (neumaticorojo local, railway producción).
-- Confirmar SELECT DATABASE(); respaldo previo. MySQL 8 / InnoDB.
-- Solo agrega tablas; no cambia datos históricos ni activa funciones automáticamente.
CREATE TABLE IF NOT EXISTS sincronizaciones_clasificaciones (
  anio SMALLINT UNSIGNED NOT NULL PRIMARY KEY,
  actualizado_ms BIGINT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS incidencias_operativas (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  tipo VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  momento_ms BIGINT UNSIGNED NOT NULL,
  KEY idx_incidencias_momento (momento_ms)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS limites_solicitudes (
  ambito VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  clave_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  cantidad INT UNSIGNED NOT NULL,
  expira_ms BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (ambito, clave_hash),
  KEY idx_limites_expira (expira_ms)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
