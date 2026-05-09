-- TechStore — MySQL. Crear BD: CREATE DATABASE techstore CHARACTER SET utf8mb4;
-- mysql -u root techstore < schema.sql
--
-- Credenciales seed (solo laboratorio): admin@techstore.com Admin123!
-- gerente_lima@techstore.com Gerente123! (MFA TOTP: iniciar código en Google Authenticator con secreto Base32 JBSWY3DPEHPK3PXP)
-- empleado@techstore.com Empleado123! ; auditor@techstore.com Auditor123!

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS tiendas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS rol (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL UNIQUE,
  descripcion VARCHAR(255),
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS usuarios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(190) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  nombre_completo VARCHAR(160) NOT NULL,
  tienda_id INT NOT NULL,
  mfa_habilitado TINYINT(1) NOT NULL DEFAULT 0,
  mfa_secret VARCHAR(64) NULL,
  activo TINYINT(1) NOT NULL DEFAULT 1,
  login_intentos_fallidos INT NOT NULL DEFAULT 0,
  bloqueado_hasta DATETIME NULL,
  mfa_intentos_actual INT NOT NULL DEFAULT 0,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tienda_id) REFERENCES tiendas(id)
);

CREATE TABLE IF NOT EXISTS usuario_rol (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NOT NULL,
  rol_id INT NOT NULL,
  asignado_por INT NULL,
  fecha_asignacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_usuario (usuario_id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
  FOREIGN KEY (rol_id) REFERENCES rol(id),
  FOREIGN KEY (asignado_por) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS product (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(200) NOT NULL,
  descripcion TEXT,
  precio DECIMAL(12, 2) NOT NULL DEFAULT 0,
  stock INT NOT NULL DEFAULT 0,
  categoria VARCHAR(100),
  tienda_id INT NOT NULL,
  es_premium TINYINT(1) NOT NULL DEFAULT 0,
  creado_por INT NULL,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  fecha_actualizacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (tienda_id) REFERENCES tiendas(id),
  FOREIGN KEY (creado_por) REFERENCES usuarios(id)
);

CREATE TABLE IF NOT EXISTS auditoria (
  id INT AUTO_INCREMENT PRIMARY KEY,
  usuario_id INT NULL,
  accion VARCHAR(40) NOT NULL,
  entidad VARCHAR(80) NOT NULL,
  detalle TEXT,
  fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
);

INSERT IGNORE INTO tiendas (id, nombre) VALUES
  (1, 'Lima'),
  (2, 'Arequipa'),
  (3, 'Cusco');

INSERT IGNORE INTO rol (id, nombre, descripcion) VALUES
  (1, 'Administrador', 'Gestión global del sistema'),
  (2, 'Gerente', 'Gestión de su tienda'),
  (3, 'Empleado', 'Ventas y stock'),
  (4, 'Auditor', 'Solo lectura');

-- Seeds (contraseñas en comentarios). MFA gerente Lima: secreto Base32 ejemplo estándar (Google Authenticator manual).
INSERT INTO usuarios (email, password, nombre_completo, tienda_id, mfa_habilitado, mfa_secret)
SELECT 'admin@techstore.com',
  '$2b$10$bGNPt0M085HKuuLonP8/o.3UqsCG62Re17rOU6mOhFdPB0ION8kr6',
  'Administrador Principal', 1, 0, NULL
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM usuarios WHERE email = 'admin@techstore.com');

INSERT INTO usuarios (email, password, nombre_completo, tienda_id, mfa_habilitado, mfa_secret)
SELECT 'gerente_lima@techstore.com',
  '$2b$10$I68E/YdKwzIbNa1AVweviOjT2FQrK7BUso48b7djQCTsCwtDcLchu',
  'Gerente Lima', 1, 1, 'JBSWY3DPEHPK3PXP'
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM usuarios WHERE email = 'gerente_lima@techstore.com');

INSERT INTO usuarios (email, password, nombre_completo, tienda_id, mfa_habilitado)
SELECT 'empleado@techstore.com',
  '$2b$10$gQvinRukizhHEyy.ADvuJu2XxGOnLNdua7ewoNidZqKjT9zC9KsMO',
  'Empleado Ventas Lima', 1, 0
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM usuarios WHERE email = 'empleado@techstore.com');

INSERT INTO usuarios (email, password, nombre_completo, tienda_id, mfa_habilitado)
SELECT 'auditor@techstore.com',
  '$2b$10$oSTvuuIDa1e9bcqqPHGRp.FyOdJhnISYUZ9ygNprQRkjpIGDtM57a',
  'Auditor Interno', 1, 0
FROM DUAL WHERE NOT EXISTS (SELECT 1 FROM usuarios WHERE email = 'auditor@techstore.com');

INSERT INTO usuario_rol (usuario_id, rol_id, asignado_por)
SELECT u.id, 1, u.id FROM usuarios u WHERE u.email = 'admin@techstore.com'
AND NOT EXISTS (SELECT 1 FROM usuario_rol ur WHERE ur.usuario_id = u.id);

INSERT INTO usuario_rol (usuario_id, rol_id, asignado_por)
SELECT u.id, 2, (SELECT id FROM usuarios WHERE email = 'admin@techstore.com' LIMIT 1)
FROM usuarios u WHERE u.email = 'gerente_lima@techstore.com'
AND NOT EXISTS (SELECT 1 FROM usuario_rol WHERE usuario_id = u.id);

INSERT INTO usuario_rol (usuario_id, rol_id, asignado_por)
SELECT u.id, 3, (SELECT id FROM usuarios WHERE email = 'admin@techstore.com' LIMIT 1)
FROM usuarios u WHERE u.email = 'empleado@techstore.com'
AND NOT EXISTS (SELECT 1 FROM usuario_rol WHERE usuario_id = u.id);

INSERT INTO usuario_rol (usuario_id, rol_id, asignado_por)
SELECT u.id, 4, (SELECT id FROM usuarios WHERE email = 'admin@techstore.com' LIMIT 1)
FROM usuarios u WHERE u.email = 'auditor@techstore.com'
AND NOT EXISTS (SELECT 1 FROM usuario_rol WHERE usuario_id = u.id);

INSERT INTO product (nombre, descripcion, precio, stock, categoria, tienda_id, es_premium, creado_por)
SELECT 'Laptop HP', 'Equipo Lima', 3500.00, 15, 'Laptops', 1, 1, u.id
FROM usuarios u WHERE u.email = 'admin@techstore.com'
AND NOT EXISTS (SELECT 1 FROM product WHERE nombre = 'Laptop HP' AND tienda_id = 1);

INSERT INTO product (nombre, descripcion, precio, stock, categoria, tienda_id, es_premium, creado_por)
SELECT 'Mouse Logitech', 'Mouse estándar', 45.90, 100, 'Periféricos', 1, 0, u.id
FROM usuarios u WHERE u.email = 'admin@techstore.com'
AND NOT EXISTS (SELECT 1 FROM product WHERE nombre = 'Mouse Logitech' AND tienda_id = 1);
