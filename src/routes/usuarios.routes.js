import { Router } from "express";
import { createUsuario,  
    getUsuarios,
  updateUsuario,
  deleteUsuario,
  obtenerConductores,
  obtenerPerfil,
  activarUsuario
} from "../controllers/usuarios.controller.js";

const router = Router();

router.post("/", createUsuario);
router.get("/", getUsuarios);
router.put("/:id", updateUsuario);
router.delete("/:id", deleteUsuario);
router.get("/conductores", obtenerConductores);
router.get("/perfil/:id", obtenerPerfil);
router.put("/activar/:id", activarUsuario);
export default router;

