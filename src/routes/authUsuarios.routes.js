import { Router } from "express";
import {
  getAuthUsuarios,
  createAuthUsuario,
  updateAuthUsuario,
  deleteAuthUsuario,
} from "../controllers/authUsuarios.controller.js";

const router = Router();

/* CRUD AUTH USUARIOS */
router.get("/", getAuthUsuarios);
router.post("/", createAuthUsuario);
router.put("/:id", updateAuthUsuario);
router.delete("/:id", deleteAuthUsuario);

export default router;
