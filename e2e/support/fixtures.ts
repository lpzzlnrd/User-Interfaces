import { test as base, expect, type Locator, type Page } from "@playwright/test";
import { DEMO_ACCOUNTS, type Role } from "./env";

// Sin desplazamiento suave ni el indicador de desarrollo de Next, que tapa clics.
const TEST_CSS = "html{scroll-behavior:auto !important} nextjs-portal{display:none !important}";

type Fixtures = {
  /** Inicia sesión por la API; la cookie queda en el contexto de la página. */
  loginAs: (role: Role) => Promise<void>;
};

export const test = base.extend<Fixtures>({
  page: async ({ page }, use) => {
    await page.addInitScript((css) => {
      const inject = () => {
        const style = document.createElement("style");
        style.textContent = css;
        document.head.append(style);
      };
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inject);
      else inject();
    }, TEST_CSS);
    await use(page);
  },
  loginAs: async ({ page }, use) => {
    await use(async (role) => {
      const { email, password } = DEMO_ACCOUNTS[role];
      const res = await page.request.post("/api/auth/login", { data: { email, password } });
      expect(res.ok(), `login de ${role}`).toBeTruthy();
    });
  },
});

export { expect };

export const toast = (page: Page, text: string | RegExp) =>
  page.locator("[data-sonner-toast]").filter({ hasText: text }).first();

/** Aviso de confirmación (toast) con su tipo: success, warning, error o info. */
export async function expectToast(page: Page, text: string | RegExp, type = "success") {
  const item = toast(page, text);
  await expect(item).toBeVisible();
  await expect(item).toHaveAttribute("data-type", type);
}

/**
 * Cierra los avisos para que no tapen otros controles. Sin `force`: si el aviso
 * ya se movió, el clic no debe caer en el fondo de un panel y cerrarlo.
 */
export async function dismissToasts(page: Page) {
  const toasts = page.locator("[data-sonner-toast]");
  const front = page.locator('[data-sonner-toast][data-front="true"] [data-close-button]');
  for (let i = 0; i < 10 && (await toasts.count()) > 0; i++) {
    await front.click({ timeout: 2000 }).catch(() => undefined);
    await page.waitForTimeout(200);
  }
  await expect(toasts).toHaveCount(0, { timeout: 6000 }).catch(() => undefined);
}

export async function openAppearance(page: Page): Promise<Locator> {
  await page.getByRole("button", { name: "Apariencia del sitio" }).click();
  const panel = page.getByRole("dialog", { name: "Apariencia del sitio" });
  await expect(panel).toBeVisible();
  return panel;
}

export async function enableEditMode(page: Page) {
  const toggle = page.getByRole("switch", { name: /Editar/ });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-checked", "true");
}

/** Lleva una sección al centro de la pantalla para que su pestaña «Editar» quede a la vista. */
export async function scrollToSection(page: Page, id: string) {
  await page.locator(`#${id}`).evaluate((element) => element.scrollIntoView({ block: "start" }));
  await page.mouse.move(640, 450);
}
