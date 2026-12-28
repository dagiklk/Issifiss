import { defineConfig, devices } from "@playwright/test";

const env = { VITE_SUPABASE_URL: "http://supabase.test", VITE_SUPABASE_ANON_KEY: "clave-de-prueba" };

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  workers: process.env.CI ? 2 : undefined,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: "http://localhost:4300",
    // Otra zona horaria a propósito: todo debe salir en hora de la clínica.
    timezoneId: "Atlantic/Canary",
    locale: "es-ES",
    channel: process.env.CI ? undefined : "chrome",
    launchOptions: { args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"] },
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "ordenador", use: { viewport: { width: 1280, height: 800 } } },
    { name: "movil", use: { ...devices["Pixel 7"], channel: process.env.CI ? undefined : "chrome" } },
  ],
  webServer: { command: "npm run build && node scripts/servir.mjs 4300", port: 4300, env, timeout: 120_000, reuseExistingServer: false },
});
