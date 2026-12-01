-- Ejecutar SOLO en la BD seleccionada: local neumaticorojo o Railway railway.
-- NO contiene USE: revisar SELECT DATABASE() antes de correr.
-- Respaldo previo obligatorio en Railway.
CREATE TABLE IF NOT EXISTS recuperacion_contrasenas (
  id_usuario INT NOT NULL,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expira_unix BIGINT UNSIGNED NOT NULL,
  creado_unix BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (id_usuario),
  UNIQUE KEY uq_recuperacion_hash (token_hash),
  INDEX idx_recuperacion_expira (expira_unix),
  CONSTRAINT fk_recuperacion_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuarios(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS verificacion_correos (
  id_usuario INT NOT NULL,
  verificado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_usuario),
  CONSTRAINT fk_verificacion_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuarios(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS tokens_verificacion_correos (
  id_usuario INT NOT NULL,
  token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
  expira_unix BIGINT UNSIGNED NOT NULL,
  creado_unix BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (id_usuario),
  UNIQUE KEY uq_verificacion_hash (token_hash),
  INDEX idx_verificacion_expira (expira_unix),
  CONSTRAINT fk_token_verificacion_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuarios(id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
