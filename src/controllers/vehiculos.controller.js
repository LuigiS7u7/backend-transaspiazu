import { db } from "../config/db.js";

/* ==============================
   OBTENER VEHÍCULOS
============================== */
export const getVehiculos = async (req, res) => {
  try {
    const [rows] = await db.query(
      `SELECT id, placa, marca, estado, created_at, propietario
       FROM vehiculos
       WHERE estado = 1
       ORDER BY placa`
    );
    res.json(rows);
  } catch (error) {
    console.error("ERROR GET VEHICULOS:", error);
    res.status(500).json({ message: "Error al obtener vehículos" });
  }
};

/* ==============================
   CREAR VEHÍCULO
============================== */
export const createVehiculo = async (req, res) => {
  const { placa, marca, propietario } = req.body;

  try {
    if (!placa || !marca) {
      return res.status(400).json({ message: "Placa y marca son obligatorios" });
    }

    const [existe] = await db.query(
      "SELECT id FROM vehiculos WHERE placa = ? AND estado = 1",
      [placa]
    );

    if (existe.length > 0) {
      return res.status(400).json({ message: "La placa ya existe" });
    }

    const [result] = await db.query(
      `INSERT INTO vehiculos (placa, marca, propietario) VALUES (?, ?, ?)`,
      [placa, marca, propietario || null]
    );

    res.status(201).json({ id: result.insertId, placa, marca });
  } catch (error) {
    console.error("ERROR CREATE VEHICULO:", error);
    res.status(500).json({ message: "Error al crear vehículo" });
  }
};

/* ==============================
   ACTUALIZAR VEHÍCULO
============================== */
export const updateVehiculo = async (req, res) => {
  const { id } = req.params;
  const { placa, marca, propietario } = req.body;

  try {
    await db.query(
      `UPDATE vehiculos
       SET placa = ?, marca = ?, propietario = ?
       WHERE id = ?`,
      [placa, marca, propietario, id]
    );

    res.json({ message: "Vehículo actualizado correctamente" });
  } catch (error) {
    console.error("ERROR UPDATE VEHICULO:", error);
    res.status(500).json({ message: "Error al actualizar vehículo" });
  }
};

/* ==============================
   ELIMINAR VEHÍCULO (LÓGICO)
============================== */
export const deleteVehiculo = async (req, res) => {
  const { id } = req.params;

  try {
    await db.query(
      `UPDATE vehiculos
       SET estado = 0
       WHERE id = ?`,
      [id]
    );

    res.json({ message: "Vehículo eliminado correctamente" });
  } catch (error) {
    console.error("ERROR DELETE VEHICULO:", error);
    res.status(500).json({ message: "Error al eliminar vehículo" });
  }
};

