const bcrypt = require("bcrypt");

const PASSWORD_REGEX =
  /^(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9]).{8,}$/;

exports.validatePasswordStrength = (password) => {
  if (!PASSWORD_REGEX.test(password)) {
    return {
      ok: false,
      message:
        "La contraseña debe tener al menos 8 caracteres, una mayúscula, un número y un carácter especial"
    };
  }
  return { ok: true };
};

exports.hashPassword = (plain) =>
  bcrypt.hash(plain, 10);

exports.comparePassword = (plain, hash) =>
  bcrypt.compare(plain, hash);

exports.looksLikeBcrypt = (stored) =>
  typeof stored === "string" && /^\$2[aby]\$/i.test(stored);

exports.verifyStoredPassword = async (plain, stored) => {
  if (exports.looksLikeBcrypt(stored)) {
    return exports.comparePassword(plain, stored);
  }
  return plain === stored;
};
