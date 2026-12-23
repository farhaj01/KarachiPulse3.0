import { chromium } from "@playwright/test";
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (msg) => {
    if (["error", "warning"].includes(msg.type())) console.log(msg.text().slice(0, 400));
  });
  await page.goto(process.env.PREVIEW_URL || "http://127.0.0.1:3000", { timeout: 90000 });
  await page.waitForTimeout(2800);
  for (const [width, height] of [
    [1440, 960],
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    await page.waitForTimeout(900);
    await page.screenshot({ path: "/tmp/kp-" + width + ".png", fullPage: width === 390 });
    console.log(
      width,
      await page.locator(".surface").first().getAttribute("style"),
      await page.evaluate(() => document.documentElement.scrollWidth),
    );
  }
} finally {
  await browser.close();
}
