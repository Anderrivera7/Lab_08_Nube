const jwt = require("jsonwebtoken");

function jwtSecret() {
  return process.env.JWT_SECRET || "cambiar_por_secreto_largo_en_produccion";
}

function extractToken(req) {
  const h = req.headers.authorization;
  if (!h) return null;
  if (h.startsWith("Bearer ")) return h.slice(7).trim();
  return h.trim();
}

module.exports = (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ message: "Token requerido" });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret());

    if (decoded.mfa_pending) {
      return res.status(403).json({
        message: "Complete la verificación MFA para acceder al sistema"
      });
    }

    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ message: "Token inválido o expirado" });
  }
};

module.exports.jwtSecret = jwtSecret;
