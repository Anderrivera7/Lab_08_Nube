/**
 * Normalización de nombres de rol (compat dump techstore.sql "Admin" y guía "Administrador").
 */

const ADMIN_ALIASES = new Set(["admin", "administrador"]);

exports.isAdmin = (r) => r && ADMIN_ALIASES.has(r.toLowerCase());

exports.isGerente = (r) => r && r.toLowerCase() === "gerente";

exports.isEmpleado = (r) => r && r.toLowerCase() === "empleado";

exports.isAuditor = (r) => r && r.toLowerCase() === "auditor";

/**
 * Lista de patrones solicitados vs rol real del JWT.
 * Pasa cualquier alias de administrador cuando la lista incluye 'Administrador'.
 */
exports.matchesRoles = (userRol, allowedList) => {
  if (!userRol) return false;
  const normalizedUserRol = userRol.toLowerCase();
  
  return allowedList.some((wanted) => {
    const normalizedWanted = wanted.toLowerCase();
    if (
      normalizedWanted === "administrador" ||
      normalizedWanted === "admin"
    ) {
      return exports.isAdmin(userRol);
    }
    return normalizedUserRol === normalizedWanted;
  });
};
