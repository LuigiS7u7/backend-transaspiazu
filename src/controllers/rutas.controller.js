import { db } from "../config/db.js";

/* ==============================
   OBTENER RUTAS
============================== */
export const getRutas = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        id,
        nombre,
        origen_direccion,
        destino_direccion,
        descripcion
      FROM rutas
      WHERE estado = 1
      ORDER BY nombre
    `);

    res.json(rows);
  } catch (error) {
    console.error("ERROR GET RUTAS:", error);
    res.status(500).json({ message: "Error al obtener rutas" });
  }
};

/* ==============================
   CREAR RUTA
============================== */
export const createRuta = async (req, res) => {
  const {
    nombre,
    origen_direccion,
    destino_direccion,
    descripcion,
  } = req.body;

  try {
    if (!nombre || !origen_direccion || !destino_direccion) {
      return res.status(400).json({
        message: "Nombre, origen y destino son obligatorios",
      });
    }

    const [result] = await db.query(
      `
      INSERT INTO rutas
      (nombre, origen_direccion, destino_direccion, descripcion)
      VALUES (?, ?, ?, ?)
      `,
      [nombre, origen_direccion, destino_direccion, descripcion || null]
    );

    res.status(201).json({
      id: result.insertId,
      nombre,
      origen_direccion,
      destino_direccion,
      descripcion,
    });
  } catch (error) {
    console.error("ERROR CREATE RUTA:", error);
    res.status(500).json({ message: "Error al crear ruta" });
  }
};
/* ==============================
   ACTUALIZAR RUTA
============================== */
export const updateRuta = async (req, res) => {
  const { id } = req.params;
  const {
    nombre,
    origen_direccion,
    destino_direccion,
    descripcion,
  } = req.body;

  try {
    const [result] = await db.query(
      `
      UPDATE rutas
      SET
        nombre = ?,
        origen_direccion = ?,
        destino_direccion = ?,
        descripcion = ?
      WHERE id = ?
      `,
      [
        nombre,
        origen_direccion,
        destino_direccion,
        descripcion || null,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Ruta no encontrada" });
    }

    res.json({ message: "Ruta actualizada correctamente" });
  } catch (error) {
    console.error("ERROR UPDATE RUTA:", error);
    res.status(500).json({ message: "Error al actualizar ruta" });
  }
};

/* ==============================
   ELIMINAR RUTA (LÓGICO)
============================== */
export const deleteRuta = async (req, res) => {
  const { id } = req.params;

  try {
    const [result] = await db.query(
      `
      UPDATE rutas
      SET estado = 0
      WHERE id = ?
      `,
      [id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Ruta no encontrada" });
    }

    res.json({ message: "Ruta eliminada correctamente" });
  } catch (error) {
    console.error("ERROR DELETE RUTA:", error);
    res.status(500).json({ message: "Error al eliminar ruta" });
  }
};
