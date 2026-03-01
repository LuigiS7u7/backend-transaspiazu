import { db } from "../config/db.js";
import { registrarAuditoria } from "./auditoria.controller.js";

/* ==============================
   CREAR USUARIO
============================== */
export const createUsuario = async (req, res) => {
  const { nombre, email, telefono, cedula, rol } = req.body;

  console.log(" Datos recibidos:", req.body);

  try {
    // Validación básica
    if (!nombre || !email || !telefono || !cedula || !rol) {
      console.log(" Campos incompletos");
      return res.status(400).json({
        message: "Todos los campos son obligatorios",
      });
    }

    // Verificar cédula duplicada
    const [existe] = await db.query(
      "SELECT id FROM usuarios WHERE cedula = ?",
      [cedula]
    );

    if (existe.length > 0) {
      console.log(" Cédula ya registrada:", cedula);
      return res.status(409).json({
        message: "La cédula ya está registrada",
      });
    }

    // Insertar usuario
    const [resultado] = await db.query(
      `INSERT INTO usuarios 
      (nombre, email, telefono, cedula, rol, estado)
      VALUES (?, ?, ?, ?, ?, 1)`,
      [nombre, email, telefono, cedula, rol]
    );

    console.log("Usuario creado con ID:", resultado.insertId);
//  AUDITORÍA
await registrarAuditoria({
  entidad: "USUARIOS",
  identificador_entidad: resultado.insertId,
  campo_modificado: "CREACIÓN",
  valor_anterior: null,
  valor_nuevo: `Usuario creado con cédula ${cedula}`,
  tipo_operacion: "CREAR",
  usuario_modificador: req.user?.usuario || "ADMINISTRADOR"
});

    res.status(201).json({
      message: "Usuario registrado correctamente",
      id: resultado.insertId,
    });

  } catch (error) {
    console.error(" ERROR CREATE USUARIO:", error);
    res.status(500).json({
      message: "Error interno del servidor",
      error: error.message,
    });
  }


};


/* ==============================
   LISTAR USUARIOS
============================== */
export const getUsuarios = async (req, res) => {
  try {
    const { estado } = req.query;

    console.log("ESTADO RECIBIDO:", estado); 

    let query = `
      SELECT id, nombre, cedula, email, telefono, rol, estado
      FROM usuarios
    `;

    const params = [];

    if (estado !== undefined && estado !== "all") {
      query += " WHERE estado = ?";
      params.push(Number(estado)); 
    }

    query += " ORDER BY nombre";

    const [rows] = await db.query(query, params);
    res.json(rows);

  } catch (error) {
    console.error("ERROR GET USUARIOS:", error);
    res.status(500).json({ message: "Error al obtener usuarios" });
  }
};



/* ==============================
   ACTUALIZAR USUARIO
============================== */
export const updateUsuario = async (req, res) => {
  const { id } = req.params;
  const { nombre, email, telefono, cedula, rol } = req.body;

  try {
     //  Obtener datos anteriores
    const [[antes]] = await db.query(
      "SELECT nombre, email, telefono, cedula, rol FROM usuarios WHERE id = ?",
      [id]
    );
     //  Auditoría (campo por campo importante)
    await registrarAuditoria({
      entidad: "USUARIOS",
      identificador_entidad: id,
      campo_modificado: "DATOS_USUARIO",
      valor_anterior: JSON.stringify(antes),
      valor_nuevo: JSON.stringify({ nombre, email, telefono, cedula, rol }),
      tipo_operacion: "ACTUALIZAR",
      usuario_modificador: req.user?.usuario || "ADMIN"
    });
    await db.query(
      `UPDATE usuarios 
       SET nombre=?, email=?, telefono=?, cedula=?, rol=?
       WHERE id=?`,
      [nombre, email, telefono, cedula, rol, id]
    );

    res.json({ message: "Usuario actualizado correctamente" });
  } catch (error) {
    console.error("ERROR UPDATE USUARIO:", error);
    res.status(500).json({ message: "Error al actualizar usuario" });
  }
};

/* ==============================
   ELIMINAR (LÓGICO)
============================== */
export const deleteUsuario = async (req, res) => {
  const { id } = req.params;

  try {
      //  Obtener usuario antes
    const [[usuario]] = await db.query(
      "SELECT nombre, cedula FROM usuarios WHERE id = ?",
      [id]
    );
    await db.query(
      "UPDATE usuarios SET estado = 0 WHERE id = ?",
      [id]
    );
       // Auditoría
    await registrarAuditoria({
      entidad: "USUARIOS",
      identificador_entidad: id,
      campo_modificado: "estado",
      valor_anterior: "ACTIVO",
      valor_nuevo: "INACTIVO",
      tipo_operacion: "ELIMINAR",
      usuario_modificador: req.user?.usuario || "ADMINISTRADOR"
    });


    res.json({ message: "Usuario eliminado correctamente" });
  } catch (error) {
    console.error("ERROR DELETE USUARIO:", error);
    res.status(500).json({ message: "Error al eliminar usuario" });
  }
};

export const obtenerConductores = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        id,
        cedula,
        CONCAT(nombre, ' ', apellido) AS nombre
      FROM usuarios
      WHERE rol = 'CONDUCTOR'
      ORDER BY nombre
    `);

    res.json(rows);
  } catch (error) {
    console.error("ERROR CONDUCTORES:", error);
    res.status(500).json({ message: "Error al obtener conductores" });
  }
};
/* =========================
   OBTENER PERFIL USUARIO
========================= */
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
export const activarUsuario = async (req, res) => {
  const { id } = req.params;

  try {
    await db.query(
      `UPDATE usuarios
       SET estado = 1
       WHERE id = ?`,
      [id]
    );

    res.json({ message: "Usuario reactivado correctamente" });
  } catch (error) {
    console.error("ERROR ACTIVAR USUARIO:", error);
    res.status(500).json({ message: "Error al reactivar usuario" });
  }
};
