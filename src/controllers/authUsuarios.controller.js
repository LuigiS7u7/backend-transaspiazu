import { db } from "../config/db.js";
import bcrypt from "bcrypt";
/* ==============================
   OBTENER USUARIOS LOGIN
============================== */
export const getAuthUsuarios = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        id,
        usuario,
        password,
        rol,
        usuario_id,
        estado,
        created_at
      FROM auth_usuarios
      ORDER BY created_at DESC
    `);

    res.json(rows);
  } catch (error) {
    console.error("ERROR GET AUTH USUARIOS:", error);
    res.status(500).json({ message: "Error al obtener usuarios login" });
  }
};

/* ==============================
   CREAR USUARIO LOGIN
============================== */
export const createAuthUsuario = async (req, res) => {
  const { usuario, password, rol, usuario_id, estado } = req.body;


  try {
    if (!usuario || !password || !rol || !usuario_id) {
      return res.status(400).json({ message: "Datos incompletos" });
    }
    const hash = await bcrypt.hash(password, 10);
    const [user] = await db.query(
  "SELECT rol FROM usuarios WHERE id = ?",
  [usuario_id]
);

const rolFinal = user[0]?.rol === "CONDUCTOR"
  ? "CONDUCTOR"
  : "ADMIN";
    // Verificar si usuario ya existe
    const [existe] = await db.query(
      "SELECT id FROM auth_usuarios WHERE usuario = ?",
      [usuario]
    );

    if (existe.length > 0) {
      return res.status(400).json({ message: "El usuario ya existe" });
    }
console.log("ROL RECIBIDO:", rol);

    await db.query(
      
      `INSERT INTO auth_usuarios 
       (usuario, password, rol, usuario_id, estado)
       VALUES (?, ?, ?, ?, ?)`,
      [usuario, hash,  rolFinal, usuario_id, estado || "ACTIVO"]
    );

    res.status(201).json({ message: "Usuario login creado correctamente" });
  } catch (error) {
    console.error("ERROR CREATE AUTH USUARIO:", error);
    res.status(500).json({ message: "Error al crear usuario login" });
  }
};

/* ==============================
   ACTUALIZAR USUARIO LOGIN
============================== */
export const updateAuthUsuario = async (req, res) => {
  const { id } = req.params;
  const { rol, estado } = req.body;

  try {
    await db.query(
      `UPDATE auth_usuarios
       SET rol = ?, estado = ?
       WHERE id = ?`,
      [rol, estado, id]
    );

    res.json({ message: "Usuario login actualizado correctamente" });
  } catch (error) {
    console.error("ERROR UPDATE AUTH USUARIO:", error);
    res.status(500).json({ message: "Error al actualizar usuario login" });
  }
};

/* ==============================
   ELIMINAR USUARIO LOGIN
============================== */
export const deleteAuthUsuario = async (req, res) => {
  const { id } = req.params;

  try {
    await db.query("DELETE FROM auth_usuarios WHERE id = ?", [id]);
    res.json({ message: "Usuario login eliminado correctamente" });
  } catch (error) {
    console.error("ERROR DELETE AUTH USUARIO:", error);
    res.status(500).json({ message: "Error al eliminar usuario login" });
  }
};
