const pool = require("../config/db");
const { evaluateProductPolicy } = require("../utils/policy-engine");
const { logAudit } = require("../utils/audit");

exports.list = async (req, res) => {
  try {
    const decision = evaluateProductPolicy({
      rol: req.user.rol,
      userTiendaId: req.user.tienda_id,
      operation: "SELECT"
    });

    if (!decision.allowed) {
      return res.status(403).json({ message: decision.message });
    }

    let sql = `
      SELECT p.*, t.nombre AS tienda_nombre 
      FROM product p 
      LEFT JOIN tiendas t ON p.tienda_id = t.id
    `;
    const params = [];

    if (decision.filter?.tienda_id != null) {
      sql += " WHERE p.tienda_id = ?";
      params.push(decision.filter.tienda_id);
    }

    const [rows] = await pool.query(sql, params);

    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al listar productos" });
  }
};

exports.create = async (req, res) => {
  try {
    const body = {
      nombre: req.body.nombre,
      descripcion: req.body.descripcion,
      precio: req.body.precio,
      stock: req.body.stock,
      categoria: req.body.categoria,
      tienda_id:
        req.body.tienda_id != null
          ? Number(req.body.tienda_id)
          : (req.user.tienda_id || 1),
      es_premium: req.body.es_premium ? 1 : 0
    };

    const decision = evaluateProductPolicy({
      rol: req.user.rol,
      userTiendaId: req.user.tienda_id,
      operation: "INSERT",
      body
    });

    if (!decision.allowed) {
      return res.status(403).json({ message: decision.message });
    }

    await pool.query(
      `
      INSERT INTO product (
        nombre, descripcion, precio, stock, categoria,
        tienda_id, es_premium, creado_por
      ) VALUES (?,?,?,?,?,?,?,?)
      `,
      [
        body.nombre,
        body.descripcion,
        body.precio,
        body.stock,
        body.categoria,
        body.tienda_id,
        body.es_premium,
        req.user.id
      ]
    );

    await logAudit(req.user.id, "INSERT", "producto", body);
    res.status(201).json({ message: "Producto creado" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al crear producto" });
  }
};

exports.update = async (req, res) => {
  try {
    const id = req.params.id;

    let bodyParaPolitica =
      req.user.rol === "Empleado"
        ? { stock: req.body.stock }
        : req.body;

    const [rows] = await pool.query(`SELECT * FROM product WHERE id = ?`, [id]);
    const product = rows[0];

    const decision = evaluateProductPolicy({
      rol: req.user.rol,
      userTiendaId: req.user.tienda_id,
      operation: "UPDATE",
      product,
      body: bodyParaPolitica
    });

    if (!decision.allowed) {
      return res
        .status(product ? 403 : 404)
        .json({ message: decision.message || "Producto no encontrado" });
    }

    if (decision.fields === "stock") {
      await pool.query(
        `UPDATE product SET stock = ? WHERE id = ?`,
        [req.body.stock, id]
      );
    } else if (decision.fields === "gerente") {
      await pool.query(
        `
        UPDATE product SET
          nombre = ?,
          descripcion = ?,
          precio = ?,
          stock = ?,
          es_premium = ?
        WHERE id = ?
        `,
        [
          req.body.nombre,
          req.body.descripcion,
          req.body.precio,
          req.body.stock,
          req.body.es_premium ? 1 : 0,
          id
        ]
      );
    } else if (decision.fields === "all") {
      await pool.query(
        `
        UPDATE product SET
          nombre = ?,
          descripcion = ?,
          precio = ?,
          stock = ?,
          categoria = ?,
          tienda_id = ?,
          es_premium = ?
        WHERE id = ?
        `,
        [
          req.body.nombre,
          req.body.descripcion,
          req.body.precio,
          req.body.stock,
          req.body.categoria,
          req.body.tienda_id || product.tienda_id || req.user.tienda_id || 1,
          req.body.es_premium ? 1 : 0,
          id
        ]
      );
    }

    await logAudit(req.user.id, "UPDATE", `producto#${id}`, req.body);
    res.json({ message: "Producto actualizado" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al actualizar" });
  }
};

exports.remove = async (req, res) => {
  try {
    const id = req.params.id;
    const [rows] = await pool.query(`SELECT * FROM product WHERE id = ?`, [id]);
    const product = rows[0];

    const decision = evaluateProductPolicy({
      rol: req.user.rol,
      userTiendaId: req.user.tienda_id,
      operation: "DELETE",
      product
    });

    if (!decision.allowed) {
      return res
        .status(product ? 403 : 404)
        .json({ message: decision.message || "Producto no encontrado" });
    }

    await pool.query(`DELETE FROM product WHERE id = ?`, [id]);
    await logAudit(req.user.id, "DELETE", `producto#${id}`, { id });

    res.json({ message: "Producto eliminado" });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al eliminar" });
  }
};
