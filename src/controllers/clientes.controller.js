import { db } from "../config/db.js";

/* ==============================
   OBTENER CLIENTES
============================== */
export const getClientes = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, nombre, telefono
       FROM clientes
       WHERE estado = 1
       ORDER BY nombre`
    );
    res.json(rows);
  } catch (error) {
    console.error("ERROR GET CLIENTES:", error);
    res.status(500).json({ message: "Error al obtener clientes" });
  }
};

/* ==============================
   CREAR CLIENTE
============================== */
export const createCliente = async (req, res) => {
  const { nombre, telefono } = req.body;

  try {
    if (!nombre) {
      return res.status(400).json({ message: "Nombre requerido" });
    }

    const [result] = await db.query(
      `INSERT INTO clientes (nombre, telefono)
       VALUES (?, ?)`,
      [nombre, telefono]
    );

    res.status(201).json({
      id: result.insertId,
      nombre,
      telefono,
    });
  } catch (error) {
    console.error("ERROR CREATE CLIENTE:", error);
    res.status(500).json({ message: "Error al crear cliente" });
  }
};

/* ==============================
   ACTUALIZAR CLIENTE
============================== */
export const updateCliente = async (req, res) => {
  const { id } = req.params;
  const { nombre, telefono } = req.body;

  try {
    await db.query(
      `UPDATE clientes
       SET nombre = ?, telefono = ?
       WHERE id = ?`,
      [nombre, telefono, id]
    );

    res.json({ message: "Cliente actualizado correctamente" });
  } catch (error) {
    console.error("ERROR UPDATE CLIENTE:", error);
    res.status(500).json({ message: "Error al actualizar cliente" });
  }
};

/* ==============================
   ELIMINAR CLIENTE (LÓGICO)
============================== */
export const deleteCliente = async (req, res) => {
  const { id } = req.params;

  try {
    await db.query(
      `UPDATE clientes
       SET estado = 0
       WHERE id = ?`,
      [id]
    );

    res.json({ message: "Cliente eliminado correctamente" });
  } catch (error) {
    console.error("ERROR DELETE CLIENTE:", error);
    res.status(500).json({ message: "Error al eliminar cliente" });
  }
};
