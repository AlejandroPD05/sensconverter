import { expect, test, type APIRequestContext } from "@playwright/test";
import { NeonPostgrestClient } from "@neon/postgrest-js";

test.describe("calculadora anónima", () => {
  test("convierte CS2 a VALORANT sin cuenta", async ({ page }) => {
    await page.goto("/");
    const calculator = page.getByTestId("calculator");

    await expect(calculator.getByTestId("target-sensitivity")).toHaveText("0.314");
    await expect(calculator.getByText(/cm\/360 destino/i)).toBeVisible();
    await expect(calculator.getByRole("link", { name: /Entra para guardar perfiles/i })).toBeVisible();
  });

  test("actualiza el resultado al cambiar la sensibilidad", async ({ page }) => {
    await page.goto("/");
    const calculator = page.getByTestId("calculator");
    const sensitivity = calculator.getByLabel("Sensibilidad en el juego", {
      exact: true,
    });

    await sensitivity.fill("2");
    await expect(calculator.getByTestId("target-sensitivity")).toHaveText("0.629");
  });

  test("el mismo DPI en origen y destino conserva la equivalencia", async ({ page }) => {
    await page.goto("/");
    const calculator = page.getByTestId("calculator");
    const dpi = calculator.getByLabel("DPI del ratón", { exact: true });

    await dpi.fill("1600");
    // cm/360 de origen y de destino, en las métricas del resultado.
    await expect(
      calculator.getByRole("definition").filter({ hasText: /^25\.98 cm$/ }),
    ).toHaveCount(2);
    await expect(calculator.getByTestId("target-sensitivity")).toHaveText("0.314");
  });

  test("cambia el juego de origen y conserva la conversión", async ({ page }) => {
    await page.goto("/");
    const calculator = page.getByTestId("calculator");

    await calculator
      .getByRole("button", { name: "Juego de origen", exact: true })
      .click();
    await page
      .getByRole("combobox", { name: /Buscar juego de origen/i })
      .fill("Apex");
    await page.getByRole("option", { name: /Apex Legends/i }).click();

    await expect(calculator.getByTestId("target-sensitivity")).toHaveText("0.314");
  });

  test("configura la sensibilidad global sin registro", async ({ page }) => {
    await page.goto("/global");
    const target = page.getByTestId("global-sensitivity");

    await page.getByLabel("Objetivo cm/360").fill("30");
    await expect(target).toHaveText("0.544");
    await expect(page.getByText(/Guardado localmente en este navegador/i)).toBeVisible();
  });

  test("los juegos pendientes explican por qué no hay conversión", async ({ page }) => {
    await page.goto("/games");
    await page.getByRole("button", { name: "Pendientes" }).click();

    await expect(page.getByRole("heading", { name: "PUBG: Battlegrounds" })).toBeVisible();
    await expect(page.getByText("Sin verificar").first()).toBeVisible();

    await page.getByRole("link", { name: /Por qué no está disponible/i }).first().click();
    await expect(page).toHaveURL(/#limites$/);
    await expect(page.getByRole("heading", { name: /Lo que esta herramienta no hace/i })).toBeVisible();
  });

  test("calcula las miras de TF2 con focal length y no ofrece Viewspeed", async ({ page }) => {
    await page.goto("/?game=cs2&target=tf2");
    const calculator = page.getByTestId("calculator");
    await calculator.getByText("Ajustes avanzados", { exact: true }).click();

    await expect(calculator.getByRole("radio", { name: /Viewspeed/i })).toBeDisabled();
    await calculator.getByText("Focal length (0%)", { exact: true }).click();

    const scopes = calculator.getByTestId("scope-table");
    await expect(scopes).toContainText("zoom_sensitivity_ratio");
    // tan(10°) / tan(45°) / (20 / 90): rifle de TF2 a 0% con FOV 90.
    await expect(scopes).toContainText("0.793471");
  });

  test("el FOV y la resolución se editan junto al DPI de cada juego", async ({ page }) => {
    await page.goto("/?game=cs2&target=tf2");
    const calculator = page.getByTestId("calculator");
    await calculator.getByText("Ajustes avanzados", { exact: true }).click();

    // CS2 fija su FOV; TF2 lo deja cambiar entre 75 y 90.
    const fovFields = calculator.getByLabel("FOV · Horizontal 4:3", { exact: true });
    await expect(fovFields).toHaveCount(2);
    await expect(fovFields.first()).toHaveAttribute("readonly", "");
    await expect(calculator.getByLabel("Ancho de pantalla en TF2")).toHaveValue("1920");

    await calculator.getByText("Focal length (0%)", { exact: true }).click();
    await fovFields.nth(1).fill("75");
    // tan(10°) / tan(37.5°) / (20 / 75)
    await expect(calculator.getByTestId("scope-table")).toContainText("0.861727");
  });

  test("el resultado dice cuánto se desvía al redondear", async ({ page }) => {
    await page.goto("/?game=cs2&target=valorant&sens=1&dpi=800");
    const note = page.getByTestId("precision-note");
    // Valorant admite 3 decimales: 0.314286 → 0.314, +473 µm por vuelta.
    await expect(note).toContainText("+473 µm por vuelta");
    await expect(note).toContainText("0.314286");
  });

  test("sin modelo de zoom no inventa valores de mira", async ({ page }) => {
    await page.goto("/?game=cs2&target=valorant");
    await expect(page.getByTestId("scope-gap")).toContainText(/no damos ningún valor/i);
  });

  test("la navegación inferior solo aparece en móvil y no desborda", async ({ page }, testInfo) => {
    await page.goto("/");
    await expect(page.getByTestId("target-sensitivity")).toBeVisible();

    const bottomNav = page.getByRole("navigation", { name: "Navegación inferior" });
    if (testInfo.project.name === "mobile") {
      await expect(bottomNav).toBeVisible();
    } else {
      await expect(bottomNav).toBeHidden();
    }

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    expect(overflow).toBe(false);
  });
});

const email = process.env.TEST_USER_EMAIL;
const password = process.env.TEST_USER_PASSWORD;

test.describe("cuenta y persistencia", () => {
  test.skip(
    !email || !password,
    "Define TEST_USER_EMAIL y TEST_USER_PASSWORD (y Supabase configurado) para ejecutar las pruebas autenticadas.",
  );

  test("guarda, recarga, edita y elimina un perfil", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Correo electrónico").fill(email!);
    await page.getByLabel("Contraseña", { exact: true }).fill(password!);
    await page.getByRole("button", { name: "Iniciar sesión" }).click();
    await page.waitForURL("/");

    const calculator = page.getByTestId("calculator");
    await calculator.getByRole("button", { name: /Guardar en mi cuenta/i }).click();
    await expect(page.getByText(/Perfil guardado/i)).toBeVisible();

    await page.goto("/my-sensitivities");
    await expect(
      page.getByRole("heading", { name: /CS2 → VALORANT/i }).first(),
    ).toBeVisible();

    await page.reload();
    await expect(
      page.getByRole("heading", { name: /CS2 → VALORANT/i }).first(),
    ).toBeVisible();

    await page.goto("/account");
    await expect(
      page.getByRole("heading", { name: "Configuraciones recientes" }),
    ).toBeVisible();
    await expect(page.getByTestId("recent-profiles")).toContainText(/CS2 → VALORANT/i);
    await expect(page.getByRole("heading", { name: "Juegos favoritos" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Eliminar mi cuenta" })).toBeVisible();

    await page.goto("/my-sensitivities");
    await page.getByRole("button", { name: "Editar" }).first().click();
    await page.getByLabel("Nombre").fill("Perfil E2E");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(
      page.getByRole("heading", { name: "Perfil E2E" }).first(),
    ).toBeVisible();

    page.on("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Eliminar" }).first().click();
    await expect(page.getByText(/Perfil eliminado/i)).toBeVisible();
  });
});

const dataApiUrl = process.env.NEON_DATA_API_URL;

test.describe("aislamiento de datos", () => {
  test.skip(!dataApiUrl, "Necesita NEON_DATA_API_URL para comprobar el acceso anónimo a la API.");

  test("la Data API sin sesión no puede leer perfiles", async ({ request }) => {
    const response = await request.get(`${dataApiUrl}/sensitivity_profiles?select=id`);
    expect(response.status()).toBeGreaterThanOrEqual(400);
  });

  test("la Data API sin sesión no puede ejecutar el borrado de cuenta", async ({ request }) => {
    const response = await request.post(`${dataApiUrl}/rpc/delete_own_account`, { data: {} });
    expect(response.status()).toBeGreaterThanOrEqual(400);
  });
});

test.describe("aislamiento entre usuarios (RLS)", () => {
  test.skip(
    !email || !password || !dataApiUrl,
    "Necesita Neon (NEON_DATA_API_URL) y TEST_USER_EMAIL / TEST_USER_PASSWORD.",
  );

  // Con un solo usuario de prueba se comprueban las políticas desde su lado:
  // RLS evalúa WITH CHECK antes que las claves foráneas, así que escribir en
  // nombre de otro id devuelve 42501 (violación de política) y no 23503.
  const otherUserId = "00000000-0000-4000-8000-000000000001";
  const RLS_VIOLATION = "42501";

  // Inicia sesión por el proxy de la app y pide el JWT de Neon Auth que la
  // Data API usa para auth.uid().
  async function signedInClient(request: APIRequestContext) {
    const signIn = await request.post("/api/auth/sign-in/email", {
      data: { email: email!, password: password! },
    });
    expect(signIn.ok()).toBe(true);
    const session = await (await request.get("/api/auth/get-session")).json();
    const userId = session?.user?.id as string;
    expect(userId).toBeTruthy();
    const tokenResponse = await request.get("/api/auth/token");
    expect(tokenResponse.ok()).toBe(true);
    const { token } = (await tokenResponse.json()) as { token: string };
    const client = new NeonPostgrestClient({
      dataApiUrl: dataApiUrl!,
      options: { global: { fetch, headers: { Authorization: `Bearer ${token}` } } },
    });
    return { client, userId };
  }

  test("solo lee sus propios perfiles", async ({ request }) => {
    const { client, userId } = await signedInClient(request);
    const { data, error } = await client.from("sensitivity_profiles").select("user_id");
    expect(error).toBeNull();
    for (const row of data ?? []) expect(row.user_id).toBe(userId);

    const others = await client
      .from("sensitivity_profiles")
      .select("id")
      .neq("user_id", userId);
    expect(others.error).toBeNull();
    expect(others.data).toEqual([]);
  });

  test("no puede crear perfiles ni preferencias a nombre de otro usuario", async ({ request }) => {
    const { client } = await signedInClient(request);

    const profile = await client.from("sensitivity_profiles").insert({
      user_id: otherUserId,
      name: "Intrusión RLS",
      game_id: "cs2",
      dpi: 800,
      sensitivity: 1,
      method: "cm360",
    });
    expect(profile.error?.code).toBe(RLS_VIOLATION);

    const preferences = await client
      .from("profiles")
      .insert({ id: otherUserId, display_name: "Intrusión RLS" });
    expect(preferences.error?.code).toBe(RLS_VIOLATION);
  });

  test("no puede traspasar un perfil propio a otro usuario", async ({ request }) => {
    const { client, userId } = await signedInClient(request);
    const created = await client
      .from("sensitivity_profiles")
      .insert({
        user_id: userId,
        name: "RLS traspaso E2E",
        game_id: "cs2",
        dpi: 800,
        sensitivity: 1,
        method: "cm360",
      })
      .select("id")
      .single();
    expect(created.error).toBeNull();
    const id = created.data!.id as string;

    try {
      const moved = await client
        .from("sensitivity_profiles")
        .update({ user_id: otherUserId })
        .eq("id", id);
      expect(moved.error?.code).toBe(RLS_VIOLATION);
    } finally {
      await client.from("sensitivity_profiles").delete().eq("id", id);
    }
  });
});
