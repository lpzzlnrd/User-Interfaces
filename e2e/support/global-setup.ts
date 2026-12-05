import { BASE_URL } from "./env";
import { professorApi, readState, saveState } from "./state";

// Verifica que el sitio esté levantado y guarda el estado inicial para restaurarlo al final.
export default async function globalSetup() {
  try {
    const res = await fetch(`${BASE_URL}/api/health`);
    if (!res.ok) throw new Error(`respondió ${res.status}`);
  } catch (error) {
    throw new Error(
      `No se pudo conectar con ${BASE_URL} (${(error as Error).message}). ` +
        "Levanta el sitio con docker compose up o con npm run dev en api/ y web/ antes de correr las pruebas.",
    );
  }

  const api = await professorApi();
  try {
    await saveState(await readState(api));
  } finally {
    await api.dispose();
  }
}
