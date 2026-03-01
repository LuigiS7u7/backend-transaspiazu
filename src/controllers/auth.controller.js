import { db } from "../config/db.js";
import bcrypt from "bcrypt";
import nodemailer from "nodemailer";
import crypto from "crypto";

export const login = async (req, res) => {
  try {
    const { usuario, password } = req.body;

    const [rows] = await db.query(
      `
      SELECT 
        u.id AS usuario_id,
        au.usuario,
        au.password,
        au.rol,
        u.nombre,
        u.cedula,
        u.email  
      FROM auth_usuarios au
      INNER JOIN usuarios u ON u.id = au.usuario_id
      WHERE au.usuario = ?
      LIMIT 1
      `,
      [usuario]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Usuario no existe" });
    }

    const user = rows[0];
    const passwordValido = await bcrypt.compare(password, user.password);

    if (!passwordValido) {
      return res.status(401).json({ message: "Contraseña incorrecta" });
    }

    console.log(" LOGIN BACKEND RESPONSE:", {
      usuario_id: user.usuario_id,
      usuario: user.usuario,
      nombre: user.nombre,
      rol: user.rol,
      cedula: user.cedula,
    });

    res.json({
      usuario_id: user.usuario_id,
      usuario: user.usuario,
      nombre: user.nombre,
      rol: user.rol,
      cedula: user.cedula,
    });

  } catch (error) {
    console.error("ERROR LOGIN:", error);
    res.status(500).json({ message: "Error en el servidor" });
  }
};
/* =========================
   RECUPERAR CONTRASEÑA
========================= */
export const recuperarPassword = async (req, res) => {
  const { email } = req.body;

  try {
    const [[user]] = await db.query(
      `SELECT id, nombre FROM usuarios WHERE email = ?`,
      [email]
    );

    if (!user) {
      return res.status(404).json({ message: "Correo no registrado" });
    }

    // generar token
    const token = crypto.randomBytes(32).toString("hex");
    const expiracion = new Date(Date.now() + 60 * 60 * 1000); 

    await db.query(
      `
      UPDATE usuarios
      SET reset_token = ?, reset_expires = ?
      WHERE id = ?
      `,
      [token, expiracion, user.id]
    );
console.log("EMAIL:", process.env.EMAIL_USER);
console.log("PASS:", process.env.EMAIL_PASS ? "OK" : "NO");

    // enviar correo
    const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});
const link = `http://localhost:5173/reset-password/${token}`;


    

    await transporter.sendMail({
      to: email,
      subject: "Recuperar contraseña",
      html: `
        <h3>Hola ${user.nombre}</h3>
        <p>Haz clic para cambiar tu contraseña:</p>
        <a href="${link}">Cambiar contraseña</a>
        <p>Este enlace expira en 1 hora.</p>
      `,
    });

    res.json({ message: "Correo enviado correctamente" });
  } catch (error) {
    console.error("ERROR RECUPERAR:", error);
    res.status(500).json({ message: "Error enviando correo" });
  }
};
export const obtenerPerfil = async (req, res) => {
  const { id } = req.params;

  try {
    const [[user]] = await db.query(
      `
      SELECT id, nombre, email
      FROM usuarios
      WHERE id = ?
      `,
      [id]
    );

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    res.json(user);
  } catch (error) {
    console.error("ERROR PERFIL:", error);
    res.status(500).json({ message: "Error al obtener perfil" });
  }
};

export const validarTokenReset = async (req, res) => {
  const { token } = req.params;

  try {
    const [[user]] = await db.query(
      `
      SELECT id
      FROM usuarios
      WHERE reset_token = ?
        AND reset_expires > NOW()
      `,
      [token]
    );

    if (!user) {
      return res.status(400).json({ message: "Token inválido o expirado" });
    }

    res.json({ message: "Token válido" });
  } catch (error) {
    console.error("ERROR VALIDAR TOKEN:", error);
    res.status(500).json({ message: "Error del servidor" });
  }
};

export const resetPassword = async (req, res) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!password || password.length < 6) {
    return res.status(400).json({
      message: "La contraseña debe tener al menos 6 caracteres",
    });
  }

  try {
    // validar token y obtener usuario REAL
    const [[user]] = await db.query(
      `
      SELECT 
        u.id AS usuario_id,
        au.id AS auth_id
      FROM usuarios u
      INNER JOIN auth_usuarios au ON au.usuario_id = u.id
      WHERE u.reset_token = ?
        AND u.reset_expires > NOW()
      `,
      [token]
    );

    if (!user) {
      return res.status(400).json({
        message: "Token inválido o usuario sin credenciales",
      });
    }

    //  encriptar contraseña
    const hashedPassword = await bcrypt.hash(password, 10);

    //  actualizar contraseña
    await db.query(
      `
      UPDATE auth_usuarios
      SET password = ?
      WHERE id = ?
      `,
      [hashedPassword, user.auth_id]
    );

    // limpiar token
    await db.query(
      `
      UPDATE usuarios
      SET reset_token = NULL,
          reset_expires = NULL
      WHERE id = ?
      `,
      [user.usuario_id]
    );

    return res.json({
      message: "Contraseña actualizada correctamente",
    });
  } catch (error) {
    console.error("ERROR RESET PASSWORD:", error);
    return res.status(500).json({
      message: "Error del servidor",
    });
  }
};






