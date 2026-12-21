import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
});
try {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    page.on("pageerror", (e) => console.error(e.message));
    page.on("console", (m) => console.log(m.text().slice(0, 150)));
    let pages = [];
    await page.route("**/api/analyze", (route) => {
      pages = route.request().postDataJSON().pages;
      return route.fulfill({
        json: {
          title: "Contract",
          language: "pl",
          document_type: "contract",
          summary: "One. Two. Three.",
          key_points: [],
          facts: [],
        },
      });
    });
    await page.goto("http://127.0.0.1:4173" + (process.env.PAGES_BASE || "/"));
    await page
      .locator("input")
      .setInputFiles(process.argv[2], { timeout: 5000 });
    await page
      .locator(".results,[role=alert]")
      .first()
      .waitFor({ timeout: 15000 });
    console.log(await page.locator("main").innerText());
    assert.equal(pages.length, 12);
    assert.ok(pages[10].image?.startsWith("/9j/"));
    assert.ok(pages[0].text.includes("Nordwave"));
    await page.getByText("JSON preview").click();
    assert.equal(
      JSON.parse(await page.locator("pre").innerText()).language,
      "pl",
    );
    await Promise.all([
      page.waitForEvent("download"),
      page.getByText("Download JSON").click(),
    ]);
    await page.reload();
    await page.getByText("History", { exact: true }).click();
    await page.locator(".row").click();
    assert.ok(await page.locator(".results").isVisible());
    console.log("Passed");
  } finally {
    await browser.close();
  }
} finally {
  server.httpServer.close();
}
