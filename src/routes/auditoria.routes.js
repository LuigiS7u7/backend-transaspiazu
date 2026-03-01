import { Router } from "express";
import { listarAuditoria, listarUsuariosAuditoria } from "../controllers/auditoria.controller.js";

const router = Router();

/* =========================
   WEB – AUDITORÍA
========================= */
router.get("/", listarAuditoria);
router.get("/auditoria/usuarios", listarUsuariosAuditoria);

export default router;

