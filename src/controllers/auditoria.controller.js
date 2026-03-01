import { db } from "../config/db.js";

/* =========================
   LISTAR AUDITORÍA (WEB)
========================= */
export const listarAuditoria = async (req, res) => {
  try {
    const {
      entidad,
      tipo_operacion,
      usuario,
      fecha_inicio,
      fecha_fin,
    } = req.query;

    let sql = `
      SELECT
        id,
        entidad,
        identificador_entidad,
        campo_modificado,
        valor_anterior,
        valor_nuevo,
        tipo_operacion,
        usuario_modificador,
        fecha_modificacion
      FROM log_auditoria
      WHERE 1 = 1
    `;

    const params = [];

    if (entidad) {
      sql += " AND entidad = ?";
      params.push(entidad);
    }

    if (tipo_operacion) {
      sql += " AND tipo_operacion = ?";
      params.push(tipo_operacion);
    }

    if (usuario) {
      sql += " AND usuario_modificador LIKE ?";
      params.push(`%${usuario}%`);
    }

    if (fecha_inicio && fecha_fin) {
      sql += " AND DATE(fecha_modificacion) BETWEEN ? AND ?";
      params.push(fecha_inicio, fecha_fin);
    }

    sql += " ORDER BY fecha_modificacion DESC";

    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (error) {
    console.error("ERROR AUDITORÍA:", error);
    res.status(500).json({ message: "Error al obtener auditoría" });
  }
};

/* =========================
   REGISTRAR AUDITORÍA (REUTILIZABLE)
========================= */
export const registrarAuditoria = async ({
  entidad,
  identificador_entidad,
  campo_modificado,
  valor_anterior,
  valor_nuevo,
  tipo_operacion,
  usuario_modificador,
}) => {
  try {
    await db.query(
      `
      INSERT INTO log_auditoria
      (entidad, identificador_entidad, campo_modificado,
       valor_anterior, valor_nuevo, tipo_operacion, usuario_modificador)
      VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
      [
        entidad,
        identificador_entidad,
        campo_modificado,
        valor_anterior,
        valor_nuevo,
        tipo_operacion,
        usuario_modificador,
      ]
    );
  } catch (error) {
    console.error("ERROR REGISTRANDO AUDITORÍA:", error);
  }
};
export const listarUsuariosAuditoria = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT DISTINCT usuario_modificador
      FROM log_auditoria
      WHERE usuario_modificador IS NOT NULL
      ORDER BY usuario_modificador
    `);

    res.json(rows);
  } catch (error) {
    res.status(500).json({ message: "Error al obtener usuarios de auditoría" });
  }
};
