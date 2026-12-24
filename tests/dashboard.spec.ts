import { expect, test } from "@playwright/test";
const now = Date.now();
const story = (id: number, title: string, topic: string, corridor = false) => ({
  id: "https://news.test/" + id,
  title,
  url: "https://news.test/" + id,
  source: "Test Daily",
  published: new Date(now - id * 60000).toISOString(),
  topic,
  corridor,
});
const newsFeed = {
  items: [
    story(1, "University Road diversion extended", "Traffic", true),
    story(2, "Power outage in Orangi", "Utilities"),
    story(3, "Two arrested in Saddar", "Safety"),
  ],
  sources: [{ name: "Test Daily", ok: true, count: 3 }],
  outlook: {
    temperature: 24,
    rain: 5,
    wind: 9,
    visibility: 8,
    aqi: 140,
    time: "2026-12-24T12:00+05:00",
  },
  fetched: new Date(now).toISOString(),
};
test.beforeEach(async ({ page }) => {
  await page.route("**/api/news", (route) => route.fulfill({ json: newsFeed }));
  page.on("pageerror", (err) => {
    throw err;
  });
});
test("3D view, filters, details and charts", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".surface")).toHaveCSS("opacity", "1", { timeout: 15000 });
  await page
    .getByRole("button", { name: /^Sample: Gulistan-e-Jauhar/ })
    .first()
    .click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/no published source for this project/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Green Line extension ·/ }).click();
  await expect(dialog.getByText("About 75% complete")).toBeVisible();
  await expect(dialog.getByRole("link", { name: /Green Line extension to close/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Map layers" }).click();
  await page.getByRole("checkbox", { name: "University Road" }).uncheck();
  await expect(page.locator(".pin")).toHaveCount(10);
  await page.getByRole("button", { name: "Close layers" }).click();
  await page.getByLabel("Filter map by district").selectOption("Central");
  await expect(page.locator(".pin")).toHaveCount(1);
  await page.getByLabel("Filter map by district").selectOption("All districts");
  await page.getByLabel("Expand map").click();
  await page.getByRole("button", { name: "Traffic", exact: true }).click();
  await page.getByLabel("Toggle 3D view").click();
  await expect(page.getByLabel("Toggle 3D view")).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Complaints", exact: true }).click();
  await expect(page.locator(".pin")).toHaveCount(10);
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
  await dialog.getByText("Save and choose who to send to").click();
  const code = (await dialog.locator(".copy-id").innerText()).trim();
  expect(code).toMatch(/^KHI-\d{4}-\d{4}$/);
  await expect(dialog.getByText(/No authority has it until you send it/)).toBeVisible();
  await dialog.getByText("Open my report").click();
  await expect(
    dialog.getByRole("heading", { name: "Karachi Water & Sewerage Corporation" }),
  ).toBeVisible();
  await expect(dialog.getByRole("link", { name: "Call 1334" })).toHaveAttribute("href", "tel:1334");
  await expect(dialog.getByText("Not sent yet")).toBeVisible();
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
  for (const route of [
    "University Road",
    "Projects",
    "Traffic & News",
    "Leadership",
    "Complaints",
    "Overview",
  ]) {
    await page.getByRole("button", { name: "Navigation menu" }).click();
    await page.getByRole("navigation", { name: "Mobile" }).getByText(route).click();
    await expect(page.getByRole("navigation", { name: "Mobile" })).toHaveCount(0);
    if (route === "Projects") {
      await page.getByLabel("Search projects").fill("NIPA");
      await expect(page.locator(".directory article")).toHaveCount(1);
    }
    if (route === "Traffic & News") {
      await page.getByRole("button", { name: /^Utilities/ }).click();
      await expect(page.locator(".daily .story")).toHaveCount(1);
      await page.getByRole("button", { name: /^All/ }).click();
      await page.getByRole("button", { name: "University Road only" }).click();
      await expect(page.locator(".daily .story")).toHaveCount(1);
    }
    if (route === "Leadership") {
      await page.getByRole("button", { name: /Stormwater overhaul/ }).click();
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
  await page.getByRole("button", { name: /^Green Line extension ·/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.goto("/university-road");
  await expect(page.locator(".corridor-map .static-map")).toBeVisible();
  await page.getByRole("button", { name: "Hassan Square bridge U-turn, Closed" }).click();
  await expect(page.locator(".work-detail .title")).toHaveText("Hassan Square bridge U-turn");
});

test("University Road map, trip check and a report from the map", async ({ page }) => {
  await page.goto("/university-road#hassan-nipa");
  await expect(page.locator(".corridor-map .surface")).toHaveCSS("opacity", "1", { timeout: 15000 });
  const detail = page.locator(".work-panel");
  await expect(detail.getByRole("heading", { level: 2 })).toHaveText("Hassan Square to NIPA");
  await expect(detail.getByText("Closed to through traffic")).toBeVisible();
  await expect(detail.getByRole("link", { name: /remains incomplete/ })).toHaveAttribute(
    "href",
    /dawn\.com/,
  );
  await page.getByText("All work sites").click();
  await expect(page).toHaveURL(/university-road$/);
  await page.getByRole("button", { name: /^Now open/ }).click();
  await expect(page.locator(".work-row")).toHaveCount(3);

  await page.getByLabel("From", { exact: true }).selectOption("NIPA Chowrangi");
  await page.getByLabel("To", { exact: true }).selectOption("Hassan Square");
  await expect(page.getByText("No closure is reported on your side.")).toBeVisible();
  await page.getByLabel("Swap start and destination").click();
  await expect(page.getByText(/Your side of the road is closed/)).toBeVisible();

  await page.locator(".corridor-map").scrollIntoViewIfNeeded();
  const box = (await page.locator(".corridor-map").boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.62, box.y + box.height * 0.62);
  await page.getByRole("button", { name: "Report here" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Description").fill("Trench left open beside the footpath.");
  await dialog.getByText("Save and choose who to send to").click();
  const mail = await dialog
    .getByRole("link", { name: /^Email / })
    .first()
    .getAttribute("href");
  expect(decodeURIComponent(mail!)).toContain("Trench left open beside the footpath.");
  expect(mail).toContain("mayor@kmc.gos.pk");
});
test("News failure is explained, and the last copy is kept", async ({ page }) => {
  await page.unroute("**/api/news");
  let up = false;
  await page.route("**/api/news", (route) =>
    up ? route.fulfill({ json: newsFeed }) : route.fulfill({ status: 503, json: {} }),
  );
  await page.goto("/traffic");
  await expect(page.locator(".daily").getByText("Headlines could not be loaded")).toBeVisible();
  up = true;
  await page.locator(".daily").getByText("Try again").click();
  await expect(page.locator(".daily .story")).toHaveCount(3);
  up = false;
  await page.reload();
  await expect(page.locator(".daily").getByText(/Offline copy from/)).toBeVisible();
  await expect(page.locator(".daily .story")).toHaveCount(3);
});
