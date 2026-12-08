import path from "node:path";
import type { NextConfig } from "next";

// Los rewrites se fijan durante el build; en Docker API_URL llega como build arg.
const apiUrl = process.env.API_URL ?? "http://localhost:4000";

// Sin cacheComponents: cada página se renderiza por petición y el layout
// inyecta el tema guardado antes de pintar (sin parpadeo de colores).
const nextConfig: NextConfig = {
  output: "standalone",
  // La raíz del proyecto es esta carpeta (también en Docker, /app). Fijarla evita
  // que Next la deduzca por otro package-lock.json en una carpeta superior.
  outputFileTracingRoot: path.resolve(__dirname),
  // Evita que next dev genere archivos adicionales en el proyecto.
  agentRules: false,
  experimental: {
    agentUpgrade: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // Las imágenes subidas llegan ya listas desde el servidor de imágenes (puerto 8500),
  // que el navegador consulta directo; dentro de Docker la web no lo alcanza por
  // localhost, así que no pasan por el optimizador de Next.
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
