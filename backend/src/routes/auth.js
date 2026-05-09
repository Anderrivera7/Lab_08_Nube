const express = require("express");
const router = express.Router();

const auth = require("../middlewares/auth");
const authController = require("../controllers/authController");

router.post("/register", auth, authController.register);
router.post("/login", authController.login);
router.post("/mfa/verify", authController.verifyMfa);

router.post(
  "/mfa/start-setup",
  auth,
  authController.mfaStartSetup
);

router.post(
  "/mfa/confirm-setup",
  auth,
  authController.mfaConfirmSetup
);

module.exports = router;
