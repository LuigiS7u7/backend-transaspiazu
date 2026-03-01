import { db } from "../config/db.js";
import { registrarAuditoria } from "./auditoria.controller.js";

/* ==============================
   REGISTRAR ESTADO FINANCIERO en la web 
============================== */
export const createEstadoFinanciero = async (req, res) => {
  try {
    const {
      cedula,
      numero_guia,
      estado_pago,
      metodo_pago,
      numero_metodo_pago,
      fecha_pago,
      precio,
    } = req.body;

    const foto_pago = req.file ? req.file.filename : null;

    /* ===== VALIDACIONES BÁSICAS ===== */
    if (!cedula || !numero_guia || !precio) {
      return res.status(400).json({
        message: "Datos obligatorios incompletos",
      });
    }

    /* ===== VALIDACIÓN DE NEGOCIO ===== */
    if (estado_pago === "PAGADO" && metodo_pago !== "EFECTIVO") {
      if (!numero_metodo_pago || !foto_pago) {
        return res.status(400).json({
          message:
            "Para pagos por transferencia o cheque se requiere número y comprobante",
        });
      }
    }



    const [usuarios] = await db.query(
      "SELECT id, estado, rol FROM usuarios WHERE cedula = ?",
      [cedula]
    );

    if (usuarios.length === 0) {
      return res.status(404).json({ message: "Conductor no encontrado" });
    }

    const conductor_id = usuarios[0].id;

    await db.query(
      `INSERT INTO estado_financiero
      (
        conductor_id,
        numero_guia,
        estado_pago,
        metodo_pago,
        numero_metodo_pago,
        fecha_pago,
        precio,
        foto_pago
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
  conductor_id,
  numero_guia,
  estado_pago || "PENDIENTE",
  metodo_pago || "EFECTIVO",
  numero_metodo_pago || null,
   fecha_pago || new Date().toISOString().slice(0, 19).replace("T", " "),
  precio,
  foto_pago,
]

    );
    // ================= AUDITORÍA =================
await registrarAuditoria({
  entidad: "FINANCIERO",
  identificador_entidad: numero_guia,
  campo_modificado: "CREACIÓN",
  valor_anterior: null,
  valor_nuevo: JSON.stringify({
    cedula,
    numero_guia,
    estado_pago,
    metodo_pago,
    numero_metodo_pago,
    fecha_pago,
    precio,
    foto_pago,
  }),
  tipo_operacion: "CREAR",
  usuario_modificador: req.user?.usuario || "ADMINISTRADOR",
});


    res.status(201).json({
      message: "Estado financiero registrado correctamente",
    });
  } catch (error) {
    console.error("ERROR FINANCIERO:", error);
    res.status(500).json({ message: "Error interno del servidor" });
  }
};

// Obtener todos en la web
export const obtenerEstadosFinancieros = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT 
        ef.id,
        ef.numero_guia,
        ef.estado_pago,
        ef.metodo_pago,
        ef.numero_metodo_pago,
        ef.fecha_pago,
        ef.precio,
        ef.foto_pago,
        u.cedula,
        u.nombre AS nombre_conductor
      FROM estado_financiero ef
      JOIN usuarios u ON ef.conductor_id = u.id
      ORDER BY ef.id DESC
    `);

    res.json(rows);
  } catch (error) {
    console.error("Error obteniendo estados financieros:", error);
    res.status(500).json({ message: "Error al obtener estados financieros" });
  }
};


// Actualizar web
export const actualizarEstadoFinanciero = async (req, res) => {
  try {
    const { id } = req.params;

    
    const {
      estado_pago,
      precio,
      metodo_pago,
      numero_metodo_pago,
    } = req.body || {};

    //  Obtener registro actual
    const [[actual]] = await db.query(
      `SELECT * FROM estado_financiero WHERE id = ?`,
      [id]
    );

    if (!actual) {
      return res.status(404).json({ message: "Registro no encontrado" });
    }

    //  Foto nueva
    const foto_pago = req.file ? req.file.filename : null;

    await db.query(
      `
      UPDATE estado_financiero SET
        estado_pago = ?,
        precio = ?,
        metodo_pago = ?,
        numero_metodo_pago = ?,
        foto_pago = COALESCE(?, foto_pago)
      WHERE id = ?
      `,
      [
        estado_pago ?? actual.estado_pago,
        precio ?? actual.precio,
        metodo_pago ?? actual.metodo_pago,
        numero_metodo_pago ?? actual.numero_metodo_pago,
        foto_pago,
        id,
      ]
    );
// ================= AUDITORÍA =================
await registrarAuditoria({
  entidad: "FINANCIERO",
  identificador_entidad: id,
  campo_modificado: "ACTUALIZACIÓN",
  valor_anterior: JSON.stringify(actual),
  valor_nuevo: JSON.stringify({
    estado_pago: estado_pago ?? actual.estado_pago,
    precio: precio ?? actual.precio,
    metodo_pago: metodo_pago ?? actual.metodo_pago,
    numero_metodo_pago: numero_metodo_pago ?? actual.numero_metodo_pago,
    foto_pago,
  }),
  tipo_operacion: "ACTUALIZAR",
  usuario_modificador: req.user?.usuario || "ADMINISTRADOR",
});



    res.json({ message: "Estado financiero actualizado correctamente" });

  } catch (error) {
    console.error("ERROR ACTUALIZAR FINANCIERO:", error);
    res.status(500).json({ message: "Error al actualizar estado financiero" });
  }
};


// Eliminar web
export const eliminarEstadoFinanciero = async (req, res) => {
  try {
    const { id } = req.params;

    //  Obtener registro antes de eliminar
    const [[registro]] = await db.query(
      "SELECT * FROM estado_financiero WHERE id = ?",
      [id]
    );

    //  Eliminar
    await db.query("DELETE FROM estado_financiero WHERE id = ?", [id]);

    //  Auditoría
    await registrarAuditoria({
      entidad: "FINANCIERO",
      identificador_entidad: id,
      campo_modificado: "ELIMINACIÓN",
      valor_anterior: JSON.stringify(registro),
      valor_nuevo: "REGISTRO ELIMINADO",
      tipo_operacion: "ELIMINAR",
      usuario_modificador: req.user?.usuario || "ADMINISTRADOR",
    });

    res.json({ message: "Registro financiero eliminado correctamente" });
  } catch (error) {
    console.error("Error eliminando estado financiero:", error);
    res.status(500).json({ message: "Error al eliminar estado financiero" });
  }
};

/* ==============================
   RESUMEN FINANCIERO (MÓVIL)
============================== */
export const obtenerResumenFinancieroConductor = async (req, res) => {
  try {
    const { conductor_id } = req.params;

    //  Total pendiente
    const [[pendiente]] = await db.query(
      `
      SELECT IFNULL(SUM(precio), 0) AS total
      FROM estado_financiero
      WHERE conductor_id = ?
        AND estado_pago = 'PENDIENTE'
      `,
      [conductor_id]
    );

    //  Total pagado
    const [[pagado]] = await db.query(
      `
      SELECT IFNULL(SUM(precio), 0) AS total
      FROM estado_financiero
      WHERE conductor_id = ?
        AND estado_pago = 'PAGADO'
      `,
      [conductor_id]
    );

    //  Último pago
    const [[ultimoPago]] = await db.query(
      `
      SELECT fecha_pago
      FROM estado_financiero
      WHERE conductor_id = ?
        AND estado_pago = 'PAGADO'
      ORDER BY fecha_pago DESC
      LIMIT 1
      `,
      [conductor_id]
    );

   res.json({
  pendiente: Number(pendiente.total) || 0,
  pagado: Number(pagado.total) || 0,
  ultimo_pago: ultimoPago?.fecha_pago || null,
  
});

  } catch (error) {
    console.error("ERROR RESUMEN FINANCIERO:", error);
    res.status(500).json({ message: "Error al obtener resumen financiero" });
    console.log("RESUMEN FINANCIERO:", data);
  }
};
export const getGuiasPendientesMovil = async (req, res) => {
  try {
     console.log("BACKEND QUERY PARAMS:", req.query);
    const { conductor_id, inicio, fin } = req.query;

    if (!conductor_id || !inicio || !fin) {
      return res.status(400).json({
        message: "Parámetros incompletos",
      });
    }

    const [rows] = await db.query(
      `
      SELECT
        DATE(created_at) AS fecha,
        numero_guia,
        precio
      FROM estado_financiero
      WHERE conductor_id = ?
        AND estado_pago = 'PENDIENTE'
        AND DATE(created_at) BETWEEN ? AND ?
      ORDER BY created_at DESC
      `,
      [conductor_id, inicio, fin]
    );

    const total = rows.reduce(
      (sum, r) => sum + Number(r.precio),
      0
    );

    res.json({ items: rows, total });
  } catch (error) {
    console.error("ERROR PENDIENTES:", error);
    res.status(500).json({
      message: "Error al obtener pendientes",
    });
  }
};

export const getGuiasPagadasMovil = async (req, res) => {
  try {
    const { conductor_id, inicio, fin } = req.query;

    const [rows] = await db.query(
      `
      SELECT
        fecha_pago AS fecha,
        numero_guia,
        metodo_pago,
        numero_metodo_pago,
        precio
      FROM estado_financiero
      WHERE conductor_id = ?
        AND estado_pago = 'PAGADO'
        AND fecha_pago >= ?
        AND fecha_pago < DATE_ADD(?, INTERVAL 1 DAY)
      ORDER BY fecha_pago DESC
      `,
      [conductor_id, inicio, fin]
    );

    const total = rows.reduce(
      (sum, r) => sum + Number(r.precio),
      0
    );

    res.json({ items: rows, total });
  } catch (error) {
    console.error("ERROR GUIAS PAGADAS:", error);
    res.status(500).json({ message: "Error al obtener guías pagadas" });
  }
};

export const getResumenFinancieroMovil = async (req, res) => {
  try {
    const { conductor_id } = req.params;

    const [[pendiente]] = await db.query(
      `SELECT IFNULL(SUM(precio),0) AS total
       FROM estado_financiero
       WHERE conductor_id = ? AND estado_pago = 'PENDIENTE'`,
      [conductor_id]
    );

    const [[pagado]] = await db.query(
      `SELECT IFNULL(SUM(precio),0) AS total
       FROM estado_financiero
       WHERE conductor_id = ? AND estado_pago = 'PAGADO'`,
      [conductor_id]
    );

    const [[ultimo]] = await db.query(
      `SELECT MAX(fecha_pago) AS ultimo_pago
       FROM estado_financiero
       WHERE conductor_id = ? AND estado_pago = 'PAGADO'`,
      [conductor_id]
    );

    res.json({
      pendiente: pendiente.total,
      pagado: pagado.total,
      ultimo_pago: ultimo.ultimo_pago,
    });
  } catch (error) {
    console.error("ERROR RESUMEN:", error);
    res.status(500).json({ message: "Error resumen financiero" });
  }
};
