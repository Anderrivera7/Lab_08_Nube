const express = require("express");
const router = express.Router();
const pool = require("../config/db");

router.get("/", async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT id, nombre FROM tiendas ORDER BY id`
    );
    res.json(rows);
  } catch (e) {
    console.error(e);
    res.status(500).json({ message: "Error al obtener tiendas" });
  }
});

module.exports = router;
