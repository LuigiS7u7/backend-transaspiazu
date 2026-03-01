import { db } from "../config/db.js";
import { registrarAuditoria } from "./auditoria.controller.js";
/* ============================
   CREAR BITÁCORA
============================ */
export const createBitacora = async (req, res) => {
  try {
    const {
      viaje_id,
      conductor_id,
      ruta_id,
      numero_guia,
      fecha_llegada,
      hora_llegada,
      fecha_salida,
      hora_salida,
      fecha_registro,
    } = req.body;

    if (!viaje_id || !conductor_id || !ruta_id || !numero_guia || !fecha_registro) {
      return res.status(400).json({ message: "Faltan datos obligatorios" });
    }

    const fechaMysql = new Date(fecha_registro)
      .toISOString()
      .slice(0, 19)
      .replace("T", " ");

    const foto_guia = req.file ? req.file.filename : null;

    const [result] = await db.query(
      `INSERT INTO bitacoras (
        viaje_id,
        conductor_id,
        ruta_id,
        numero_guia,
        fecha_llegada,
        hora_llegada,
        fecha_salida,
        hora_salida,
        fecha_registro,
        foto_guia
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        viaje_id,
        conductor_id,
        ruta_id,
        numero_guia,
        fecha_llegada || null,
        hora_llegada || null,
        fecha_salida || null,
        hora_salida || null,
        fechaMysql,
        foto_guia,
      ]
    );
 
    await db.query(`
  DELETE FROM notificaciones
  WHERE conductor_id = ?
    AND tipo_mensaje = 'BITACORA'
    AND eliminable = 1
`, [conductor_id]);

    // ================= AUDITORÍA =================
await registrarAuditoria({
  entidad: "BITACORAS",
  identificador_entidad: result.insertId,
  campo_modificado: "CREACIÓN",
  valor_anterior: null,
  valor_nuevo: JSON.stringify({
    viaje_id,
    conductor_id,
    ruta_id,
    fecha_llegada,
    hora_llegada,
    fecha_salida,
    hora_salida,
    fecha_registro: fechaMysql,
    foto_guia,
  }),
  tipo_operacion: "CREAR",
  usuario_modificador: req.user?.usuario || "CONDUCTOR",
});


    res.status(201).json({
      message: "Bitácora registrada correctamente",
      bitacora_id: result.insertId,
    });

  } catch (error) {
    console.error("ERROR CREATE BITACORA:", error);
    res.status(500).json({ message: "Error al registrar bitácora" });
    console.log("BODY FINAL:", req.body);

  }
};


/* ============================
   OBTENER VIAJE ACTIVO CON RUTA
============================ */
export const getViajeActivoPorCedula = async (req, res) => {
  const { cedula } = req.params;

  const [rows] = await db.query(`
    SELECT
      v.id AS viaje_id,
      v.conductor_id, 
      r.id AS ruta_id,
      r.nombre AS ruta
    FROM viajes v
    INNER JOIN usuarios u ON u.id = v.conductor_id
    INNER JOIN rutas r ON r.id = v.ruta_id
    WHERE u.cedula = ?
      AND v.estado IN ('ASIGNADO', 'EN CURSO')
    ORDER BY v.created_at DESC
    LIMIT 1
  `, [cedula]);

  res.json(rows[0] || null);
};



/* ============================
   LISTAR BITÁCORAS (WEB)
============================ */
export const getBitacoras = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        b.id,
        b.viaje_id,
        b.numero_guia,
        u.cedula AS cedula_conductor,
        u.nombre AS nombre_conductor,  
        r.nombre AS ruta,
        v.precio AS precio_viaje,
        b.fecha_llegada,
        b.hora_llegada,
        b.fecha_salida,
        b.hora_salida,
        b.fecha_registro,
        b.foto_guia
      FROM bitacoras b
      INNER JOIN usuarios u ON u.id = b.conductor_id
      INNER JOIN rutas r ON r.id = b.ruta_id
      INNER JOIN viajes v ON v.id = b.viaje_id
      ORDER BY b.created_at DESC
    `);

    res.json(rows);
  } catch (error) {
    console.error("ERROR GET BITACORAS:", error);
    res.status(500).json({ message: "Error al obtener bitácoras" });
  }
};



/* ============================
   ELIMINAR BITÁCORA
============================ */
export const deleteBitacora = async (req, res) => {
  const { id } = req.params;

  try {
    // Obtener info antes de eliminar
    const [[bitacora]] = await db.query(
      `
      SELECT 
        viaje_id,
        conductor_id,
        ruta_id,
        fecha_registro
      FROM bitacoras
      WHERE id = ?
      `,
      [id]
    );

    // Eliminar
    await db.query("DELETE FROM bitacoras WHERE id = ?", [id]);

    //  Auditoría
    await registrarAuditoria({
      entidad: "BITACORAS",
      identificador_entidad: id,
      campo_modificado: "ELIMINACIÓN",
      valor_anterior: JSON.stringify(bitacora),
      valor_nuevo: "REGISTRO ELIMINADO",
      tipo_operacion: "ELIMINAR",
      usuario_modificador: req.user?.usuario || "ADMIN",
    });

    res.json({ message: "Bitácora eliminada" });
  } catch (error) {
    console.error("ERROR DELETE BITACORA:", error);
    res.status(500).json({ message: "Error al eliminar bitácora" });
  }
};

/* ============================
   BITÁCORAS POR RANGO (MÓVIL)
============================ */
export const getBitacorasPorRango = async (req, res) => {
  const { conductor_id, inicio, fin } = req.query;

  try {
    const [rows] = await db.query(
      `
      SELECT 
        b.id,
        b.numero_guia,
        r.nombre AS ruta,
        DATE_FORMAT(b.fecha_registro, '%Y-%m-%d') AS fecha_registro
      FROM bitacoras b
      INNER JOIN rutas r ON r.id = b.ruta_id
      WHERE b.conductor_id = ?
        AND b.fecha_registro BETWEEN
            CONCAT(?, ' 00:00:00')
            AND CONCAT(?, ' 23:59:59')
      ORDER BY b.fecha_registro DESC
      `,
      [conductor_id, inicio, fin]
    );

    res.json(rows);
  } catch (error) {
    console.error("ERROR GET BITACORAS RANGO:", error);
    res.status(500).json({ message: "Error al obtener bitácoras" });
  }
};


/* ============================
   OBTENER BITÁCORA POR ID
============================ */
export const getBitacoraById = async (req, res) => {
  const { id } = req.params;

  try {
    const [rows] = await db.query(`
      SELECT 
        b.id,
        b.viaje_id,
        b.conductor_id,
        b.ruta_id,
        b.numero_guia,
        r.nombre AS ruta,
        b.fecha_llegada,
        b.hora_llegada,
        b.fecha_salida,
        b.hora_salida,
        b.fecha_registro,
        b.foto_guia
      FROM bitacoras b
      LEFT JOIN rutas r ON r.id = b.ruta_id
      WHERE b.id = ?
    `, [id]);

    if (rows.length === 0) {
      return res.status(404).json({ message: "Bitácora no encontrada" });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error("ERROR GET BITACORA BY ID:", error);
    res.status(500).json({ message: "Error al obtener bitácora" });
  }
};

/* ============================
   ACTUALIZAR BITÁCORA
============================ */
export const updateBitacora = async (req, res) => {
  const { id } = req.params;
const { numero_guia } = req.body;
  try {
    const {
      ruta_id,
      fecha_llegada,
      hora_llegada,
      fecha_salida,
      hora_salida,
    } = req.body || {};

   
    const [[actual]] = await db.query(
      `
      SELECT 
        ruta_id,
        fecha_llegada,
        hora_llegada,
        fecha_salida,
        hora_salida,
        numero_guia
      FROM bitacoras
      WHERE id = ?
      `,
      [id]
    );

    if (!actual) {
      return res.status(404).json({ message: "Bitácora no encontrada" });
    }

    const foto_guia = req.file ? req.file.filename : null;

    await db.query(
      `
      UPDATE bitacoras SET
        ruta_id = ?,
        fecha_llegada = ?,
        hora_llegada = ?,
        fecha_salida = ?,
        hora_salida = ?,
        numero_guia = ?,
        foto_guia = COALESCE(?, foto_guia)
      WHERE id = ?
      `,
      [
        ruta_id ?? actual.ruta_id,
        fecha_llegada || actual.fecha_llegada,
        hora_llegada || actual.hora_llegada,
        fecha_salida || actual.fecha_salida,
        hora_salida || actual.hora_salida,
        numero_guia || actual.numero_guia,
        foto_guia,
        id,
      ]
    );
    // ================= AUDITORÍA =================
await registrarAuditoria({
  entidad: "BITACORAS",
  identificador_entidad: id,
  campo_modificado: "ACTUALIZACIÓN",
  valor_anterior: JSON.stringify(actual),
  valor_nuevo: JSON.stringify({
    ruta_id: ruta_id ?? actual.ruta_id,
    fecha_llegada: fecha_llegada || actual.fecha_llegada,
    hora_llegada: hora_llegada || actual.hora_llegada,
    fecha_salida: fecha_salida || actual.fecha_salida,
    hora_salida: hora_salida || actual.hora_salida,
    foto_guia,
  }),
  tipo_operacion: "ACTUALIZAR",
  usuario_modificador: req.user?.usuario || "CONDUCTOR",
});


    res.json({ message: "Bitácora actualizada correctamente" });
  } catch (error) {
    console.error("ERROR UPDATE BITACORA:", error);
    res.status(500).json({ message: "Error al actualizar bitácora" });
  }
};

export const getConductorPorCedula = async (req, res) => {
  const { cedula } = req.params;

  const [[row]] = await db.query(
    "SELECT id FROM usuarios WHERE cedula = ?",
    [cedula]
  );

  if (!row) {
    return res.status(404).json({ message: "Conductor no encontrado" });
  }

  res.json(row);
};


export const obtenerGuiasPorConductor = async (req, res) => {
  try {
    const { cedula } = req.params;

    const [rows] = await db.query(`
      SELECT 
        b.id,
        b.numero_guia,
        v.precio AS precio_viaje
      FROM bitacoras b
      INNER JOIN usuarios u ON b.conductor_id = u.id
      INNER JOIN viajes v ON b.viaje_id = v.id
      WHERE u.cedula = ?
      ORDER BY b.created_at DESC
    `, [cedula]);

    res.json(rows);

  } catch (error) {
    console.error("ERROR GUIAS:", error);
    res.status(500).json({ message: "Error al obtener guías" });
  }
};


