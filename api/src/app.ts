import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type Request, type Response } from "express";
import helmet from "helmet";
import morgan from "morgan";
import { z } from "zod";
import { env } from "./config/env.js";
import { uploadsRoot } from "./lib/uploads.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { authRouter } from "./routes/auth.js";
import { courseRouter } from "./routes/course.js";
import { fontsRouter } from "./routes/fonts.js";
import { galleryRouter } from "./routes/gallery.js";
import { healthRouter } from "./routes/health.js";
import { settingsRouter } from "./routes/settings.js";
import { topicsRouter } from "./routes/topics.js";
import { unitsRouter } from "./routes/units.js";

// Mensajes de validación por defecto en español.
z.config(z.locales.es());

export const app = express();

// Permite mostrar los archivos de /uploads desde el frontend.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
if (env.NODE_ENV !== "test") {
  app.use(
    morgan<Request, Response>(env.NODE_ENV === "production" ? "combined" : "dev", {
      // Evita llenar los logs con el healthcheck de Docker.
      skip: (req) => req.originalUrl === "/api/health",
    }),
  );
}
app.use(express.json());
app.use(cookieParser());

// Los archivos subidos tienen nombre aleatorio y nunca cambian: se pueden cachear.
app.use("/uploads", express.static(uploadsRoot, { index: false, immutable: true, maxAge: "1y" }));

app.use("/api/health", healthRouter);
app.use("/api/auth", authRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/fonts", fontsRouter);
app.use("/api/course", courseRouter);
app.use("/api/units", unitsRouter);
app.use("/api/topics", topicsRouter);
app.use("/api/gallery", galleryRouter);

app.use(notFoundHandler);
app.use(errorHandler);
