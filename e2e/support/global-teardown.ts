import pg from "pg";
import { DATABASE_URL, TEST_EMAIL_DOMAIN } from "./env";
import { loadState, professorApi, restoreState } from "./state";

// Red de seguridad: deja el sitio como estaba al empezar y borra las cuentas de prueba.
export default async function globalTeardown() {
  const api = await professorApi();
  try {
    await restoreState(api, await loadState());
  } finally {
    await api.dispose();
  }

  // La API no permite eliminar cuentas: las de prueba se borran directo en la base.
  const client = new pg.Client({ connectionString: DATABASE_URL });
  try {
    await client.connect();
    const { rowCount } = await client.query("delete from users where email like $1", [`%@${TEST_EMAIL_DOMAIN}`]);
    if (rowCount) console.log(`Cuentas de prueba eliminadas: ${rowCount}`);
  } catch (error) {
    console.warn(
      `No se pudieron borrar las cuentas de prueba (${(error as Error).message}). ` +
        `Bórralas con: delete from users where email like '%@${TEST_EMAIL_DOMAIN}';`,
    );
  } finally {
    await client.end().catch(() => undefined);
  }
}
