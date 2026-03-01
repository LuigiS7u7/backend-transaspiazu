import { Router } from "express";
import { getGuiasPorRango } from "../controllers/guias.controller.js";

const router = Router();

router.get("/rango", getGuiasPorRango);

export default router;
