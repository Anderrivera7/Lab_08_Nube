const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.get("/", async (_req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, nombre FROM categorias ORDER BY nombre ASC"
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "No se pudieron obtener las categorías" });
  }
});

module.exports = router;
