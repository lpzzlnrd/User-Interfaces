import { readFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import { removeUpload, saveUpload, type UploadFolder } from "../lib/uploads.js";
import { db } from "./index.js";
import { COURSE_ID, course, fonts, galleryImages, siteSettings, topics, units, users } from "./schema.js";

// Archivos semilla versionados en api/seed/assets (válido desde src/ y desde dist/).
const assetsDir = path.resolve(import.meta.dirname, "../../seed/assets");

const demoUsers = [
  { name: "Profesor Demo", email: "profesor@example.com", password: "profesor123", role: "profesor" },
  { name: "Estudiante Demo", email: "estudiante@example.com", password: "estudiante123", role: "estudiante" },
] as const;

const seedFonts = [
  { name: "Lora", file: "lora-latin-wght-normal.woff2", isActive: true },
  { name: "Fraunces", file: "fraunces-latin-wght-normal.woff2", isActive: false },
];

// Contenido tomado del aula de la materia (diseno/contenido-aula.json).
const seedCourse = {
  name: "Métodos Cuantitativos",
  code: "Por publicar",
  description:
    "Bienvenidos a la asignatura de Métodos Cuantitativos. En este espacio se publica la teoría, los ejercicios y las recomendaciones del semestre.\n\n" +
    "Te invito a participar de forma activa en las actividades asignadas. Si tienes alguna duda o inquietud, expresa tu pregunta en el foro o escribe al correo del profesor.",
  professorName: "Ing. Argenis Rodríguez",
  professorEmail: "rodarge32@gmail.com",
  schedule: "Por publicar",
  bannerTitle: "Métodos Cuantitativos",
  bannerSubtitle: "Aula virtual de la asignatura: teoría, ejercicios y recomendaciones del semestre.",
  bannerOverlay: 35,
};
const bannerFile = "banner-metodos-cuantitativos.webp";

const seedUnits = [
  {
    title: "Teoría de Líneas de espera",
    description: "Teoría de colas de espera",
    isPublished: true,
    topics: [
      "Conceptos básicos: línea de espera (cola), canal de servicio, fuente, disciplina de servicio.",
      "Procesos de llegadas y de servicios.",
      "Tiempos entre llegadas y tiempos entre servicios.",
    ],
  },
  // Unidades II a VI: aún sin publicar en el aula.
  ...Array.from({ length: 5 }, () => ({
    title: "Título por publicar",
    description: "",
    isPublished: false,
    topics: [] as string[],
  })),
];

// Pies de foto de recursos/imagenes/creditos.json (créditos en docs/creditos.md).
const seedGallery = [
  {
    file: "galeria-01-graficas.webp",
    title: "Gráficas e infografías",
    caption: "Informes con gráficas circulares y de barras sobre una mesa de trabajo.",
  },
  {
    file: "galeria-02-pizarra.webp",
    title: "Cálculo en pizarra",
    caption: "Ecuaciones escritas con tiza en una pizarra antigua.",
  },
  {
    file: "galeria-03-calculadora.webp",
    title: "Calculadora y notas",
    caption: "Escritorio con calculadora, cuaderno y computadora portátil.",
  },
  {
    file: "galeria-04-equipo.webp",
    title: "Estudio en equipo",
    caption: "Estudiantes repasando apuntes y libros alrededor de una mesa.",
  },
  {
    file: "galeria-05-decisiones.webp",
    title: "Estrategia y decisiones",
    caption: "Piezas de ajedrez sobre el tablero, metáfora de la toma de decisiones.",
  },
  {
    file: "galeria-06-redes.webp",
    title: "Redes y nodos",
    caption: "Una red de cuerdas con nodos, imagen de grafos y modelos de redes.",
  },
  {
    file: "galeria-07-rutas.webp",
    title: "Rutas y flujos",
    caption: "Vista aérea de un nudo de autopistas: optimización de rutas y flujo.",
  },
  {
    file: "galeria-08-datos.webp",
    title: "Datos en pantalla",
    caption: "Consulta de indicadores y tendencias en una tableta.",
  },
];

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

async function isEmpty(tx: Transaction, table: PgTable) {
  const rows = await tx.select({ found: sql`1` }).from(table).limit(1);
  return rows.length === 0;
}

// Inserta los datos iniciales solo en las tablas vacías. Devuelve qué se cargó.
export async function seedDatabase() {
  const copied: string[] = [];
  // Se copian como cualquier subida: nombre aleatorio dentro de su carpeta.
  const copyAsset = async (source: string, folder: UploadFolder) => {
    const data = await readFile(path.join(assetsDir, source));
    const relativePath = await saveUpload(folder, path.extname(source).slice(1), data);
    copied.push(relativePath);
    return relativePath;
  };

  try {
    return await db.transaction(async (tx) => {
      const seeded: string[] = [];

      if (await isEmpty(tx, users)) {
        const rows = await Promise.all(
          demoUsers.map(async ({ password, ...user }) => ({
            ...user,
            passwordHash: await bcrypt.hash(password, 10),
          })),
        );
        await tx.insert(users).values(rows);
        seeded.push("usuarios");
      }

      // Las fuentes y las imágenes del seed quedan a nombre del profesor demo.
      const [professor] = await tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, demoUsers[0].email));
      const createdBy = professor?.id ?? null;

      // La materia va primero: el resto de las tablas la referencian.
      if (await isEmpty(tx, course)) {
        const bannerImagePath = await copyAsset(`images/${bannerFile}`, "banner");
        await tx.insert(course).values({ id: COURSE_ID, ...seedCourse, bannerImagePath });
        seeded.push("materia");
      }

      if (await isEmpty(tx, siteSettings)) {
        // Los colores por defecto están definidos en la tabla.
        await tx.insert(siteSettings).values({ courseId: COURSE_ID });
        seeded.push("colores");
      }

      if (await isEmpty(tx, fonts)) {
        for (const font of seedFonts) {
          await tx.insert(fonts).values({
            courseId: COURSE_ID,
            name: font.name,
            filePath: await copyAsset(`fonts/${font.file}`, "fonts"),
            format: "woff2",
            weightRange: "100 900",
            sizeTitle: 56,
            sizeSubtitle: 22,
            sizeParagraph: 17,
            isActive: font.isActive,
            createdBy,
          });
        }
        seeded.push("tipografías");
      }

      if (await isEmpty(tx, units)) {
        const inserted = await tx
          .insert(units)
          .values(
            seedUnits.map((unit, i) => ({
              courseId: COURSE_ID,
              number: i + 1,
              title: unit.title,
              description: unit.description,
              isPublished: unit.isPublished,
              position: i + 1,
            })),
          )
          .returning({ id: units.id, position: units.position });
        const topicRows = inserted.flatMap((unit) =>
          seedUnits[unit.position - 1]!.topics.map((title, i) => ({
            unitId: unit.id,
            title,
            position: i + 1,
          })),
        );
        if (topicRows.length > 0) {
          await tx.insert(topics).values(topicRows);
        }
        seeded.push("unidades y temas");
      }

      if (await isEmpty(tx, galleryImages)) {
        const rows = [];
        for (const [i, image] of seedGallery.entries()) {
          rows.push({
            courseId: COURSE_ID,
            imagePath: await copyAsset(`images/${image.file}`, "gallery"),
            title: image.title,
            caption: image.caption,
            position: i + 1,
            createdBy,
          });
        }
        await tx.insert(galleryImages).values(rows);
        seeded.push("galería");
      }

      return seeded;
    });
  } catch (error) {
    // Si la transacción falla no quedan archivos huérfanos en uploads.
    await Promise.all(copied.map((file) => removeUpload(file)));
    throw error;
  }
}

// Al arrancar solo se siembra una base completamente vacía, para no
// reponer datos que el profesor haya borrado a propósito.
export async function seedIfEmpty() {
  const result = await db.execute<{ has_data: boolean }>(sql`
    select exists (select 1 from ${users})
      or exists (select 1 from ${siteSettings})
      or exists (select 1 from ${fonts})
      or exists (select 1 from ${course})
      or exists (select 1 from ${units})
      or exists (select 1 from ${galleryImages}) as has_data`);
  if (result.rows[0]?.has_data) {
    return [];
  }
  return seedDatabase();
}
