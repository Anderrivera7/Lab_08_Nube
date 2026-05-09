/**
 * Tras migrar BD: establece contraseña segura en bcrypt para admin@tech.com (volcado phpMyAdmin típico).
 * Uso (desde carpeta backend): node scripts/setDevPassword.js
 */
require("dotenv").config({ path: require("path").join(__dirname, "..", ".env") });
const bcrypt = require("bcrypt");
const mysql = require("mysql2/promise");

const EMAIL = process.argv[2] || "admin@tech.com";
const PASSWORD = process.argv[3] || "AdminTech2026!";

async function main() {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "techstore"
  });

  const hash = await bcrypt.hash(PASSWORD, 10);

  await conn.execute(
    "UPDATE usuarios SET password = ? WHERE email = ?",
    [hash, EMAIL]
  );

  console.log(`Contraseña actualizada (bcrypt) para ${EMAIL}`);
  console.log(`Nueva contraseña de trabajo: ${PASSWORD}`);
  console.log("Cumpla política del laboratorio si la cambia.");

  await conn.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
