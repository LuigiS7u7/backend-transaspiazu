import { Router } from "express";
import { createBitacora, getViajeActivoPorCedula,
  getBitacoras,
  updateBitacora,
  deleteBitacora,
  getBitacorasPorRango,
  getBitacoraById,
getConductorPorCedula,
obtenerGuiasPorConductor
} from "../controllers/bitacoras.controller.js";
import { upload } from "../middlewares/upload.js";

const router = Router();

router.post("/", upload.single("foto_guia"), createBitacora);


router.get("/viaje/cedula/:cedula", getViajeActivoPorCedula);
router.get("/conductor/cedula/:cedula", getConductorPorCedula);
router.get("/rango", getBitacorasPorRango);


router.get("/", getBitacoras);
router.get("/:id", getBitacoraById);
router.put("/:id", upload.single("foto_guia"), updateBitacora);
router.delete("/:id", deleteBitacora);
router.get("/guias/:cedula", obtenerGuiasPorConductor);
export default router;

