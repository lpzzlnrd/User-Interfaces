import { DEMO_ACCOUNTS, uniqueEmail } from "../support/env";
import { dismissToasts, expect, expectToast, test } from "../support/fixtures";

test.describe("Registro eligiendo el rol", () => {
  test("valida el formulario antes de enviarlo", async ({ page }) => {
    await page.goto("/registro");
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.getByText("Escribe tu nombre completo.")).toBeVisible();
    await expect(page.getByLabel("Nombre completo")).toBeFocused();
    await expect(page).toHaveURL(/\/registro$/);
  });

  for (const role of ["estudiante", "profesor"] as const) {
    test(`una cuenta nueva de ${role} entra a su vista`, async ({ page }) => {
      const name = role === "profesor" ? "Prueba Profesora" : "Prueba Estudiante";
      await page.goto("/registro");

      const roleLabel = role === "profesor" ? "Administro la página" : "Consulto el contenido";
      await page.locator("label").filter({ hasText: roleLabel }).click();
      await expect(page.getByRole("radio", { name: new RegExp(role, "i") })).toBeChecked();

      await page.getByLabel("Nombre completo").fill(name);
      await page.getByLabel("Correo electrónico").fill(uniqueEmail(role));
      await page.getByLabel("Contraseña", { exact: true }).fill("clave-de-prueba");
      await page.getByLabel("Confirmar contraseña").fill("clave-de-prueba");
      await expect(page.getByText("Las contraseñas coinciden")).toBeVisible();
      await page.getByRole("button", { name: "Crear cuenta" }).click();

      await expect(page).toHaveURL(new RegExp(`/${role}$`));
      await expectToast(page, "Cuenta creada");
      await expect(page.getByRole("button", { name: new RegExp(`Menú de la cuenta: ${name}`) })).toBeVisible();

      const settings = page.getByRole("button", { name: "Apariencia del sitio" });
      const editSwitch = page.getByRole("switch", { name: /Editar/ });
      if (role === "profesor") {
        await expect(settings).toBeVisible();
        await expect(editSwitch).toBeVisible();
      } else {
        await expect(settings).toHaveCount(0);
        await expect(editSwitch).toHaveCount(0);
      }
    });
  }

  test("no permite registrar dos veces el mismo correo", async ({ page }) => {
    await page.goto("/registro");
    await page.getByLabel("Nombre completo").fill("Correo repetido");
    await page.getByLabel("Correo electrónico").fill(DEMO_ACCOUNTS.estudiante.email);
    await page.getByLabel("Contraseña", { exact: true }).fill("clave-de-prueba");
    await page.getByLabel("Confirmar contraseña").fill("clave-de-prueba");
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.getByLabel("Correo electrónico")).toBeFocused();
    await expect(page.getByText(/ya está registrado|ya existe/i)).toBeVisible();
    await expect(page).toHaveURL(/\/registro$/);
  });
});

test.describe("Inicio de sesión", () => {
  for (const role of ["profesor", "estudiante"] as const) {
    test(`la cuenta demo de ${role} entra a su vista y cierra sesión`, async ({ page }) => {
      const account = DEMO_ACCOUNTS[role];
      await page.goto("/login");
      await page.getByLabel("Correo electrónico").fill(account.email);
      await page.getByLabel("Contraseña", { exact: true }).fill(account.password);
      await page.getByRole("button", { name: "Iniciar sesión" }).click();

      await expect(page).toHaveURL(new RegExp(`/${role}$`));
      await expectToast(page, `Hola, ${account.name.split(" ")[0]}`);
      await dismissToasts(page);

      await page.getByRole("button", { name: /Menú de la cuenta/ }).click();
      await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
      await expect(page).toHaveURL(/\/$/);
      await expectToast(page, "Cerraste sesión");
      await expect(page.getByRole("link", { name: "Iniciar sesión" }).first()).toBeVisible();
    });
  }

  test("una contraseña incorrecta muestra el error y no abre sesión", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo electrónico").fill(DEMO_ACCOUNTS.profesor.email);
    await page.getByLabel("Contraseña", { exact: true }).fill("no-es-la-clave");
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Correo o contraseña incorrectos" })).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("las cuentas de demostración completan el formulario", async ({ page }) => {
    await page.goto("/login");
    await page.getByText("Probar con una cuenta de demostración").click();
    await page.getByRole("button", { name: "Estudiante" }).click();
    await expect(page.getByLabel("Correo electrónico")).toHaveValue(DEMO_ACCOUNTS.estudiante.email);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page).toHaveURL(/\/estudiante$/);
  });
});

test.describe("Vista distinta por rol y rutas protegidas", () => {
  test("sin sesión, las vistas privadas piden iniciar sesión y luego vuelven", async ({ page }) => {
    await page.goto("/profesor");
    await expect(page).toHaveURL(/\/login\?next=%2Fprofesor$/);

    await page.goto("/estudiante");
    await expect(page).toHaveURL(/\/login\?next=%2Festudiante$/);
    await page.getByLabel("Correo electrónico").fill(DEMO_ACCOUNTS.estudiante.email);
    await page.getByLabel("Contraseña", { exact: true }).fill(DEMO_ACCOUNTS.estudiante.password);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await expect(page).toHaveURL(/\/estudiante$/);
  });

  test("el estudiante no entra a la vista del profesor ni a su API", async ({ page, loginAs }) => {
    await loginAs("estudiante");
    await page.goto("/profesor");
    await expect(page).toHaveURL(/\/estudiante$/);
    await page.goto("/login");
    await expect(page).toHaveURL(/\/estudiante$/);

    const colors = await page.request.put("/api/settings/colors", {
      data: { primary: "#000000", secondary: "#000000", accent: "#000000", background: "#FFFFFF", text: "#000000" },
    });
    expect(colors.status()).toBe(403);
    expect((await page.request.get("/api/fonts")).status()).toBe(403);
  });

  test("el profesor no entra a la vista del estudiante", async ({ page, loginAs }) => {
    await loginAs("profesor");
    await page.goto("/estudiante");
    await expect(page).toHaveURL(/\/profesor$/);
    await page.goto("/registro");
    await expect(page).toHaveURL(/\/profesor$/);
  });

  test("sin sesión la API de edición responde 401", async ({ request }) => {
    expect((await request.get("/api/fonts")).status()).toBe(401);
    expect((await request.post("/api/units", { data: { title: "Sin sesión" } })).status()).toBe(401);
  });

  test("cada rol ve su propia página", async ({ page, loginAs }) => {
    // Pública: enlaces de acceso y unidades sin publicar como «próximamente».
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Registrarse" }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Menú de la cuenta/ })).toHaveCount(0);
    await expect(page.locator("header").first()).toBeVisible();
    await expect(page.locator("#galeria")).toBeVisible();
    await expect(page.locator("footer")).toBeVisible();

    // Estudiante: contenido completo de solo lectura.
    await loginAs("estudiante");
    await page.goto("/estudiante");
    await expect(page.getByRole("button", { name: /Menú de la cuenta: Estudiante Demo/ })).toBeVisible();
    await expect(page.getByText("Disponible próximamente").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Apariencia del sitio" })).toHaveCount(0);
    await expect(page.getByRole("switch", { name: /Editar/ })).toHaveCount(0);

    // Profesor: la misma página con el modo profesor, Apariencia y Editar página.
    await page.context().clearCookies();
    await loginAs("profesor");
    await page.goto("/profesor");
    await expect(page.getByRole("button", { name: /Menú de la cuenta: Profesor Demo/ })).toBeVisible();
    await expect(page.getByRole("button", { name: "Apariencia del sitio" })).toBeVisible();
    await expect(page.getByRole("switch", { name: /Editar/ })).toBeVisible();
  });
});
