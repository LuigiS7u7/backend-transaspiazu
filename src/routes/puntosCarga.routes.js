import { Router } from "express";
import {
  getPuntosCarga,
  createPuntoCarga,
  updatePuntoCarga,
  deletePuntoCarga
} from "../controllers/puntosCarga.controller.js";

const router = Router();

router.get("/", getPuntosCarga);
router.post("/", createPuntoCarga);
router.put("/:id", updatePuntoCarga);
router.delete("/:id", deletePuntoCarga);


export default router;

