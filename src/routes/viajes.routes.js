import { Router } from "express";
import {
  createViaje,
  getViajeAsignadoPorCedula,
  getAllViajes,
  updateViaje,
  deleteViaje,
  actualizarEstadoViaje,
  getRutasAsignadas
} from "../controllers/viajes.controller.js";

const router = Router();


// Ruta para móvil
router.get(
  "/asignado/cedula/:cedula",
  getViajeAsignadoPorCedula
);

/* =============================
   CRUD GENERAL
============================= */

router.post("/", createViaje);
router.get("/", getAllViajes);
router.put("/:id", updateViaje);
router.delete("/:id", deleteViaje);
router.put("/estado/:viaje_id", actualizarEstadoViaje);
router.get("/rutas-asignadas/:conductorId", getRutasAsignadas);


export default router;


