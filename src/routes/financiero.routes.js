import { Router } from "express";
import { createEstadoFinanciero,
   obtenerEstadosFinancieros,
  actualizarEstadoFinanciero,
  eliminarEstadoFinanciero,
  obtenerResumenFinancieroConductor,
  getGuiasPagadasMovil,
  getGuiasPendientesMovil,
  getResumenFinancieroMovil
 } from "../controllers/financiero.controller.js";
 import { upload } from "../middlewares/upload.js";

const router = Router();

//web
router.get("/", obtenerEstadosFinancieros);
//web
router.put("/:id", upload.single("foto_pago"), actualizarEstadoFinanciero);
//web
router.delete("/:id", eliminarEstadoFinanciero);
//web
router.post("/", upload.single("foto_pago"), createEstadoFinanciero);
/*router.get(
  "/resumen/conductor/:conductor_id",
  obtenerResumenFinancieroConductor
);*/
router.get("/resumen/:conductor_id", getResumenFinancieroMovil);
router.get("/pendientes", getGuiasPendientesMovil);
router.get("/pagadas", getGuiasPagadasMovil);

export default router;
