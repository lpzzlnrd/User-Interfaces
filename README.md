# Métodos Cuantitativos

Sitio web de la materia Métodos Cuantitativos, desarrollado como proyecto de la asignatura Interfaces de Usuario. Presenta la materia con un header, un banner, la descripción del curso, las unidades con sus temas, una galería de fotos y un footer. Tiene registro e inicio de sesión con dos roles:

- **Estudiante:** ve todo el contenido en modo de solo lectura; las unidades sin publicar aparecen con candado como «Disponible próximamente».
- **Profesor:** ve la misma página con un modo profesor. Desde «Editar página» cambia el banner, los datos de la materia, las unidades, los temas y la galería, y desde el botón de configuración «Apariencia» cambia los colores del sitio (con paletas sugeridas) y la tipografía (formulario con archivo y tamaños, tabla de registro y una sola fuente activa).

Cada cambio confirma con un aviso o sugiere cómo mejorarlo, y las acciones que borran datos piden confirmación.

![Página pública](docs/capturas/publica.webp)

## Contenido

- [Capturas](#capturas)
- [Stack](#stack)
- [Cómo levantar el proyecto](#cómo-levantar-el-proyecto)
- [Cuentas de demostración](#cuentas-de-demostración)
- [Guía rápida del profesor](#guía-rápida-del-profesor)
- [Requisitos de la evaluación](#requisitos-de-la-evaluación)
- [Pruebas](#pruebas)
- [API](#api)
- [Modelo de datos](#modelo-de-datos)
- [Variables de entorno](#variables-de-entorno)
- [Estructura de carpetas](#estructura-de-carpetas)
- [Créditos](#créditos)

## Capturas

| Inicio de sesión | Registro eligiendo el rol |
| --- | --- |
| ![Inicio de sesión](docs/capturas/login.webp) | ![Registro con el selector de rol](docs/capturas/registro.webp) |

| Vista del estudiante | Vista del profesor |
| --- | --- |
| ![Unidades en la vista del estudiante, con las no publicadas bloqueadas](docs/capturas/estudiante.webp) | ![Vista del profesor con la franja de modo profesor y el botón Apariencia](docs/capturas/profesor.webp) |

| Apariencia: colores y paletas sugeridas | Apariencia: tabla de tipografías |
| --- | --- |
| ![Panel de Apariencia con las paletas sugeridas](docs/capturas/apariencia-colores.webp) | ![Pestaña Tipografía con la tabla de registro](docs/capturas/apariencia-tipografia.webp) |

| Modo edición | Editor del contenido |
| --- | --- |
| ![Zona de la materia con su pestaña Editar](docs/capturas/modo-edicion.webp) | ![Panel para editar unidades y temas](docs/capturas/editor-contenido.webp) |

| Móvil | Galería en móvil (2 columnas) |
| --- | --- |
| ![Página pública en un teléfono](docs/capturas/movil.webp) | ![Galería en dos columnas en un teléfono](docs/capturas/movil-galeria.webp) |

Las capturas se generan con Playwright (`npm run capturas` en `e2e/`, con el sitio levantado).

## Stack

- **Web:** Next.js 16 (App Router, TypeScript), Tailwind CSS 4, shadcn/ui (estilo `base-nova`, sobre Base UI), lucide-react y sonner.
- **API:** Node.js 22, Express 5 y TypeScript, con Drizzle ORM, zod, bcryptjs, jose (JWT), multer, helmet, morgan, cors y cookie-parser.
- **Base de datos:** PostgreSQL 17.
- **Contenedores:** Docker Compose, con nginx como servidor de imágenes y tipografías.
- **Pruebas:** vitest y supertest en la API; Playwright y axe-core de punta a punta.

## Cómo levantar el proyecto

Requisitos: [Docker Desktop](https://www.docker.com/products/docker-desktop/) (incluye Docker Compose). Para desarrollar sin Docker o correr las pruebas, además Node.js 22 y npm.

### Con Docker Compose (todo el proyecto)

```bash
docker compose up --build
```

Levanta cuatro contenedores: `db` (PostgreSQL), `api` (Express), `media` (nginx, servidor de imágenes y tipografías) y `web` (Next.js). La primera ejecución tarda unos minutos porque construye las imágenes. Al arrancar, la API aplica las migraciones pendientes y, si la base está vacía, carga los datos iniciales: cuentas de demostración, colores y tipografías por defecto, la materia con sus unidades y temas, el banner y la galería.

| Servicio | URL |
| --- | --- |
| Web | http://localhost:3000 |
| API | http://localhost:4000 |
| Estado de la API | http://localhost:4000/api/health |
| Imágenes y tipografías | http://localhost:8500 (por ejemplo `http://localhost:8500/gallery/<archivo>.webp`) |
| Estado del servidor de imágenes | http://localhost:8500/health |
| PostgreSQL | `localhost:5433` (usuario `postgres`, contraseña `postgres`, base `metodos_cuantitativos`) |

La web reenvía las rutas `/api/*` a la API, de modo que las cookies de sesión son del mismo origen. Las imágenes y las tipografías subidas no pasan por la API: las sirve el contenedor `media` en el puerto 8500, y la API devuelve sus URLs absolutas (`MEDIA_URL`). Así los archivos que suben los usuarios quedan en otro origen, aislados del sitio. `media` es de solo lectura y responde con CORS para que el navegador pueda cargar las fuentes.

Los archivos subidos se guardan en la carpeta `api/uploads` del proyecto: la API la usa tanto en Docker como con `npm run dev`, y `media` la publica. Así la base y los archivos nunca quedan desincronizados aunque se alterne entre los dos modos.

Para detener los servicios usa `docker compose down`. Los datos de la base se guardan en el volumen `db_data` y los archivos en `api/uploads`, así que se conservan entre reinicios. Para empezar de cero, ejecuta `docker compose down -v` y borra el contenido de `api/uploads`; el próximo arranque vuelve a cargar los datos iniciales.

### Desarrollo (recarga automática)

Levanta la base de datos y el servidor de imágenes en Docker, y ejecuta la API y la web con Node.js, cada una en su propia terminal:

```bash
# Base de datos (PostgreSQL en el puerto 5433) y servidor de imágenes (puerto 8500)
docker compose up -d db media

# API en http://localhost:4000
cd api
npm install
npm run dev

# Web en http://localhost:3000
cd web
npm install
npm run dev
```

La API se conecta por defecto a `postgres://postgres:postgres@localhost:5433/metodos_cuantitativos` y crea las tablas al arrancar. Si la base tiene las tablas pero no la materia, `npm run db:seed` en `api/` carga los datos que falten. Si cambiaste las credenciales o el puerto de la base, crea `api/.env` con el valor de `DATABASE_URL` que corresponda.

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

En la web, `npm run lint` revisa el código con ESLint, `npx tsc --noEmit` revisa los tipos y `npx shadcn@latest add <componente>` agrega nuevos componentes de shadcn/ui.

## Cuentas de demostración

| Rol | Correo | Contraseña |
| --- | --- | --- |
| Profesor | `profesor@example.com` | `profesor123` |
| Estudiante | `estudiante@example.com` | `estudiante123` |

En `/login`, «Probar con una cuenta de demostración» completa el formulario con cualquiera de las dos. También se puede crear una cuenta nueva en `/registro`, eligiendo el rol. Las rutas están protegidas por rol: `/profesor` es solo para profesores, `/estudiante` solo para estudiantes, y quien no inició sesión vuelve al login.

## Guía rápida del profesor

1. Inicia sesión con la cuenta de profesor. Llegas a `/profesor`: la misma página que ven tus estudiantes, con la franja «Modo profesor».
2. **Editar la página.** Activa el interruptor «Editar página». Cada bloque muestra su pestaña «Editar …» (en escritorio, al pasar el mouse; en móvil, siempre):
   - **Banner:** imagen (JPG, PNG o WebP de hasta 8 MB), título, subtítulo y cuánto oscurecer la foto, con vista previa en vivo.
   - **Materia y pie de página:** nombre, código, descripción, profesor, correo y horario.
   - **Contenido:** crea, edita, publica u oculta, ordena con las flechas y elimina unidades; agrega, edita y elimina sus temas. Las unidades ocultas se ven con candado para los estudiantes. Al eliminar una unidad, las siguientes se renumeran solas.
   - **Galería:** sube fotos con título y pie, edítalas, cámbialas de orden y elimínalas.

   Los cambios se guardan al instante y cada uno confirma con un aviso. Eliminar siempre pide confirmación.
3. **Apariencia** (botón con el ícono de engranaje en el header):
   - **Colores:** cambia los cinco colores (primario, secundario, acento, fondo y texto) con el selector o con el código `#RRGGBB`. Al cambiar uno aparecen las **paletas sugeridas** (análoga, complementaria, triádica y monocromática a partir de tu color, más cuatro paletas listas), cada una con una vista previa en miniatura. El verificador «¿Se lee bien?» avisa si algún contraste queda bajo y ofrece corregirlo. Los cambios se ven en el sitio al instante y los estudiantes los ven al pulsar «Guardar colores».
   - **Tipografía:** registra una fuente con su archivo (`.ttf`, `.otf`, `.woff` o `.woff2` de hasta 5 MB) y los tamaños de título (24 a 96 px), subtítulo (14 a 48 px) y párrafo (12 a 28 px), con vista previa antes de guardarla. En la tabla, cada nombre se escribe con su propia fuente; marca la activa (solo una a la vez), edita sus tamaños o elimina las que no estén en uso. Se admiten hasta 3 tipografías. En [`ejemplos/fuentes/`](ejemplos/fuentes) hay tres fuentes con licencia libre para probar.

## Requisitos de la evaluación

| Requisito | Dónde se cumple |
| --- | --- |
| Escoger una plantilla (debe de obtener como mínimo header) | Plantilla «Natural cálida» con header flotante translúcido: logo, secciones de la página y acceso o menú de la cuenta ([`site-header.tsx`](web/src/components/site/site-header.tsx)); en móvil, menú lateral ([`mobile-nav.tsx`](web/src/components/site/mobile-nav.tsx)). |
| Banner (imagen representativa de la materia) | Banner con la ilustración del aula virtual de la materia, título y subtítulo ([`hero-banner.tsx`](web/src/components/site/hero-banner.tsx)); el profesor cambia la imagen, los textos y el oscurecido ([`banner-editor.tsx`](web/src/components/professor/editing/banner-editor.tsx)). |
| Galería de fotos | Galería de la materia con visor navegable con el teclado ([`gallery.tsx`](web/src/components/site/gallery.tsx), [`gallery-lightbox.tsx`](web/src/components/site/gallery-lightbox.tsx)); el profesor sube, edita, ordena y elimina fotos ([`gallery-editor.tsx`](web/src/components/professor/editing/gallery-editor.tsx)). |
| Footer | Pie con datos de la materia, contacto del profesor y enlaces ([`site-footer.tsx`](web/src/components/site/site-footer.tsx)). |
| Realizar login de registro: Rol profesor, rol estudiante | `/registro` con selector de rol ([`register-form.tsx`](web/src/components/auth/register-form.tsx), [`role-selector.tsx`](web/src/components/auth/role-selector.tsx)) y `/login` ([`login-form.tsx`](web/src/components/auth/login-form.tsx)). La API guarda el rol y entrega la sesión en una cookie con JWT ([`auth.ts`](api/src/routes/auth.ts)). |
| Diferente vista del profesor y del estudiante | `/estudiante` (solo lectura, unidades no publicadas con candado) y `/profesor` (modo profesor, «Editar página» y «Apariencia») ([`app/estudiante`](web/src/app/estudiante/page.tsx), [`app/profesor`](web/src/app/profesor/page.tsx)). Cada ruta solo admite su rol ([`proxy.ts`](web/src/proxy.ts)) y la API exige el rol profesor para editar ([`middleware/auth.ts`](api/src/middleware/auth.ts)). |
| El profesor tiene la opción de modificar los colores | Pestaña Colores del módulo de Apariencia: cinco roles con selector y código hexadecimal, vista previa en vivo, restablecer y guardar ([`colors-panel.tsx`](web/src/components/professor/appearance/colors-panel.tsx), `PUT /api/settings/colors`). |
| Crear un módulo hacia la vista del profesor | Módulo «Apariencia del sitio», visible solo en `/profesor` ([`appearance-launcher.tsx`](web/src/components/professor/appearance/appearance-launcher.tsx)), más el modo edición de la página ([`professor-view.tsx`](web/src/components/professor/editing/professor-view.tsx)). |
| Sugerencia: colocar un símbolo de configuración | El botón del módulo usa el ícono de engranaje (`Settings` de Lucide) en el header. |
| Si se cambia el color de la plantilla: debe de salir un menú de sugerencia de la paleta de colores (no es necesario que salga la plantilla completa) | Al cambiar un color aparece «Paletas sugeridas»: cuatro armonías generadas desde ese color y cuatro paletas listas, cada una con una mini vista previa (barra, título, botón y tarjeta), sin la plantilla completa ([`palette-suggestions.tsx`](web/src/components/professor/appearance/palette-suggestions.tsx), [`palettes.ts`](web/src/lib/palettes.ts)). |
| Tipografía: Debe de haber un formulario que contenga un input file | Formulario «Registrar tipografía» con `input type="file"` para `.ttf`, `.otf`, `.woff` y `.woff2`, vista previa con la API FontFace ([`font-form.tsx`](web/src/components/professor/appearance/font-form.tsx), [`font-dropzone.tsx`](web/src/components/professor/appearance/font-dropzone.tsx)). La API valida la extensión, la firma y el peso del archivo ([`uploads.ts`](api/src/lib/uploads.ts)). |
| Crear tres inputs number para cambiar el tamaño de la fuente | Tres `input type="number"` con sus rangos ([`size-fields.tsx`](web/src/components/professor/appearance/size-fields.tsx)), validados también en la API y en la base (`CHECK`). |
| Un input para título, otro para subtítulos y otro para párrafo | Campos «Título» (24 a 96 px), «Subtítulo» (14 a 48 px) y «Párrafo» (12 a 28 px); el sitio aplica los tres tamaños de la fuente activa, con escalado en móvil. |
| Tabla de registro | Tabla «Tipografías registradas» con estado, nombre, muestra, tamaños, quién la registró y acciones ([`fonts-table.tsx`](web/src/components/professor/appearance/fonts-table.tsx)). |
| Nombre de la tipografía: Tiene que estar adaptada al tipo de tipografía | En la tabla, cada nombre se escribe con su propia fuente (`font-family` de la fuente registrada), junto a una muestra «Aa». |
| Debe salir una sugerencia o un check a la hora de realizar un cambio | Cada acción muestra un aviso con check (sonner) o una sugerencia: contraste bajo, jerarquía de tamaños, fuente sin serifa, límite de 3 tipografías, unidad publicada sin temas. Eliminar pide confirmación ([`notify.ts`](web/src/components/professor/appearance/notify.ts), [`delete-dialog.tsx`](web/src/components/professor/editing/delete-dialog.tsx)). |
| Selección de una sola tipografía | Radio de selección única en la tabla; la API activa en una transacción y la base lo garantiza con un índice único parcial ([`fonts.ts`](api/src/routes/fonts.ts), [diagrama ER](docs/diagrama-er.md)). |
| Backend en local con contenedores Docker | [`docker-compose.yml`](docker-compose.yml) con `db` (PostgreSQL 17), `api` (Express) y `web` (Next.js), con volúmenes para la base y los archivos subidos. |
| Responsive | Diseño para móvil, tableta y escritorio: menú lateral en móvil, galería en 2 columnas en móvil y 3 en escritorio, paneles a pantalla completa en móvil. Las pruebas e2e revisan 375, 768 y 1280 px sin desbordes horizontales. |
| Usar Bootstrap o Tailwind | Tailwind CSS 4 ([`globals.css`](web/src/app/globals.css)), con componentes de shadcn/ui. |
| Diseño simple: header, banner, galería de fotos de la materia del profesor con su contenido, y footer | Página de la materia ([`classroom-page.tsx`](web/src/components/site/classroom-page.tsx)): header, banner, «Sobre la materia», unidades con sus temas ([`units-content.tsx`](web/src/components/site/units-content.tsx)), galería y footer. |

Recomendaciones de diseño: todo el sitio usa una fuente con serifa (Lora por defecto, con respaldo serif del sistema), los párrafos van alineados a la izquierda y se admiten como máximo tres tipografías, con una sola activa.

## Pruebas

### API (vitest + supertest)

```bash
docker compose up -d db
cd api
npm test
```

Las pruebas de integración usan una base aparte, `metodos_cuantitativos_test`, en el mismo PostgreSQL de Docker: se crea sola y se recrea con las migraciones en cada ejecución, así que no tocan los datos del sitio. Para usar otra, define `TEST_DATABASE_URL` (el nombre de la base debe terminar en `_test`).

### De punta a punta (Playwright)

Las pruebas e2e viven en [`e2e/`](e2e) y corren contra el sitio levantado en http://localhost:3000, con Docker Compose o con el flujo de desarrollo.

```bash
cd e2e
npm install
npx playwright install chromium   # solo la primera vez
npm run test:e2e
```

Cubren los flujos de la evaluación:

| Archivo | Qué prueba |
| --- | --- |
| [`auth.spec.ts`](e2e/tests/auth.spec.ts) | Registro eligiendo el rol, validaciones, inicio y cierre de sesión, vista distinta por rol y rutas protegidas (en la web y en la API). |
| [`apariencia.spec.ts`](e2e/tests/apariencia.spec.ts) | Cambio de color con paletas sugeridas, guardar y recargar; registro de tipografías hasta el límite de 3, nombre escrito con su fuente, activación de una sola, edición de tamaños y eliminación con confirmación. |
| [`edicion.spec.ts`](e2e/tests/edicion.spec.ts) | Modo edición: banner y datos de la materia, galería (subir, editar, ordenar, eliminar) y contenido (unidades y temas, publicar, ordenar, eliminar y renumerar), con los avisos de confirmación. |
| [`accesibilidad.spec.ts`](e2e/tests/accesibilidad.spec.ts) | axe (WCAG 2.2 A y AA y buenas prácticas) y desbordes horizontales a 375, 768 y 1280 px en cada vista, panel, editor y diálogo. |

Las pruebas dejan los datos como estaban: guardan el estado al empezar y lo restauran por la API al terminar. Las cuentas que crea el registro usan el dominio `e2e.example.com` y se borran al final directamente en la base (`E2E_DATABASE_URL`, por defecto `postgres://postgres:postgres@localhost:5433/metodos_cuantitativos`). Para probar otra URL usa `E2E_BASE_URL`.

Otros scripts de `e2e/`: `npm run test:e2e:ui` abre el modo interactivo de Playwright, `npm run report` muestra el último reporte y `npm run capturas` regenera las imágenes de `docs/capturas/`.

## API

API REST con JSON bajo `/api`. La sesión viaja en la cookie `token` (JWT HS256, `HttpOnly`, `SameSite=Lax`, 7 días) que devuelven el login y el registro. Las rutas marcadas como «Profesor» exigen esa sesión con rol profesor: sin sesión responden `401` y con rol estudiante, `403`.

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
| `DELETE /api/units/:id` | Profesor | Elimina una unidad con sus temas y renumera las siguientes |
| `POST /api/units/:id/topics` | Profesor | Agrega un tema a la unidad |
| `PUT /api/topics/:id` | Profesor | Edita un tema |
| `DELETE /api/topics/:id` | Profesor | Elimina un tema |
| `GET /api/gallery` | Público | Imágenes de la galería en orden |
| `POST /api/gallery` | Profesor | Sube una imagen (multipart: `image`, `title`, `caption`) |
| `PUT /api/gallery/order` | Profesor | Reordena la galería `{ids}` |
| `PUT /api/gallery/:id` | Profesor | Edita el título o el pie de foto |
| `DELETE /api/gallery/:id` | Profesor | Elimina una imagen y su archivo |

Los errores tienen siempre la forma `{ "error": { "message": "...", "fields": { "campo": "..." } } }`, con mensajes en español; `fields` aparece cuando hay errores de validación por campo (un campo numérico vacío o `null` se informa como faltante, no como cero). Las tipografías aceptan `.ttf`, `.otf`, `.woff` y `.woff2` de hasta 5 MB, y las imágenes JPG, PNG o WebP de hasta 8 MB. La API valida la extensión y la firma del archivo, lo guarda con un nombre aleatorio en `api/uploads/fonts`, `api/uploads/gallery` o `api/uploads/banner`, y lo borra al eliminarlo o reemplazarlo. Si una fuente `.ttf` u `.otf` es variable (eje `wght` en la tabla `fvar`), se guarda su rango de pesos real, por ejemplo `100 900`; en las demás se usa `400`. Las URLs de archivos se devuelven absolutas, apuntando al servidor de imágenes: `MEDIA_URL` + la ruta del archivo, por ejemplo `http://localhost:8500/fonts/<archivo>.woff2`.

## Modelo de datos

La base tiene siete tablas y gira alrededor de la materia (`course`, con los datos de la materia y el banner): su configuración de colores (`site_settings`, relación 1 a 1), sus tipografías (`fonts`), sus unidades (`units`, cada una con sus `topics`) y su galería (`gallery_images`) la referencian con `course_id` y se eliminan en cascada con ella. Los usuarios (`users`) quedan como autores de las tipografías y de las imágenes que suben (`created_by`). Por ahora hay una sola materia y la API trabaja con ella.

Las reglas importantes viven en la propia base: claves foráneas, `CHECK` de colores y rangos, el enum `user_role` y un índice único parcial que permite una sola tipografía activa por materia. El diagrama entidad-relación, con las relaciones y su cardinalidad, y la explicación de cada regla están en [docs/diagrama-er.md](docs/diagrama-er.md).

Cada cambio de esquema es una migración versionada en `api/drizzle/`, generada con `npm run db:generate` y aplicada al arrancar la API. Una migración aplicada no se edita: los cambios van en una nueva (por ejemplo, `0001_course_relations.sql` relaciona las tablas con la materia sobre el esquema de `0000_initial_schema.sql`).

## Variables de entorno

El proyecto funciona sin archivo `.env`, porque `docker-compose.yml` define valores por defecto. Para cambiarlos (por ejemplo, si un puerto está ocupado), copia `.env.example` como `.env` y edita los valores.

`JWT_SECRET` se comparte entre la API, que firma el token de sesión, y la web, que lo verifica para proteger las vistas por rol; ambas usan el mismo valor por defecto. `MEDIA_URL` es la dirección con la que el navegador pide los archivos al contenedor `media` (por defecto `http://localhost:8500`); si cambias `MEDIA_PORT`, ajústala también. `COOKIE_SECURE=true` agrega el atributo `Secure` a la cookie y solo debe activarse si el sitio se sirve con HTTPS.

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
│   └── Dockerfile
├── docs/
│   ├── capturas/            Capturas del README
│   ├── creditos.md          Créditos de imágenes y tipografías
│   └── diagrama-er.md       Diagrama entidad-relación
├── e2e/                     Pruebas de punta a punta (Playwright + axe)
│   ├── tests/               Flujos de la evaluación y accesibilidad
│   ├── capturas/            Script de las capturas del README
│   ├── support/             Sesión, avisos y restauración de datos
│   └── playwright.config.ts
├── ejemplos/fuentes/        Tipografías de ejemplo para probar la carga
├── media/nginx.conf         Servidor de imágenes y tipografías (puerto 8500)
├── web/                     Frontend (Next.js)
│   ├── src/
│   │   ├── app/             Páginas y layouts (App Router)
│   │   ├── components/      Sitio, autenticación, módulo del profesor y shadcn/ui
│   │   ├── hooks/           Hooks compartidos
│   │   ├── lib/             Cliente de la API, tema, paletas y validaciones
│   │   └── proxy.ts         Protección de rutas por rol
│   ├── next.config.ts
│   └── Dockerfile
├── docker-compose.yml
└── .env.example
```

## Créditos

Las ilustraciones del aula virtual, las fotografías (CC0) y las tipografías (SIL Open Font License) se detallan en [docs/creditos.md](docs/creditos.md).

## Licencia

Distribuido bajo la licencia MIT. Consulta el archivo [LICENSE](LICENSE).
