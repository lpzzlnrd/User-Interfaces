# Modelo de datos

Diagrama entidad-relación de la base de datos (PostgreSQL 17). Refleja el esquema de `api/src/db/schema.ts` y las migraciones de `api/drizzle/`. Todas las columnas son `NOT NULL` salvo las marcadas como opcionales.

El modelo gira alrededor de la materia (`course`): su configuración de apariencia, sus tipografías, sus unidades (con sus temas) y su galería la referencian con `course_id`. Los usuarios quedan registrados como autores de las tipografías y de las imágenes que suben.

```mermaid
erDiagram
    course ||--|| site_settings : "tiene"
    course ||--o{ units : "organiza"
    units ||--o{ topics : "contiene"
    course ||--o{ gallery_images : "muestra"
    course ||--o{ fonts : "usa"
    users |o--o{ fonts : "sube"
    users |o--o{ gallery_images : "sube"

    users {
        serial id PK
        varchar(80) name
        varchar(160) email UK "guardado en minúsculas"
        text password_hash "hash bcrypt"
        user_role role "enum: profesor, estudiante"
        timestamptz created_at "default now()"
    }

    course {
        smallint id PK "por ahora siempre 1"
        varchar(120) name
        varchar(20) code
        text description
        varchar(120) professor_name
        varchar(160) professor_email
        varchar(160) schedule
        varchar(120) banner_title
        varchar(240) banner_subtitle
        text banner_image_path "opcional"
        smallint banner_overlay "0 a 80, default 35"
        timestamptz updated_at "default now()"
    }

    site_settings {
        smallint id PK "por ahora siempre 1"
        smallint course_id UK, FK "una configuración por materia"
        char(7) color_primary "default #4D5B23"
        char(7) color_secondary "default #A8482A"
        char(7) color_accent "default #D9A441"
        char(7) color_background "default #FAF6EE"
        char(7) color_text "default #2B2118"
        timestamptz updated_at "default now()"
    }

    fonts {
        serial id PK
        smallint course_id FK "default 1"
        integer created_by FK "opcional, autor"
        varchar(60) name "nombre visible"
        varchar(40) family UK "generada: fuente-id"
        text file_path "ruta dentro de uploads"
        varchar(10) format "woff2, woff, truetype u opentype"
        varchar(16) weight_range "default 400"
        smallint size_title "24 a 96"
        smallint size_subtitle "14 a 48"
        smallint size_paragraph "12 a 28"
        boolean is_active "default false"
        timestamptz created_at "default now()"
    }

    units {
        serial id PK
        smallint course_id FK "default 1"
        smallint number
        varchar(120) title
        text description "default vacío"
        boolean is_published "default true"
        smallint position
    }

    topics {
        serial id PK
        integer unit_id FK
        varchar(160) title
        text description "opcional"
        smallint position
    }

    gallery_images {
        serial id PK
        smallint course_id FK "default 1"
        integer created_by FK "opcional, autor"
        text image_path "ruta dentro de uploads"
        varchar(80) title
        varchar(240) caption "default vacío"
        smallint position
        timestamptz created_at "default now()"
    }
```

## Relaciones

| Relación | Cardinalidad | Clave foránea | Al borrar el padre |
| --- | --- | --- | --- |
| La materia tiene su configuración de apariencia | 1 a 1 | `site_settings.course_id` (única) | `CASCADE` |
| La materia organiza sus unidades | 1 a muchos | `units.course_id` | `CASCADE` |
| Cada unidad contiene sus temas | 1 a muchos | `topics.unit_id` | `CASCADE` |
| La materia muestra su galería | 1 a muchos | `gallery_images.course_id` | `CASCADE` |
| La materia usa hasta 3 tipografías | 1 a muchos | `fonts.course_id` | `CASCADE` |
| Un usuario sube tipografías | 0 o 1 a muchos | `fonts.created_by` (opcional) | `SET NULL` |
| Un usuario sube imágenes | 0 o 1 a muchos | `gallery_images.created_by` (opcional) | `SET NULL` |

Eliminar la materia elimina en cascada su configuración, sus tipografías, sus unidades con sus temas y su galería. Eliminar una cuenta no borra lo que subió: esas filas quedan sin autor.

## Reglas de integridad

| Regla | Cómo se garantiza |
| --- | --- |
| Una sola materia por ahora | `course` y `site_settings` tienen `CHECK (id = 1)`. El resto del modelo ya cuelga de `course_id`, así que admitir varias materias solo requiere una migración que quite esos dos `CHECK`. Las rutas de la API trabajan con la materia 1. |
| Una configuración por materia | `site_settings.course_id` es `UNIQUE` y referencia a `course`. La API guarda los colores con `INSERT ... ON CONFLICT (course_id) DO UPDATE`. |
| Colores válidos | Cada color de `site_settings` tiene `CHECK (color ~ '^#[0-9A-Fa-f]{6}$')`. |
| Correo único y en minúsculas | Índice único `users_email_key` y `CHECK (email = lower(email))`. |
| Rol del usuario | Enum `user_role` con los valores `profesor` y `estudiante`. |
| Una sola tipografía activa por materia | Índice único parcial `fonts_active_per_course_idx ON fonts (course_id) WHERE is_active`: la base rechaza una segunda fuente activa en la misma materia. Activar una fuente es una transacción con dos `UPDATE` en orden: primero se desactiva la actual y luego se activa la elegida. |
| Máximo 3 tipografías por materia | Lo valida la API dentro de una transacción con bloqueo de la tabla; la cuarta responde `409`. Tampoco se puede eliminar la fuente activa (`409`). |
| Formato y tamaños de la tipografía | `CHECK` de `format` (`woff2`, `woff`, `truetype`, `opentype`) y de los rangos de `size_title` (24-96), `size_subtitle` (14-48) y `size_paragraph` (12-28). |
| Nombre CSS de la fuente | `family` es una columna generada (`'fuente-' || id`) con restricción `UNIQUE`. |
| Autoría de los archivos | `fonts.created_by` y `gallery_images.created_by` referencian a `users` con `ON DELETE SET NULL`. La API guarda el usuario de la sesión y el seed, al profesor de demostración. |
| Oscurecer el banner | `CHECK (banner_overlay BETWEEN 0 AND 80)`. |
| Temas en cascada | `topics.unit_id` referencia `units.id` con `ON DELETE CASCADE`: al eliminar una unidad se eliminan sus temas. |

## Índices

| Tabla | Índice | Uso |
| --- | --- | --- |
| `users` | `users_email_key` (único) | Inicio de sesión por correo |
| `site_settings` | `site_settings_course_id_key` (único) | Relación 1 a 1 con la materia |
| `fonts` | `fonts_active_per_course_idx` (único parcial sobre `course_id`) | Fuente activa de cada materia |
| `fonts` | `fonts_course_id_created_at_idx` (`course_id`, `created_at`) | Clave foránea y listado por fecha de creación |
| `fonts` | `fonts_created_by_idx`, `fonts_family_key` (único) | Clave foránea del autor y nombre CSS |
| `units` | `units_course_id_position_idx` (`course_id`, `position`) | Clave foránea y orden de las unidades |
| `topics` | `topics_unit_id_position_idx` (`unit_id`, `position`) | Clave foránea y orden de los temas de cada unidad |
| `gallery_images` | `gallery_images_course_id_position_idx` (`course_id`, `position`) | Clave foránea y orden de la galería |
| `gallery_images` | `gallery_images_created_by_idx` | Clave foránea del autor |

## Migraciones

| Migración | Cambios |
| --- | --- |
| `0000_initial_schema.sql` | Tablas, enum `user_role`, `CHECK`, columna generada `family`, índices y la cascada de temas. |
| `0001_course_relations.sql` | Relaciona `site_settings`, `fonts`, `units` y `gallery_images` con `course` (`course_id`, `CASCADE`), agrega la autoría (`created_by`, `SET NULL`) y pasa los índices de orden y el de la fuente activa a ser por materia. Las filas existentes quedan en la materia 1 y sin autor. |

Las rutas de archivos (`file_path`, `banner_image_path`, `image_path`) se guardan relativas a la carpeta de subidas (por ejemplo `fonts/<uuid>.woff2`) y la API las expone como URLs del servidor de imágenes (`MEDIA_URL`, por defecto `http://localhost:8500/fonts/<uuid>.woff2`).
