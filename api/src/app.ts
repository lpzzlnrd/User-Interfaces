import path from "node:path";
import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Request, type Response } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { healthRouter } from "./routes/health.js";

export const app = express();

// Permite mostrar los archivos de /uploads desde el frontend.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
app.use(
  morgan<Request, Response>(env.NODE_ENV === "production" ? "combined" : "dev", {
    // Evita llenar los logs con el healthcheck de Docker.
    skip: (req) => req.originalUrl === "/api/health",
  }),
);
app.use(express.json());
app.use(cookieParser());

app.use("/uploads", express.static(path.resolve(env.UPLOADS_DIR)));
app.use("/api/health", healthRouter);

app.use(notFoundHandler);
app.use(errorHandler);
