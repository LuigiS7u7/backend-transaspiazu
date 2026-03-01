import { db } from "../config/db.js";
import { registrarAuditoria } from "./auditoria.controller.js";


/* ==============================
   CREAR VIAJE (NORMALIZADO)
============================== */
export const createViaje = async (req, res) => {
  const {
    conductor_id,
    vehiculo_id,
    cliente_id,
    punto_carga_id,
    ruta_id,
    precio,
    fecha,
    hora,
    estado,
  } = req.body;

  try {
    /* ================= VALIDACIONES ================= */

    if (
      !conductor_id ||
      !vehiculo_id ||
      !cliente_id ||
      !punto_carga_id ||
      !ruta_id ||
      !fecha ||
      !hora
    ) {
      return res.status(400).json({
        message: "Datos incompletos",
      });
    }

    /* ================= VALIDAR CONDUCTOR ================= */
    const [conductores] = await db.query(
      `SELECT id, rol, estado 
       FROM usuarios
       WHERE id = ?`,
      [conductor_id]
    );

    if (conductores.length === 0) {
      return res.status(404).json({ message: "Conductor no existe" });
    }

    if (conductores[0].estado !== 1) {
      return res.status(400).json({ message: "Conductor inactivo" });
    }

    if (conductores[0].rol !== "CONDUCTOR") {
      return res.status(400).json({ message: "El usuario no es conductor" });
    }

    /* ================= VALIDAR VEHÍCULO ================= */
    const [vehiculos] = await db.query(
      `SELECT id FROM vehiculos WHERE id = ?`,
      [vehiculo_id]
    );

    if (vehiculos.length === 0) {
      return res.status(404).json({ message: "Vehículo no existe" });
    }

    /* ================= VALIDAR CLIENTE ================= */
    const [clientes] = await db.query(
      `SELECT id FROM clientes WHERE id = ?`,
      [cliente_id]
    );

    if (clientes.length === 0) {
      return res.status(404).json({ message: "Cliente no existe" });
    }

    /* ================= VALIDAR PUNTO DE CARGA ================= */
    const [puntos] = await db.query(
      `SELECT id FROM puntos_carga WHERE id = ?`,
      [punto_carga_id]
    );

    if (puntos.length === 0) {
      return res.status(404).json({ message: "Punto de carga no existe" });
    }

    /* ================= VALIDAR RUTA ================= */
    const [rutas] = await db.query(
      `SELECT id FROM rutas WHERE id = ?`,
      [ruta_id]
    );

    if (rutas.length === 0) {
      return res.status(404).json({ message: "Ruta no existe" });
    }

    /* ================= INSERTAR VIAJE ================= */
    const [result] = await db.query(
      `INSERT INTO viajes (
        conductor_id,
        vehiculo_id,
        cliente_id,
        punto_carga_id,
        ruta_id,
        precio,
        fecha,
        hora,
        estado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        conductor_id,
        vehiculo_id,
        cliente_id,
        punto_carga_id,
        ruta_id,
        precio || 0,
        fecha,
        hora,
        estado || "ASIGNADO",
      ]
    );
    // ================= AUDITORÍA =================
await registrarAuditoria({
  entidad: "VIAJES",
  identificador_entidad: result.insertId,
  campo_modificado: "CREACIÓN",
  valor_anterior: null,
  valor_nuevo: JSON.stringify({
    conductor_id,
    vehiculo_id,
    cliente_id,
    punto_carga_id,
    ruta_id,
    fecha,
    hora,
    estado: estado || "ASIGNADO",
    precio: precio || 0,
  }),
  tipo_operacion: "CREAR",
  usuario_modificador: req.user?.usuario || "ADMINISTRADOR",
});


    res.status(201).json({
      message: "Viaje registrado correctamente",
      viaje_id: result.insertId,
    });

  } catch (error) {
    console.error("ERROR CREATE VIAJE:", error);
    console.log("BODY VIAJE:", req.body);
    res.status(500).json({
      message: "Error interno del servidor",
    });
  }
};
/* ==============================
   VIAJE ASIGNADO AL CONDUCTOR
============================== */
export const getViajeAsignadoPorCedula = async (req, res) => {
  const { cedula } = req.params;

  try {
    const [rows] = await db.query(
      `
      SELECT
        v.id,

        ve.placa,
        ve.modelo,

        pc.nombre AS punto_carga,
        pc.direccion AS direccion_carga,

        r.nombre AS ruta,

        c.nombre AS cliente,
        c.telefono AS telefono_cliente,

        v.estado,
        v.precio,
        DATE_FORMAT(v.fecha, '%Y-%m-%d') AS fecha,
        TIME_FORMAT(v.hora, '%H:%i') AS hora

      FROM viajes v
      INNER JOIN usuarios u ON u.id = v.conductor_id
      INNER JOIN vehiculos ve ON ve.id = v.vehiculo_id

      LEFT JOIN puntos_carga pc ON pc.id = v.punto_carga_id
      LEFT JOIN rutas r ON r.id = v.ruta_id
      LEFT JOIN clientes c ON c.id = v.cliente_id

      WHERE u.cedula = ?
      ORDER BY v.created_at DESC
      LIMIT 1
      `,
      [cedula]
    );

    if (rows.length === 0) {
      return res.json(null);
    }

    res.json(rows[0]);
  } catch (error) {
    console.error(" ERROR GET VIAJE MOVIL:", error);
    res.status(500).json({
      message: "Error al obtener viaje asignado",
      error: error.message,
    });
  }
};


/* ==============================
   LISTAR TODOS LOS VIAJES
============================== */
export const getAllViajes = async (req, res) => {
  try {
    const [rows] = await db.query(
      `
      SELECT
        v.id,

        u.cedula AS cedula_conductor,
        u.nombre AS conductor,

        ve.placa,
        ve.modelo,

        pc.nombre AS punto_carga,
        r.nombre AS ruta,

        c.nombre AS cliente,
        c.telefono AS telefono_cliente,   

        DATE_FORMAT(v.fecha, '%Y-%m-%d') AS fecha,
        TIME_FORMAT(v.hora, '%H:%i') AS hora,

        v.estado,
        v.precio
      FROM viajes v
      INNER JOIN usuarios u ON u.id = v.conductor_id
      INNER JOIN vehiculos ve ON ve.id = v.vehiculo_id
      INNER JOIN puntos_carga pc ON pc.id = v.punto_carga_id
      INNER JOIN rutas r ON r.id = v.ruta_id
      INNER JOIN clientes c ON c.id = v.cliente_id
      ORDER BY v.created_at DESC
      `
    );

    res.json(rows);
  } catch (error) {
    console.error("ERROR LISTAR VIAJES:", error);
    res.status(500).json({ message: "Error al obtener viajes" });
  }
};

/* ==============================
   EDITAR VIAJE
============================== */
export const updateViaje = async (req, res) => {
  const { id } = req.params;
  const { fecha, hora, estado, precio } = req.body;

  try {
      const [[antes]] = await db.query(
      `
      SELECT fecha, hora, estado, precio
      FROM viajes
      WHERE id = ?
      `,
      [id]
    );
    await db.query(
      `
      UPDATE viajes SET
        fecha = ?,
        hora = ?,
        estado = ?,
        precio = ?
      WHERE id = ?
      `,
      [fecha, hora, estado, precio, id]
    );

    await registrarAuditoria({
      entidad: "VIAJES",
      identificador_entidad: id,
      campo_modificado: "ACTUALIZACIÓN",
      valor_anterior: JSON.stringify(antes),
      valor_nuevo: JSON.stringify({ fecha, hora, estado, precio }),
      tipo_operacion: "ACTUALIZAR",
      usuario_modificador: req.user?.usuario || "ADMINISTRADOR",
    });
    res.json({ message: "Viaje actualizado correctamente" });
  } catch (error) {
    console.error("ERROR UPDATE VIAJE:", error);
    res.status(500).json({ message: "Error al actualizar viaje" });
  }
};

/* ==============================
   ELIMINAR VIAJE
============================== */
export const deleteViaje = async (req, res) => {
  const { id } = req.params;

  try {
    // Obtener info antes de eliminar
    const [[viaje]] = await db.query(
      "SELECT estado, fecha, hora FROM viajes WHERE id = ?",
      [id]
    );

    //  Eliminar
    await db.query("DELETE FROM viajes WHERE id = ?", [id]);

    //  Auditoría
    await registrarAuditoria({
      entidad: "VIAJES",
      identificador_entidad: id,
      campo_modificado: "ELIMINACIÓN",
      valor_anterior: JSON.stringify(viaje),
      valor_nuevo: "REGISTRO ELIMINADO",
      tipo_operacion: "ELIMINAR",
      usuario_modificador: req.user?.usuario || "ADMINISTRADOR",
    });

    res.json({ message: "Viaje eliminado correctamente" });
  } catch (error) {
    console.error("ERROR DELETE VIAJE:", error);
    res.status(500).json({ message: "Error al eliminar viaje" });
  }
};

export const actualizarEstadoViaje = async (req, res) => {
  try {
    const { viaje_id } = req.params;
    const { estado } = req.body;

    if (!["EN CURSO", "FINALIZADO"].includes(estado)) {
      return res.status(400).json({ message: "Estado inválido" });
    }

    await db.query(
      `UPDATE viajes SET estado = ? WHERE id = ?`,
      [estado, viaje_id]
    );

    res.json({ message: "Estado del viaje actualizado", estado });
  } catch (error) {
    console.error("ERROR ACTUALIZAR ESTADO VIAJE:", error);
    res.status(500).json({ message: "Error al actualizar estado" });
  }
};

export const getRutasAsignadas = async (req, res) => {
  const { conductorId } = req.params;

  try {
    const [rows] = await db.query(`
      SELECT 
        v.id,
        v.estado,
        r.nombre AS ruta,
        r.origen_direccion AS origen,
        r.destino_direccion AS destino,
        pc.nombre AS punto_carga
      FROM viajes v
      INNER JOIN rutas r ON v.ruta_id = r.id
      INNER JOIN puntos_carga pc ON v.punto_carga_id = pc.id
      WHERE v.conductor_id = ?
        AND v.estado IN ('ASIGNADO','EN CURSO')
      LIMIT 1
    `, [conductorId]);

    if (rows.length === 0) {
      return res.status(200).json(null);
    }

    res.json(rows[0]);
  } catch (error) {
    console.error("ERROR RUTAS ASIGNADAS:", error);
    res.status(500).json({ message: "Error al obtener rutas asignadas" });
  }
};



