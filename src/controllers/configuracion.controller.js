import { db } from "../config/db.js";



export const updateConfiguracion = async (req, res) => {
  const { intervalo_horas, estado_financiero } = req.body;

  await db.query(`
    UPDATE configuracion_notificaciones
    SET intervalo_horas = ?, estado_financiero = ?, fecha_modificacion = NOW()
  `, [intervalo_horas, estado_financiero]);

  res.json({ message: "Configuración actualizada" });
};
export const getConfiguracion = (req, res) => {
  res.json({ message: "Configuración del sistema" });
};

export const updateIntervaloNotificaciones = (req, res) => {
  res.json({ message: "Intervalo actualizado", data: req.body });
};

export const updateEstadoFinancieroNotificacion = (req, res) => {
  res.json({ message: "Estado financiero de notificación actualizado" });
};
