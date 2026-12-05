# Métodos Cuantitativos

Sitio web de la materia Métodos Cuantitativos, desarrollado como proyecto de la asignatura Interfaces de Usuario. Contará con inicio de sesión por roles (profesor y estudiante) y con un módulo en el que el profesor podrá personalizar los colores, la tipografía, la galería y el contenido del sitio.

> Estado actual: estructura base del proyecto, con la web, la API y la base de datos conectadas de punta a punta.

## Stack

- **Web:** Next.js 16 (App Router, TypeScript), Tailwind CSS 4, shadcn/ui (estilo `base-nova`, sobre Base UI) y lucide-react.
- **API:** Node.js 22, Express 5 y TypeScript, con Drizzle ORM, zod, bcryptjs, jose (JWT), multer, helmet, morgan, cors y cookie-parser.
- **Base de datos:** PostgreSQL 17.
- **Contenedores:** Docker Compose.

## Requisitos

- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (incluye Docker Compose).
- Para desarrollar sin Docker: Node.js 22 y npm.

## Cómo levantar el proyecto

```bash
docker compose up --build
```

La primera ejecución tarda unos minutos porque construye las imágenes. Al arrancar, la API aplica las migraciones pendientes.

Para detener los servicios:

```bash
docker compose down
```

Los datos de la base y los archivos subidos se guardan en los volúmenes `db_data` y `uploads`, así que se conservan entre reinicios. `docker compose down -v` los elimina.

## URLs

| Servicio | URL |
| --- | --- |
| Web | http://localhost:3000 |
| API | http://localhost:4000 |
| Estado de la API | http://localhost:4000/api/health |
| PostgreSQL | `localhost:5433` (usuario `postgres`, contraseña `postgres`, base `metodos_cuantitativos`) |

La web reenvía las rutas `/api/*` y `/uploads/*` a la API, de modo que el navegador solo se comunica con `http://localhost:3000`.

## Variables de entorno

El proyecto funciona sin archivo `.env`, porque `docker-compose.yml` define valores por defecto. Para cambiarlos (por ejemplo, si un puerto está ocupado), copia `.env.example` como `.env` y edita los valores.

## Estructura de carpetas

```
.
├── api/                     API REST (Express + Drizzle)
│   ├── drizzle/             Migraciones generadas por drizzle-kit
│   ├── src/
│   │   ├── config/env.ts    Variables de entorno validadas con zod
│   │   ├── db/              Cliente, esquema, migraciones y seed
│   │   ├── middleware/      Manejo de errores
│   │   ├── routes/          Rutas bajo /api
│   │   ├── app.ts           Configuración de Express
│   │   └── index.ts         Arranque del servidor
│   ├── drizzle.config.ts
│   └── Dockerfile
├── web/                     Frontend (Next.js)
│   ├── public/              Archivos estáticos
│   ├── src/
│   │   ├── app/             Páginas y layouts (App Router)
│   │   ├── components/ui/   Componentes de shadcn/ui
│   │   └── lib/             Utilidades
│   ├── components.json      Configuración de shadcn/ui
│   ├── next.config.ts
│   └── Dockerfile
├── docker-compose.yml
└── .env.example
```

## Desarrollo sin Docker

Para trabajar con recarga automática, levanta solo la base de datos en Docker y ejecuta la API y la web con Node.js, cada una en su propia terminal:

```bash
# Base de datos (PostgreSQL en el puerto 5433)
docker compose up -d db

# API en http://localhost:4000
cd api
npm install
npm run dev

# Web en http://localhost:3000
cd web
npm install
npm run dev
```

La API se conecta por defecto a `postgres://postgres:postgres@localhost:5433/metodos_cuantitativos`. Si cambiaste las credenciales o el puerto de la base, crea `api/.env` con el valor de `DATABASE_URL` que corresponda.

Scripts de la API:

| Script | Descripción |
| --- | --- |
| `npm run dev` | Servidor de desarrollo con recarga automática |
| `npm run build` | Compila TypeScript en `dist/` |
| `npm start` | Ejecuta la versión compilada |
| `npm run db:generate` | Genera una migración a partir de `src/db/schema.ts` |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:seed` | Carga los datos iniciales |

En la web, `npm run lint` revisa el código con ESLint y `npx shadcn@latest add <componente>` agrega nuevos componentes de shadcn/ui.

## Licencia

Distribuido bajo la licencia MIT. Consulta el archivo [LICENSE](LICENSE).
