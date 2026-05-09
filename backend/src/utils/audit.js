const pool = require("../config/db");

exports.logAudit = async (usuarioId, accion, entidad, detalle) => {
  try {
    await pool.query(
      "INSERT INTO auditoria (usuario_id, accion, entidad, detalle) VALUES (?, ?, ?, ?)",
      [usuarioId, accion, entidad, typeof detalle === "string" ? detalle : JSON.stringify(detalle)]
    );
  } catch (_) {
    // no bloquear flujo principal
  }
};
