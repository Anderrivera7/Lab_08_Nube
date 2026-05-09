const express = require("express");
const router = express.Router();

const auth = require("../middlewares/auth");
const rbac = require("../middlewares/rbac");
const ctrl = require("../controllers/userController");

router.get(
  "/",
  auth,
  rbac(["Administrador", "Auditor"]),
  ctrl.list
);

router.post(
  "/",
  auth,
  rbac(["Administrador"]),
  ctrl.create
);

router.put(
  "/:id",
  auth,
  rbac(["Administrador"]),
  ctrl.update
);

router.delete(
  "/:id",
  auth,
  rbac(["Administrador"]),
  ctrl.remove
);

module.exports = router;
