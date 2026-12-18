import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
test.use({
  launchOptions: { executablePath: process.env.STUDIO_CHROME },
  viewport: { width: 1360, height: 870 },
});
test("save, import, render, watch and download", async ({ page }) => {
  test.setTimeout(120000);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base);
  await page.getByRole("button", { name: "New project" }).click();
  await page.getByText("Plinko Rush", { exact: true }).waitFor();
  await page.screenshot({ path: "storage/gallery.png" });
  await page.getByRole("button", { name: "Customize" }).first().click();
  await page.getByLabel("Template", { exact: true }).selectOption("pendulum");
  await page.getByLabel("Duration", { exact: true }).fill("2");
  await page.keyboard.press("Tab");
  await page.getByTitle("Diagnostics").click();
  await page.locator(".overlay canvas").waitFor({ timeout: 15000 });
  await page.getByTitle("Play", { exact: true }).click();
  await page.waitForTimeout(800);
  await page.getByTitle("Pause", { exact: true }).click();
  await page.screenshot({ path: "storage/pendulum.png" });
  await page.getByTitle("Step").click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText("Project saved")).toBeVisible();
  const download = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  const path = await (await download).path();
  await page.locator("input[type=file]").setInputFiles(path);
  await expect(page.getByLabel("Duration", { exact: true })).toHaveValue("2");
  const c = {
    ...JSON.parse(readFileSync(path, "utf8")),
    width: 360,
    height: 640,
    duration: 2,
    format: "webm",
    name: "Browser test " + Date.now(),
  };
  await page.locator("input[type=file]").setInputFiles({
    name: "scene.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(c)),
  });
  await expect(page.getByLabel("Project name")).toHaveValue(c.name);
  const submission = page.waitForResponse(
    (r) => r.url().endsWith("/render/jobs") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Render", exact: true }).click();
  const { id } = await (await submission).json();
  const job = page.locator(".job").filter({ hasText: id });
  await expect(job).toContainText("completed", { timeout: 90000 });
  await job.locator("a").click();
  const video = page.locator("article").filter({ hasText: c.name });
  await expect(video).toContainText("360×640");
  await video.locator("video").evaluate(async (v) => {
    await (v as HTMLVideoElement).play();
  });
  await expect
    .poll(() =>
      video
        .locator("video")
        .evaluate((v) => (v as HTMLVideoElement).currentTime),
    )
    .toBeGreaterThan(0);
  const file = page.waitForEvent("download");
  await video.getByText("Download").click();
  expect((await file).suggestedFilename()).toContain(".webm");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "storage/mobile.png" });
  expect(errors).toEqual([]);
});

test("browse the collection and edit a reveal recipe", async ({ page }) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await expect(page.locator(".gallery article")).toHaveCount(12);
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByText("Plinko Rush", { exact: true })).toHaveCount(0);
  await page.getByLabel("Category", { exact: true }).selectOption("Reveal");
  await page.getByLabel("Search templates").fill("B305");
  const card = page.locator(".gallery article");
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("Ink Horizon");
  await card.getByTitle("Favorite").click();
  await page.getByRole("button", { name: "Favorites" }).click();
  await card.getByText("Customize").click();
  await expect(page.getByLabel("Template", { exact: true })).toHaveValue(
    "landscape",
  );
  await page.getByLabel("Cycles", { exact: true }).fill("3");
  await page.keyboard.press("Tab");
  const download = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  const file = await (await download).path();
  expect(JSON.parse(readFileSync(file, "utf8"))).toMatchObject({
    template: "landscape",
    rounds: 3,
  });
});
