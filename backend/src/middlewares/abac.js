/**
 * Punto único ABAC para productos: `evaluateProductPolicy` (utils/policy-engine.js)
 * es invocado desde controllers/productController.
 */
const { evaluateProductPolicy } = require("../utils/policy-engine");

module.exports = {
  evaluateProductPolicy
};
