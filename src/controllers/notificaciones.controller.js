import { db } from "../config/db.js";
import { registrarAuditoria } from "./auditoria.controller.js";

/* =========================
   CREAR NOTIFICACIÓN (WEB)
========================= */
export const crearNotificacion = async (req, res) => {
  try {
    const {
      conductor_id,
      tipo_mensaje,
      descripcion_mensaje,
      estado_entrega,
      intervalo_horas,
    } = req.body;

    if (!conductor_id || !tipo_mensaje || !descripcion_mensaje) {
      return res.status(400).json({ message: "Datos incompletos" });
    }


    const eliminable = tipo_mensaje !== "PAGO";

    const [result] = await db.query(
      `
      INSERT INTO notificaciones (
        conductor_id,
        tipo_mensaje,
        descripcion_mensaje,
        estado_entrega,
        fecha_expiracion,
        eliminable,
        leida
      )
      VALUES (?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR), ?, 0)
      `,
      [
        conductor_id,
        tipo_mensaje,
        descripcion_mensaje,
        estado_entrega,
        intervalo_horas,
        eliminable,
      ]
    );

    await registrarAuditoria({
      entidad: "NOTIFICACIONES",
      identificador_entidad: result.insertId,
      campo_modificado: "CREACIÓN",
      valor_anterior: null,
      valor_nuevo: JSON.stringify({
        conductor_id,
        tipo_mensaje,
        descripcion_mensaje,
        estado_entrega,
        intervalo_horas,
      }),
      tipo_operacion: "CREAR",
      usuario_modificador: req.user?.usuario || "ADMINISTRADOR",
    });

    res.json({ message: "Notificación creada correctamente" });
  } catch (error) {
    console.error(" ERROR NOTIFICACIÓN:", error.sqlMessage || error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
};


/* =========================
   LISTAR NOTIFICACIONES (WEB)
========================= */
export const listarNotificaciones = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        n.id,
        u.nombre AS conductor,
        n.tipo_mensaje,
        n.descripcion_mensaje,
        n.estado_entrega,
        n.fecha_envio
      FROM notificaciones n
      JOIN usuarios u ON u.id = n.conductor_id
      ORDER BY n.fecha_envio DESC
    `);

    res.json(rows);
  } catch (error) {
    console.error("ERROR LISTAR NOTIFICACIONES:", error);
    res.status(500).json({ message: "Error al listar notificaciones" });
  }
};

/* =========================
   NOTIFICACIONES POR CONDUCTOR (MÓVIL)
========================= */
export const obtenerNotificacionesPorConductor = async (req, res) => {
  const { conductor_id } = req.params;

  const [rows] = await db.query(
    `
    SELECT *
    FROM notificaciones
    WHERE conductor_id = ?
      AND NOW() <= fecha_expiracion
    ORDER BY fecha_envio DESC
    `,
    [conductor_id]
  );

  res.json(rows);
};

/* =========================
   DATOS PARA MENSAJES AUTOMÁTICOS
========================= */
export const obtenerDatosNotificacion = async (req, res) => {
  const { conductor_id, tipo } = req.query;

  try {
    /* ===== BITÁCORA ===== */
    if (tipo === "BITACORA") {
  const [[row]] = await db.query(
    `
    SELECT r.nombre AS ruta
    FROM viajes v
    JOIN rutas r ON r.id = v.ruta_id
    LEFT JOIN bitacoras b ON b.viaje_id = v.id
    WHERE v.conductor_id = ?
      AND b.id IS NULL
    ORDER BY v.created_at DESC
    LIMIT 1
    `,
    [conductor_id]
  );

  return res.json(row || {});
}

    

    /* ===== PAGO ===== */
    if (tipo === "PAGO") {
      const [[row]] = await db.query(
        `
        SELECT numero_guia, precio
        FROM estado_financiero
        WHERE conductor_id = ?
          AND estado_pago = 'PAGADO'
        ORDER BY fecha_pago DESC
        LIMIT 1
        `,
        [conductor_id]
      );

      return res.json(row || {});
    }

    /* ===== VIAJE ===== */
    if (tipo === "VIAJE") {
      const [[row]] = await db.query(
        `
        SELECT r.nombre AS ruta
        FROM viajes v
        JOIN rutas r ON r.id = v.ruta_id
        WHERE v.conductor_id = ?
          AND v.estado = 'FINALIZADO'
        ORDER BY v.created_at DESC
        LIMIT 1
        `,
        [conductor_id]
      );

      return res.json(row || {});
    }

    res.json({});
  } catch (error) {
    console.error("ERROR DATOS NOTIFICACIÓN:", error);
    res.status(500).json({ message: "Error obteniendo datos" });
  }
};

export const marcarNotificacionesLeidas = async (req, res) => {
  const { conductor_id } = req.params;

  try {
    //  Marcar todas como leídas
    await db.query(
      `
      UPDATE notificaciones
      SET leida = 1
      WHERE conductor_id = ?
      `,
      [conductor_id]
    );

    // Eliminar las que sí se pueden borrar
    await db.query(
      `
      DELETE FROM notificaciones
      WHERE conductor_id = ?
        AND eliminable = 1
      `,
      [conductor_id]
    );

    res.json({ message: "Notificaciones actualizadas" });
  } catch (error) {
    console.error("ERROR LEÍDAS:", error);
    res.status(500).json({ message: "Error al marcar notificaciones" });
  }
};
export const contarNotificacionesPendientes = async (req, res) => {
  const { conductor_id } = req.params;

  const [[row]] = await db.query(
    `
    SELECT COUNT(*) AS total
    FROM notificaciones
    WHERE conductor_id = ?
      AND leida = 0
      AND NOW() <= fecha_expiracion
    `,
    [conductor_id]
  );

  res.json({ total: row.total });
};

