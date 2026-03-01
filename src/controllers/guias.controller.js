import { db } from "../config/db.js";

/* ===============================
   GUÍAS POR RANGO (MÓVIL)
================================ */
export const getGuiasPorRango = async (req, res) => {
  const { conductor_id, inicio, fin } = req.query;

  try {
    const [rows] = await db.query(
      `
      SELECT
        b.id,
        DATE(b.fecha_registro) AS fecha,
        b.numero_guia,
        COALESCE(ef.estado_pago, 'PENDIENTE') AS estado_pago,
        b.foto_guia
      FROM bitacoras b
      LEFT JOIN estado_financiero ef
        ON ef.numero_guia = b.numero_guia
       AND ef.conductor_id = b.conductor_id
      WHERE b.conductor_id = ?
        AND DATE(b.fecha_registro) BETWEEN ? AND ?
      ORDER BY b.fecha_registro DESC
      `,
      [conductor_id, inicio, fin]
    );

    res.json(rows);
  } catch (error) {
    console.error("ERROR GUIAS RANGO:", error);
    res.status(500).json({ message: "Error al obtener guías" });
  }
};

