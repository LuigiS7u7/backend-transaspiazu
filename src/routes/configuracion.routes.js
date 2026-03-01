import { Router } from "express";
import {
  getConfiguracion,
  updateIntervaloNotificaciones,
  updateEstadoFinancieroNotificacion
} from "../controllers/configuracion.controller.js";

const router = Router();

router.get("/", getConfiguracion);

// modificar intervalo de horas
router.put("/intervalo", updateIntervaloNotificaciones);

// modificar estado financiero (pagado)
router.put("/estado-financiero", updateEstadoFinancieroNotificacion);

export default router;
