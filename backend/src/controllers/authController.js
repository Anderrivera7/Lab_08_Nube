const jwt = require("jsonwebtoken");
const pool = require("../config/db");
const nodemailer = require("nodemailer");
const {
  validatePasswordStrength,
  hashPassword,
  verifyStoredPassword
} = require("../utils/password");
const { jwtSecret } = require("../middlewares/auth");

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const MAX_LOGIN_FAIL = 5;
const LOGIN_LOCK_MINUTES = 30;
const MFA_MAX_TRIES = 3;
const MFA_TEMP_MINUTES = 5;

async function usuarioConRol(email) {
  const [rows] = await pool.query(
    `
    SELECT 
      u.id, 
      u.email, 
      u.password, 
      u.nombre_completo,
      u.tienda_id, 
      u.activo, 
      u.mfa_habilitado, 
      u.login_intentos_fallidos,
      u.bloqueado_hasta,
      r.nombre AS rol
    FROM usuarios u
    JOIN usuario_rol ur ON u.id = ur.usuario_id
    JOIN rol r ON r.id = ur.rol_id
    WHERE u.email = ?
    LIMIT 1
    `,
    [email]
  );
  return rows[0];
}

function tokenCompleto(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      rol: user.rol,
      tienda_id: user.tienda_id
    },
    jwtSecret(),
    { expiresIn: "8h" }
  );
}

function tokenMfaPendiente(user) {
  return jwt.sign(
    {
      id: user.id,
      email: user.email,
      rol: user.rol,
      tienda_id: user.tienda_id,
      mfa_pending: true
    },
    jwtSecret(),
    { expiresIn: `${MFA_TEMP_MINUTES}m` }
  );
}

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email y contraseña requeridos" });
    }

    const user = await usuarioConRol(email);

    if (!user) {
      return res.status(401).json({ message: "Credenciales incorrectas" });
    }

    if (!user.activo) {
      return res.status(403).json({ message: "Usuario inactivo" });
    }

    if (user.bloqueado_hasta && new Date(user.bloqueado_hasta) > new Date()) {
      return res.status(403).json({ 
        message: `Cuenta bloqueada. Intente de nuevo después de ${new Date(user.bloqueado_hasta).toLocaleString()}` 
      });
    }

    const passOk = await verifyStoredPassword(password, user.password);

    if (!passOk) {
      const newFailures = (user.login_intentos_fallidos || 0) + 1;
      let lockUntil = null;
      if (newFailures >= MAX_LOGIN_FAIL) {
        lockUntil = new Date(Date.now() + LOGIN_LOCK_MINUTES * 60000);
      }

      await pool.query(
        `UPDATE usuarios SET login_intentos_fallidos = ?, bloqueado_hasta = ? WHERE id = ?`,
        [newFailures, lockUntil, user.id]
      );

      return res.status(401).json({ 
        message: "Credenciales incorrectas",
        intentos_restantes: Math.max(0, MAX_LOGIN_FAIL - newFailures)
      });
    }

    await pool.query(
      `UPDATE usuarios SET login_intentos_fallidos = 0, bloqueado_hasta = NULL, mfa_intentos_actual = 0 WHERE id = ?`,
      [user.id]
    );

    const mfaCode = Math.floor(100000 + Math.random() * 900000).toString();
    await pool.query(
      `UPDATE usuarios SET mfa_codigo = ? WHERE id = ?`,
      [mfaCode, user.id]
    );

    try {
      await transporter.sendMail({
        from: `"TechStore Security" <${process.env.EMAIL_USER}>`,
        to: user.email,
        subject: "Tu código de acceso TechStore",
        text: `Tu código de verificación es: ${mfaCode}. Válido por 5 minutos.`,
        html: `<p>Tu código de verificación es: <b>${mfaCode}</b></p><p>Válido por 5 minutos.</p>`
      });
      console.log(`[MFA] Código enviado exitosamente a ${user.email}`);
    } catch (mailError) {
      console.error("Error al enviar el correo:", mailError);
      console.log(`[MFA SIMULATION] Enviando código ${mfaCode} al email ${user.email}`);
    }

    res.json({
      message: "Credenciales correctas. Se ha enviado un código MFA a su correo.",
      mfaRequired: true,
      tempToken: tokenMfaPendiente(user)
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error en el login" });
  }
};

exports.verifyMfa = async (req, res) => {
  try {
    const { code, tempToken } = req.body;
    const headerToken = req.headers.authorization?.split(" ")[1];
    const token = headerToken || tempToken;

    if (!token || !code) {
      return res.status(400).json({ message: "Token y código MFA requeridos" });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, jwtSecret());
    } catch (e) {
      return res.status(401).json({ message: "Token inválido o expirado" });
    }

    if (!decoded.mfa_pending) {
      return res.status(400).json({ message: "MFA no requerido para este token" });
    }

    const [rows] = await pool.query(
      "SELECT id, mfa_codigo, mfa_intentos_actual, email, tienda_id FROM usuarios WHERE id = ?",
      [decoded.id]
    );
    const user = rows[0];

    if (!user || !user.mfa_codigo) {
      return res.status(400).json({ message: "No hay proceso MFA activo" });
    }

    if (user.mfa_codigo !== code) {
      const newMfaAttempts = user.mfa_intentos_actual + 1;
      
      if (newMfaAttempts >= MFA_MAX_TRIES) {
        await pool.query(
          "UPDATE usuarios SET mfa_codigo = NULL, mfa_intentos_actual = 0 WHERE id = ?",
          [user.id]
        );
        return res.status(403).json({ message: "Máximo de intentos MFA alcanzado. Inicie sesión de nuevo." });
      }

      await pool.query(
        "UPDATE usuarios SET mfa_intentos_actual = ? WHERE id = ?",
        [newMfaAttempts, user.id]
      );

      return res.status(401).json({ 
        message: "Código MFA incorrecto", 
        intentos_restantes: MFA_MAX_TRIES - newMfaAttempts 
      });
    }

    await pool.query(
      "UPDATE usuarios SET mfa_codigo = NULL, mfa_intentos_actual = 0 WHERE id = ?",
      [user.id]
    );

    const fullUser = await usuarioConRol(user.email);

    res.json({
      message: "MFA verificado correctamente",
      token: tokenCompleto(fullUser),
      user: {
        id: fullUser.id,
        email: fullUser.email,
        nombre_completo: fullUser.nombre_completo,
        rol: fullUser.rol,
        tienda_id: fullUser.tienda_id
      }
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al verificar MFA" });
  }
};

exports.register = async (req, res) => {
  try {
    const { email, password, nombre_completo, tienda_id, rol_id } = req.body;

    if (req.user?.rol !== 'Admin') {
      return res.status(403).json({ message: "No tienes permisos de Administrador para crear usuarios" });
    }

    if (!email || !password || !nombre_completo || !tienda_id || !rol_id) {
      return res.status(400).json({ message: "Todos los campos son obligatorios" });
    }

    const chk = validatePasswordStrength(password);
    if (!chk.ok) return res.status(400).json({ message: chk.message });

    const [dup] = await pool.query("SELECT id FROM usuarios WHERE email = ?", [email]);
    if (dup.length) return res.status(409).json({ message: "El email ya está registrado" });

    const hash = await hashPassword(password);
    const [r] = await pool.query(
      "INSERT INTO usuarios (email, password, nombre_completo, tienda_id) VALUES (?, ?, ?, ?)",
      [email, hash, nombre_completo, tienda_id]
    );

    const uid = r.insertId;
    await pool.query(
      "INSERT INTO usuario_rol (usuario_id, rol_id, asignado_por) VALUES (?, ?, ?)",
      [uid, rol_id, req.user.id]
    );

    res.status(201).json({ message: "Usuario creado exitosamente por el administrador" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Error al crear usuario" });
  }
};

exports.mfaStartSetup = (req, res) => res.status(501).json({ message: "Not implemented in this version" });
exports.mfaConfirmSetup = (req, res) => res.status(501).json({ message: "Not implemented in this version" });
