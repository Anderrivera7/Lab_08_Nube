const pool = require("../config/db");
const {
  validatePasswordStrength,
  hashPassword
} = require("../utils/password");
const { logAudit } = require("../utils/audit");

exports.list = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `
      SELECT
        u.id,
        u.email,
        u.nombre_completo,
        u.tienda_id,
        t.nombre AS tienda_nombre,
        ur.rol_id AS rol_id,
        r.nombre AS rol
      FROM usuarios u
      JOIN usuario_rol ur ON u.id = ur.usuario_id
      JOIN rol r ON ur.rol_id = r.id
      LEFT JOIN tiendas t ON u.tienda_id = t.id
      `
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al listar usuarios" });
  }
};

exports.create = async (req, res) => {
  try {
    const {
      nombre_completo,
      email,
      password,
      rol_id,
      tienda_id
    } = req.body;

    if (!nombre_completo || !email || !password || !rol_id || !tienda_id) {
      return res.status(400).json({
        message:
          "Nombre completo, email, contraseña, rol y tienda son obligatorios"
      });
    }

    const chk = validatePasswordStrength(password);
    if (!chk.ok) {
      return res.status(400).json({ message: chk.message });
    }

    const [dup] = await pool.query(
      `SELECT id FROM usuarios WHERE email = ?`,
      [email]
    );
    if (dup.length) {
      return res.status(409).json({ message: "El email ya existe" });
    }

    const hash = await hashPassword(password);

    const [ins] = await pool.query(
      `
      INSERT INTO usuarios (email, password, nombre_completo, tienda_id)
      VALUES (?, ?, ?, ?)
      `,
      [email, hash, nombre_completo, tienda_id]
    );

    const uid = ins.insertId;

    await pool.query(
      `
      INSERT INTO usuario_rol (usuario_id, rol_id, asignado_por)
      VALUES (?, ?, ?)
      `,
      [uid, rol_id, req.user.id]
    );

    await logAudit(req.user.id, "CREATE", `usuario#${uid}`, { email });

    res.status(201).json({ message: "Usuario creado", id: uid });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al crear usuario" });
  }
};

exports.update = async (req, res) => {
  try {
    const id = Number(req.params.id);

    const { nombre_completo, email, rol_id, tienda_id, password } = req.body;

    if (password) {
      const chk = validatePasswordStrength(password);

      if (!chk.ok) {
        return res.status(400).json({ message: chk.message });
      }

      const hash = await hashPassword(password);

      await pool.query(
        `UPDATE usuarios SET password = ?, nombre_completo = ?, email = ?, tienda_id = ? WHERE id = ?`,
        [hash, nombre_completo, email, tienda_id, id]
      );
    } else {
      await pool.query(
        `UPDATE usuarios SET nombre_completo = ?, email = ?, tienda_id = ? WHERE id = ?`,
        [nombre_completo, email, tienda_id, id]
      );
    }

    if (rol_id) {
      await pool.query(
        `UPDATE usuario_rol SET rol_id = ?, asignado_por = ? WHERE usuario_id = ?`,
        [rol_id, req.user.id, id]
      );
    }

    await logAudit(req.user.id, "UPDATE", `usuario#${id}`, { email, rol_id });

    res.json({ message: "Usuario actualizado" });

  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al actualizar usuario" });
  }
};

exports.remove = async (req, res) => {
  try {
    const id = req.params.id;
    await pool.query(`DELETE FROM usuario_rol WHERE usuario_id = ?`, [id]);
    const [r] = await pool.query(`DELETE FROM usuarios WHERE id = ?`, [id]);
    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }
    await logAudit(req.user.id, "DELETE", `usuario#${id}`, {});
    res.json({ message: "Usuario eliminado" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al eliminar usuario" });
  }
};
