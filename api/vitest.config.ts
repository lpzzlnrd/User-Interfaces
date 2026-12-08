import { defineConfig } from "vitest/config";
import { testDatabaseUrl, testUploadsDir } from "./test/config.ts";

export default defineConfig({
  test: {
    include: ["test/**/*.test.ts"],
    globalSetup: ["test/global-setup.ts"],
    setupFiles: ["test/setup.ts"],
    // Todos los archivos comparten la base de pruebas: se ejecutan de a uno.
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      DATABASE_URL: testDatabaseUrl,
      UPLOADS_DIR: testUploadsDir,
      MEDIA_URL: "http://media.test",
    },
    testTimeout: 20_000,
    hookTimeout: 60_000,
  },
});
