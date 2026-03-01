import { db } from "../config/db.js";

/* ==============================
   OBTENER PUNTOS DE CARGA
============================== */
export const getPuntosCarga = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        id,
        nombre,
        direccion,
        referencia,
        ciudad,
        provincia
      FROM puntos_carga
      WHERE estado = 1
      ORDER BY nombre
    `);

    res.json(rows);
  } catch (error) {
    console.error("ERROR GET PUNTOS CARGA:", error);
    res.status(500).json({ message: "Error al obtener puntos de carga" });
  }
};

/* ==============================
   CREAR PUNTO DE CARGA
============================== */
export const createPuntoCarga = async (req, res) => {
  const {
    nombre,
    direccion,
    referencia,
    ciudad,
    provincia,
  } = req.body;

  try {
    if (!nombre || !direccion) {
      return res.status(400).json({
        message: "Nombre y dirección son obligatorios",
      });
    }

    const [result] = await db.query(
      `
      INSERT INTO puntos_carga
      (nombre, direccion, referencia, ciudad, provincia)
      VALUES (?, ?, ?, ?, ?)
      `,
      [
        nombre,
        direccion,
        referencia || null,
        ciudad || null,
        provincia || null,
      ]
    );

    res.status(201).json({
      id: result.insertId,
      nombre,
      direccion,
      referencia,
      ciudad,
      provincia,
    });
  } catch (error) {
    console.error("ERROR CREATE PUNTO CARGA:", error);
    res.status(500).json({ message: "Error al crear punto de carga" });
  }
};
/* ==============================
   ACTUALIZAR PUNTO DE CARGA
============================== */
export const updatePuntoCarga = async (req, res) => {
  const { id } = req.params;
  const { nombre, direccion, referencia, ciudad, provincia } = req.body;

  try {
    if (!nombre || !direccion) {
      return res.status(400).json({
        message: "Nombre y dirección son obligatorios",
      });
    }

    await db.query(
      `
      UPDATE puntos_carga
      SET nombre = ?, direccion = ?, referencia = ?, ciudad = ?, provincia = ?
      WHERE id = ?
      `,
      [
        nombre,
        direccion,
        referencia || null,
        ciudad || null,
        provincia || null,
        id,
      ]
    );

    res.json({ message: "Punto de carga actualizado" });
  } catch (error) {
    console.error("ERROR UPDATE PUNTO CARGA:", error);
    res.status(500).json({ message: "Error al actualizar punto de carga" });
  }
};
/* ==============================
   ELIMINAR PUNTO DE CARGA (LÓGICO)
============================== */
export const deletePuntoCarga = async (req, res) => {
  const { id } = req.params;

  try {
    await db.query(
      `UPDATE puntos_carga SET estado = 0 WHERE id = ?`,
      [id]
    );

    res.json({ message: "Punto de carga eliminado" });
  } catch (error) {
    console.error("ERROR DELETE PUNTO CARGA:", error);
    res.status(500).json({ message: "Error al eliminar punto de carga" });
  }
};

