import express from "express";
import cors from "cors";

import usuariosRoutes from "./routes/usuarios.routes.js";
import viajesRoutes from "./routes/viajes.routes.js";
import bitacorasRoutes from "./routes/bitacoras.routes.js";
import financieroRoutes from "./routes/financiero.routes.js";
import configuracionRoutes from "./routes/configuracion.routes.js";
import notificacionesRoutes from "./routes/notificaciones.routes.js";
import auditoriaRoutes from "./routes/auditoria.routes.js";
import authRoutes from "./routes/auth.routes.js";
import path from "path";
import clientesRoutes from "./routes/clientes.routes.js";
import vehiculosRoutes from "./routes/vehiculos.routes.js";
import puntosCargaRoutes from "./routes/puntosCarga.routes.js";
import rutasRoutes from "./routes/rutas.routes.js";
import authUsuariosRoutes from "./routes/authUsuarios.routes.js";
import guiasRoutes from "./routes/guias.routes.js";
import dotenv from "dotenv";
dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/usuarios", usuariosRoutes);
app.use("/api/viajes", viajesRoutes);
app.use("/api/bitacoras", bitacorasRoutes);
app.use("/api/financiero", financieroRoutes);
app.use("/api/configuracion", configuracionRoutes);
app.use("/api/notificaciones", notificacionesRoutes);
app.use("/api/auditoria", auditoriaRoutes);
app.use("/api/auth", authRoutes);
app.use("/uploads", express.static(path.resolve("uploads")));
app.use("/api/clientes", clientesRoutes);
app.use("/api/vehiculos", vehiculosRoutes);
app.use("/api/puntos-carga", puntosCargaRoutes);
app.use("/api/rutas", rutasRoutes);
app.use("/api/auth-usuarios", authUsuariosRoutes);
app.use("/uploads", express.static("uploads"));
app.use("/api/guias", guiasRoutes);




export default app;
