-- Seleccioná la base correcta y verificá SELECT DATABASE() antes de ejecutar.

CREATE TABLE IF NOT EXISTS sesiones_usuarios (
    id_sesion CHAR(36)
        CHARACTER SET ascii
        COLLATE ascii_bin
        NOT NULL,

    id_usuario INT NOT NULL,

    expira_unix BIGINT UNSIGNED NOT NULL,

    creada_en TIMESTAMP NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (id_sesion),

    INDEX idx_sesiones_usuario (id_usuario),

    INDEX idx_sesiones_expira (expira_unix)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4;