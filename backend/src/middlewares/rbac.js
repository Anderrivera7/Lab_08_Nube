const {
  matchesRoles
} = require("../utils/roles");

module.exports = (rolesPermitidos, customMessage = null) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "No autenticado" });
  }

  if (!matchesRoles(req.user.rol, rolesPermitidos)) {
    return res.status(403).json({
      message:
        customMessage ||
        `Acceso denegado. Roles autorizados: ${rolesPermitidos.join(", ")}`
    });
  }

  next();
};
