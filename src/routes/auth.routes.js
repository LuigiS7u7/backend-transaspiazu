import { Router } from "express";
import { login,
    
recuperarPassword,
obtenerPerfil,
validarTokenReset,
resetPassword
} from "../controllers/auth.controller.js";

const router = Router();

router.post("/login", login);
router.post("/recuperar", recuperarPassword);
router.get("/perfil/:id", obtenerPerfil);
router.get("/reset/:token", validarTokenReset);
router.post("/reset-password/:token", resetPassword);


export default router;
