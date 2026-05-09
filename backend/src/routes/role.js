const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const rbac = require("../middlewares/rbac");
const ctrl = require("../controllers/roleController");

router.get("/", auth, ctrl.list);

router.post(
  "/",
  auth,
  rbac(["Administrador"], "No tienes permisos de Administrador"),
  ctrl.create
);

router.put(
  "/:id",
  auth,
  rbac(["Administrador"], "No tienes permisos de Administrador"),
  ctrl.update
);

router.delete(
  "/:id",
  auth,
  rbac(["Administrador"], "No tienes permisos de Administrador"),
  ctrl.remove
);

module.exports = router;
