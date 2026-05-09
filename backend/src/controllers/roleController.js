const pool = require("../config/db");
const { logAudit } = require("../utils/audit");

exports.list = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, nombre, descripcion, fecha_creacion FROM rol ORDER BY id`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al listar roles" });
  }
};

exports.create = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;
    if (!nombre) {
      return res.status(400).json({ message: "El nombre es obligatorio" });
    }

    await pool.query(
      `INSERT INTO rol (nombre, descripcion) VALUES (?, ?)`,
      [nombre, descripcion || null]
    );
    await logAudit(req.user.id, "CREATE", "rol", { nombre });

    res.status(201).json({ message: "Rol creado" });
  } catch (e) {
    if (e.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ message: "Ya existe un rol con ese nombre" });
    }
    console.error(e);
    res.status(500).json({ message: "Error al crear rol" });
  }
};

exports.update = async (req, res) => {
  try {
    const { nombre, descripcion } = req.body;

    const [exist] = await pool.query(`SELECT nombre, descripcion FROM rol WHERE id = ?`, [
      req.params.id
    ]);

    if (!exist.length) {
      return res.status(404).json({ message: "Rol no encontrado" });
    }

    await pool.query(
      `UPDATE rol SET nombre = ?, descripcion = ? WHERE id = ?`,
      [
        nombre != null ? nombre : exist[0].nombre,
        descripcion !== undefined ? descripcion : exist[0].descripcion,
        req.params.id
      ]
    );

    await logAudit(req.user.id, "UPDATE", `rol#${req.params.id}`, req.body);
    res.json({ message: "Rol actualizado" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al actualizar rol" });
  }
};

exports.remove = async (req, res) => {
  try {
    const [use] = await pool.query(
      `SELECT COUNT(*) AS c FROM usuario_rol WHERE rol_id = ?`,
      [req.params.id]
    );
    if (use[0].c > 0) {
      return res.status(400).json({
        message:
          "No se puede eliminar el rol porque hay usuarios con este rol asignado"
      });
    }

    const [r] = await pool.query(`DELETE FROM rol WHERE id = ?`, [
      req.params.id
    ]);
    if (r.affectedRows === 0) {
      return res.status(404).json({ message: "Rol no encontrado" });
    }

    await logAudit(req.user.id, "DELETE", `rol#${req.params.id}`, {});
    res.json({ message: "Rol eliminado" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al eliminar rol" });
  }
};
