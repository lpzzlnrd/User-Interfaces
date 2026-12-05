import { defineConfig, devices } from "@playwright/test";
import { BASE_URL } from "./support/env";

// Las pruebas corren contra el sitio ya levantado (docker compose o npm run dev).
export default defineConfig({
  testDir: "./tests",
  // Todas comparten la misma base de datos: se ejecutan de a una y en orden.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  forbidOnly: Boolean(process.env.CI),
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: "./support/global-setup.ts",
  globalTeardown: "./support/global-teardown.ts",
  use: {
    ...devices["Desktop Chrome"],
    viewport: { width: 1280, height: 900 },
    baseURL: BASE_URL,
    locale: "es-ES",
    timezoneId: "America/Caracas",
    navigationTimeout: 60_000,
    actionTimeout: 15_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "e2e", testMatch: /.*\.spec\.ts/ },
    // Capturas del README (npm run capturas); no forman parte de las pruebas.
    { name: "capturas", testDir: "./capturas", testMatch: /.*\.ts/ },
  ],
});
