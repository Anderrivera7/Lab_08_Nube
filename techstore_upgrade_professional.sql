-- =============================================================================
-- TechStore — Mejora profesional tras importar techstore.sql (MariaDB/MySQL)
-- Ejecutar: mysql -u root techstore < techstore_upgrade_professional.sql
-- Si alguna línea falla por "Duplicate column/key", cómela manualmente desde phpMyAdmin.
-- =============================================================================

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS tiendas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT IGNORE INTO tiendas (id, nombre) VALUES
  (1, 'Lima Centro'),
  (2, 'Arequipa'),
  (3, 'Cusco');

ALTER TABLE usuarios ADD COLUMN login_intentos_fallidos INT NOT NULL DEFAULT 0;
ALTER TABLE usuarios ADD COLUMN bloqueado_hasta DATETIME NULL DEFAULT NULL;
ALTER TABLE usuarios ADD COLUMN mfa_intentos_actual INT NOT NULL DEFAULT 0;

UPDATE usuarios SET tienda_id = 1 WHERE tienda_id IS NULL;

UPDATE product SET tienda_id = 1 WHERE tienda_id IS NULL;

CREATE TABLE IF NOT EXISTS auditoria (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NULL,
  accion VARCHAR(40) NOT NULL,
  entidad VARCHAR(80) NOT NULL,
  detalle TEXT NULL,
  fecha_creacion TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT auditoria_ibfk_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

DELETE ur1 FROM usuario_rol ur1
INNER JOIN usuario_rol ur2
  ON ur1.usuario_id = ur2.usuario_id AND ur1.id > ur2.id;

ALTER TABLE usuario_rol ADD UNIQUE KEY uk_usuario_single (usuario_id);

ALTER TABLE product ADD INDEX idx_product_tienda (tienda_id);

-- Opcional FK tienda-producto (comentado si hay conflicto con datos existentes)
-- ALTER TABLE product ADD CONSTRAINT product_tienda_fk FOREIGN KEY (tienda_id) REFERENCES tiendas (id);

UPDATE rol SET nombre = 'Administrador', descripcion = 'Acceso total al sistema'
WHERE nombre = 'Admin';

-- Ejecutar: node backend/scripts/setDevPassword.js
-- para bcrypt en admin@tech.com (véase mensaje del script).
