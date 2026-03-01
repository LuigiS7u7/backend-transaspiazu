import { Router } from "express";
import {
  crearNotificacion,
  listarNotificaciones,
  obtenerNotificacionesPorConductor,
  obtenerDatosNotificacion,
  marcarNotificacionesLeidas,
  contarNotificacionesPendientes
} from "../controllers/notificaciones.controller.js";



const router = Router();

// WEB
router.post("/", crearNotificacion);
router.get("/", listarNotificaciones);
router.get("/datos", obtenerDatosNotificacion);

// MÓVIL
router.get("/conductor/:conductor_id", obtenerNotificacionesPorConductor);
router.put("/leidas/:conductor_id", marcarNotificacionesLeidas);
router.get("/contador/:conductor_id", contarNotificacionesPendientes);



export default router;


