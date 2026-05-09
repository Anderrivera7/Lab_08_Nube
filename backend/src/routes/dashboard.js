const express = require("express");
const router = express.Router();
const pool = require("../config/db");
const auth = require("../middlewares/auth");

router.get("/", auth, async (req, res) => {
  try {
    const [[users]] =
      await pool.query("SELECT COUNT(*) AS total FROM usuarios");

    const [[products]] =
      await pool.query("SELECT COUNT(*) AS total FROM product");

    const [[roles]] =
      await pool.query("SELECT COUNT(*) AS total FROM rol");

    const [[premium]] =
      await pool.query(
        "SELECT COUNT(*) AS total FROM product WHERE es_premium = 1"
      );

    let categoriasTotal = 0;

    try {
      const [[c]] =
        await pool.query(
          "SELECT COUNT(*) AS total FROM categorias"
        );
      categoriasTotal =
        c.total;
    } catch (_) {
      /* tabla opcional fuera del dump mínimo */
    }

    let pedidosTotal = 0;

    try {
      const [[p]] =
        await pool.query(
          "SELECT COUNT(*) AS total FROM pedidos"
        );
      pedidosTotal =
        p.total;
    } catch (_) {
      /* tabla pedidos opcional */
    }

    let tiendasTotal = 0;

    try {
      const [[t]] =
        await pool.query(
          "SELECT COUNT(*) AS total FROM tiendas"
        );
      tiendasTotal =
        t.total;
    } catch (_) {
      tiendasTotal = 0;
    }

    res.json({
      users: users.total,
      products: products.total,
      roles: roles.total,
      premium: premium.total,
      categorias: categoriasTotal,
      pedidos: pedidosTotal,
      tiendas: tiendasTotal
    });
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error en dashboard" });
  }
});

module.exports = router;
