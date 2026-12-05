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

La primera ejecución tarda unos minutos porque construye las imágenes. Al arrancar, la API aplica las migraciones pendientes y, si la base está vacía, carga los datos iniciales: cuentas de demostración, colores y tipografías por defecto, la materia con sus unidades y temas, el banner y la galería.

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

## Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Profesor | `profesor@example.com` | `profesor123` |
| Estudiante | `estudiante@example.com` | `estudiante123` |

También se puede crear una cuenta nueva desde el registro, eligiendo el rol.

## API

API REST con JSON bajo `/api`. La sesión viaja en la cookie `token` (JWT HS256, `HttpOnly`, `SameSite=Lax`, 7 días) que devuelven el login y el registro. Las rutas marcadas como "Profesor" exigen esa sesión con rol profesor: sin sesión responden `401` y con rol estudiante, `403`.

| Método y ruta | Acceso | Descripción |
| --- | --- | --- |
| `POST /api/auth/register` | Público | Crea una cuenta `{name, email, password, role}` y abre sesión |
| `POST /api/auth/login` | Público | Inicia sesión `{email, password}` |
| `POST /api/auth/logout` | Público | Cierra la sesión (borra la cookie) |
| `GET /api/auth/me` | Sesión | Usuario de la sesión actual |
| `GET /api/settings` | Público | Colores del sitio y tipografía activa |
| `PUT /api/settings/colors` | Profesor | Guarda los 5 colores `{primary, secondary, accent, background, text}` |
| `GET /api/fonts` | Profesor | Tipografías registradas (máximo 3), con el nombre de quien subió cada una |
| `POST /api/fonts` | Profesor | Sube una tipografía (multipart: `file`, `name`, `sizeTitle`, `sizeSubtitle`, `sizeParagraph`) |
| `PATCH /api/fonts/:id` | Profesor | Cambia el nombre o los tamaños |
| `POST /api/fonts/:id/activate` | Profesor | Activa una tipografía (solo una activa por materia) |
| `DELETE /api/fonts/:id` | Profesor | Elimina una tipografía inactiva y su archivo |
| `GET /api/course` | Público | Datos de la materia y unidades con sus temas |
| `PUT /api/course` | Profesor | Guarda los datos de la materia y los textos del banner |
| `POST /api/course/banner` | Profesor | Reemplaza la imagen del banner (multipart: `image`) |
| `POST /api/units` | Profesor | Crea una unidad al final |
| `PUT /api/units/order` | Profesor | Reordena y renumera las unidades `{ids}` |
| `PUT /api/units/:id` | Profesor | Edita número, título, descripción o publicación |
| `DELETE /api/units/:id` | Profesor | Elimina una unidad con sus temas |
| `POST /api/units/:id/topics` | Profesor | Agrega un tema a la unidad |
| `PUT /api/topics/:id` | Profesor | Edita un tema |
| `DELETE /api/topics/:id` | Profesor | Elimina un tema |
| `GET /api/gallery` | Público | Imágenes de la galería en orden |
| `POST /api/gallery` | Profesor | Sube una imagen (multipart: `image`, `title`, `caption`) |
| `PUT /api/gallery/order` | Profesor | Reordena la galería `{ids}` |
| `PUT /api/gallery/:id` | Profesor | Edita el título o el pie de foto |
| `DELETE /api/gallery/:id` | Profesor | Elimina una imagen y su archivo |

Los errores tienen siempre la forma `{ "error": { "message": "...", "fields": { "campo": "..." } } }`, con mensajes en español; `fields` aparece cuando hay errores de validación por campo. Las tipografías aceptan `.ttf`, `.otf`, `.woff` y `.woff2` de hasta 5 MB, y las imágenes JPG, PNG o WebP de hasta 8 MB. La API valida la extensión y la firma del archivo, lo guarda con un nombre aleatorio en `uploads/fonts`, `uploads/gallery` o `uploads/banner`, y lo borra al eliminarlo o reemplazarlo. Las URLs de archivos se devuelven como rutas relativas `/uploads/...`.

Para probar el formulario de tipografías hay tres fuentes de ejemplo con su licencia en [`ejemplos/fuentes/`](ejemplos/fuentes).

## Modelo de datos

La base tiene siete tablas y gira alrededor de la materia (`course`, con los datos de la materia y el banner): su configuración de colores (`site_settings`, relación 1 a 1), sus tipografías (`fonts`), sus unidades (`units`, cada una con sus `topics`) y su galería (`gallery_images`) la referencian con `course_id` y se eliminan en cascada con ella. Los usuarios (`users`) quedan como autores de las tipografías y de las imágenes que suben (`created_by`). Por ahora hay una sola materia y la API trabaja con ella.

Las reglas importantes viven en la propia base: claves foráneas, `CHECK` de colores y rangos, el enum `user_role` y un índice único parcial que permite una sola tipografía activa por materia. El diagrama entidad-relación, con las relaciones y su cardinalidad, y la explicación de cada regla están en [docs/diagrama-er.md](docs/diagrama-er.md).

Cada cambio de esquema es una migración versionada en `api/drizzle/`, generada con `npm run db:generate` y aplicada al arrancar la API. Una migración aplicada no se edita: los cambios van en una nueva (por ejemplo, `0001_course_relations.sql` relaciona las tablas con la materia sobre el esquema de `0000_initial_schema.sql`).

## Variables de entorno

El proyecto funciona sin archivo `.env`, porque `docker-compose.yml` define valores por defecto. Para cambiarlos (por ejemplo, si un puerto está ocupado), copia `.env.example` como `.env` y edita los valores.

`JWT_SECRET` se comparte entre la API, que firma el token de sesión, y la web, que lo verifica para proteger las vistas por rol; ambas usan el mismo valor por defecto. `COOKIE_SECURE=true` agrega el atributo `Secure` a la cookie y solo debe activarse si el sitio se sirve con HTTPS.

## Estructura de carpetas

```
.
├── api/                     API REST (Express + Drizzle)
│   ├── drizzle/             Migraciones generadas por drizzle-kit
│   ├── seed/assets/         Fuentes e imágenes que copia el seed
│   ├── src/
│   │   ├── config/env.ts    Variables de entorno validadas con zod
│   │   ├── db/              Cliente, esquema, migraciones y seed
│   │   ├── lib/             Sesión, subidas, validación y formato de respuestas
│   │   ├── middleware/      Autenticación por rol y manejo de errores
│   │   ├── routes/          Rutas bajo /api
│   │   ├── app.ts           Configuración de Express
│   │   └── index.ts         Arranque del servidor
│   ├── test/                Pruebas de integración (vitest + supertest)
│   ├── drizzle.config.ts
│   └── Dockerfile
├── docs/                    Diagrama entidad-relación y créditos
├── ejemplos/fuentes/        Tipografías de ejemplo para probar la carga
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
| `npm test` | Ejecuta las pruebas de integración |
| `npm run db:generate` | Genera una migración a partir de `src/db/schema.ts` |
| `npm run db:migrate` | Aplica las migraciones pendientes |
| `npm run db:seed` | Carga los datos iniciales en las tablas vacías (no duplica datos) |

Las pruebas usan una base aparte, `metodos_cuantitativos_test`, en el mismo PostgreSQL de Docker: se crea sola y se recrea con las migraciones en cada ejecución. Solo necesitan la base levantada (`docker compose up -d db`); para usar otra, define `TEST_DATABASE_URL` (el nombre de la base debe terminar en `_test`).

En la web, `npm run lint` revisa el código con ESLint y `npx shadcn@latest add <componente>` agrega nuevos componentes de shadcn/ui.

## Créditos

Las fotografías (CC0) y las tipografías (SIL Open Font License) se detallan en [docs/creditos.md](docs/creditos.md).

## Licencia

Distribuido bajo la licencia MIT. Consulta el archivo [LICENSE](LICENSE).
