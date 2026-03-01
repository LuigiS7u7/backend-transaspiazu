import { Router } from "express";
import {
  getVehiculos,
  createVehiculo,
  updateVehiculo,
  deleteVehiculo,
} from "../controllers/vehiculos.controller.js";

const router = Router();

router.get("/", getVehiculos);
router.post("/", createVehiculo);
router.put("/:id", updateVehiculo);
router.delete("/:id", deleteVehiculo);

export default router;
