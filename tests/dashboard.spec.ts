import { expect, test } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (err) => {
    throw err;
  });
});
test("3D view, filters, details and charts", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".surface")).toHaveCSS("opacity", "1", { timeout: 15000 });
  await page.getByRole("button", { name: "University Road · 68%" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: /Safari Park/ }).click();
  await expect(dialog.getByText("Median lane closed")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Map layers" }).click();
  await page.getByRole("checkbox", { name: "University Road" }).uncheck();
  await expect(page.locator(".pin")).toHaveCount(9);
  await page.getByRole("button", { name: "Close layers" }).click();
  await page.getByLabel("Filter map by district").selectOption("Central");
  await expect(page.locator(".pin")).toHaveCount(1);
  await page.getByLabel("Filter map by district").selectOption("All districts");
  await page.getByLabel("Expand map").click();
  await page.getByRole("button", { name: "Traffic", exact: true }).click();
  await page.getByLabel("Toggle 3D view").click();
  await expect(page.getByLabel("Toggle 3D view")).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Complaints", exact: true }).click();
  await expect(page.locator(".pin")).toHaveCount(12);
  await page.getByLabel("Exit full screen").click();
  await page.locator(".analytics").scrollIntoViewIfNeeded();
  await expect(page.locator(".recharts-bar-rectangle path").first()).toBeVisible();
  await page.getByText("Monthly", { exact: true }).click();
  await expect(page.locator(".recharts-line-curve")).toBeVisible();
  await page.getByText("Drainage", { exact: true }).click();
  await expect(page.getByText("Culverts inspected")).toBeVisible();
});
test("GPS, pin, photo, complaint submission and persistent upvote", async ({ page, context }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 24.91, longitude: 67.14 });
  await page.goto("/");
  await page.getByRole("button", { name: "Report Issue", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Category").selectOption({ index: 1 });
  await dialog.getByRole("button", { name: "Use GPS" }).click();
  await expect(dialog.getByText(/24.91000, 67.14000/)).toBeVisible();
  await dialog.getByLabel("Location", { exact: true }).selectOption("Chatak Nala");
  await dialog.locator(".surface").click({ position: { x: 217, y: 94 } });
  await dialog.getByRole("button", { name: "High" }).click();
  await dialog.getByLabel("Description").fill("Broken drain cover near the junction.");
  await dialog.locator("input[type=file]").setInputFiles("public/images/jauhar.webp");
  await expect(dialog.getByRole("img", { name: "Photo preview" })).toBeVisible();
  await dialog.getByText("Submit report").click();
  const code = (await dialog.locator(".copy-id").innerText()).trim();
  expect(code).toMatch(/^KHI-\d{4}-\d{4}$/);
  await dialog.getByText("Track complaint").click();
  await expect(dialog.getByText("KW&SC", { exact: true })).toBeVisible();
  await dialog.getByText(/I see this too/).click();
  await dialog.getByText("Complaint board").click();
  await expect(page).toHaveURL(/complaints/);
  await page.reload();
  await page.getByLabel("Search complaints").fill(code);
  await expect(page.locator(".complaint")).toHaveCount(1);
  await expect(page.locator(".vote")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".vote b")).toHaveText("1");
  await page.getByLabel("Status", { exact: true }).selectOption("Resolved");
  await expect(page.getByText("No matches found")).toBeVisible();
  await page.getByText("Clear filters").click();
  await page.getByText(code).click();
  await expect(dialog.getByRole("img", { name: "Submitted evidence" })).toBeVisible();
});
test("mobile navigation, theme, news and leadership links", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByLabel("Switch to light mode").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  for (const route of ["Projects", "Traffic & News", "Leadership", "Complaints", "Overview"]) {
    await page.getByRole("button", { name: "Navigation menu" }).click();
    await page.getByRole("navigation", { name: "Mobile" }).getByText(route).click();
    await expect(page.getByRole("navigation", { name: "Mobile" })).toHaveCount(0);
    if (route === "Projects") {
      await page.getByLabel("Search projects").fill("NIPA");
      await expect(page.locator(".directory article")).toHaveCount(1);
    }
    if (route === "Traffic & News") {
      await page.getByLabel("Advisory category").selectOption("Utilities");
      await expect(page.locator(".news-list button")).toHaveCount(2);
    }
    if (route === "Leadership") {
      await page.getByRole("button", { name: "Chatak Nala", exact: true }).click();
      await expect(page.getByRole("dialog").getByText(/Bridge narrowed/)).toBeVisible();
      await page.getByRole("button", { name: "Close", exact: true }).click();
    }
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(390);
  }
});
test("no WebGL or external network still permits map use", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      ...args: Parameters<typeof get>
    ) {
      return args[0] === "webgl2" ? null : Reflect.apply(get, this, args);
    } as typeof get;
  });
  await page.route("https://**", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator(".static-map")).toBeVisible();
  await page.getByRole("button", { name: "University Road · 68%" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});
