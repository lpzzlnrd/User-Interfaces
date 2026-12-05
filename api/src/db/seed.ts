import { pool } from "./index.js";

async function seed() {
  // Aquí se insertarán los datos iniciales.
}

try {
  await seed();
  console.log("Seed completado");
} finally {
  await pool.end();
}
