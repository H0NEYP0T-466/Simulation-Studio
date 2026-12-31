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

test("flag preview changes answers, narrows its pool and replays exported choices", async ({
  page,
}) => {
  test.setTimeout(120000);
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("Flag Decoder");
  await page.getByText("Customize", { exact: true }).click();
  const order = page.locator(".answer-list");
  await expect(order).toContainText("Vietnam · Seychelles");
  const grid = page.getByRole("spinbutton", { name: "Grid size", exact: true });
  const initialGrid = await grid.inputValue();
  const seed = page.getByRole("spinbutton", { name: "Seed", exact: true });
  await seed.fill("43");
  await seed.press("Tab");
  await expect(order).toContainText("Montenegro · Venezuela");
  await expect(grid).not.toHaveValue(initialGrid);
  await seed.fill("42");
  await seed.press("Tab");
  await expect(grid).toHaveValue(initialGrid);
  await expect(order).toContainText("Vietnam · Seychelles");
  await seed.fill("43");
  await seed.press("Tab");
  await expect(order).toContainText("Montenegro · Venezuela");
  await page.locator(".country-picker summary").click();
  const search = page.getByLabel("Find country");
  await search.fill("Ireland");
  await page.getByRole("checkbox", { name: "Ireland", exact: true }).check();
  await search.fill("Germany");
  const flag = page.waitForResponse(
    (r) => r.url().endsWith("/flags/de.svg") && r.ok(),
  );
  await page.getByRole("checkbox", { name: "Germany", exact: true }).check();
  const rounds = page.getByRole("spinbutton", { name: "Cycles", exact: true });
  await rounds.fill("2");
  await rounds.press("Tab");
  await flag;
  await expect(order).toContainText("Germany");
  await expect(order).toContainText("Ireland");
  await page.locator(".country-picker summary").click();
  const scrub = page.locator(".track input");
  await scrub.evaluate((el) => {
    const field = el as HTMLInputElement;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(field, "4.7");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.screenshot({ path: "storage/flag-editor.png" });
  const download = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  const file = await (await download).path();
  const config = JSON.parse(readFileSync(file, "utf8"));
  expect(config).toMatchObject({ countries: "ie,de", rounds: 2, seed: 43 });
  await page.getByTitle("Undo").click();
  await page.locator("input[type=file]").setInputFiles(file);
  await expect(order).toContainText("Germany");
  await expect(order).toContainText("Ireland");
});

test("batch choices are scoped to quiz templates", async ({ page }) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/batch");
  await page.getByRole("checkbox", { name: "Flag Decoder" }).check();
  await page.getByLabel("Duplicates").selectOption("Questions");
  await page.getByLabel("Country codes").fill("IE, DE, JP, PK");
  await page.getByLabel("Variations").fill("4");
  const result = page.waitForResponse((r) =>
    r.url().endsWith("/simulations/generate"),
  );
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  const response = await result;
  expect(response.status()).toBe(200);
  const configs = await response.json();
  expect(configs[0].countries).toBe("");
  expect(
    [configs[1].question_order, configs[3].question_order]
      .join(",")
      .split(",")
      .sort(),
  ).toEqual(["de", "ie", "jp", "pk"]);
  await expect(page.locator(".cards")).toContainText("Germany");
  await page.screenshot({ path: "storage/flag-batch.png" });
});

test("Planetary Mill previews an earned burst and reports unfinished scenes", async ({
  page,
}) => {
  test.setTimeout(120000);
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("Planetary Mill");
  await page.getByText("Customize", { exact: true }).click();
  const goal = page.getByRole("combobox", { name: "Goal", exact: true });
  await expect(goal).toHaveValue("Fill & burst");
  const button = page.getByRole("button", { name: "Check ending" });
  await button.click();
  await expect(page.getByText(/Burst at .*95 splits/)).toBeVisible({
    timeout: 30000,
  });
  await page.getByLabel("Seek").evaluate((el) => {
    const slider = el as HTMLInputElement;
    Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      "value",
    )!.set!.call(slider, "7.5");
    slider.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await page.screenshot({ path: "storage/mill-editor.png" });
  const duration = page.getByLabel("Duration", { exact: true });
  await duration.fill("1");
  await duration.press("Tab");
  await button.click();
  await expect(page.getByText(/Chamber did not burst/)).toBeVisible({
    timeout: 30000,
  });
  await goal.selectOption("Continuous");
  await expect(button).toHaveCount(0);
});

test("batch preflight warns about a clip too short to burst", async ({
  page,
}) => {
  test.setTimeout(90000);
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/batch");
  await page.getByRole("checkbox", { name: "Orbit Break" }).uncheck();
  await page.locator("summary").filter({ hasText: "Gear Mills" }).click();
  await page.getByRole("checkbox", { name: "Planetary Mill" }).check();
  await page.getByLabel("Variations").fill("1");
  await page
    .getByRole("spinbutton", { name: "Seconds", exact: true })
    .fill("1");
  await page.getByRole("button", { name: "Generate", exact: true }).click();
  await page.getByRole("button", { name: "Preflight 0/1" }).click();
  await expect(
    page.getByText(/Planetary Mill 42 .*Chamber did not burst/),
  ).toBeVisible({ timeout: 30000 });
});

test("finite physics and puzzle results use the current scene", async ({
  page,
}) => {
  test.setTimeout(120000);
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("Event Horizon");
  await page.getByText("Customize", { exact: true }).first().click();
  const goal = page.getByRole("combobox", { name: "Goal", exact: true });
  await expect(goal).toHaveValue("Finish");
  await expect(goal.locator("option")).toHaveText(["Continuous", "Finish"]);
  const check = page.getByRole("button", { name: "Check ending" });
  await check.click();
  await expect(page.getByText(/SUPERNOVA .* ABSORBED/)).toBeVisible({
    timeout: 30000,
  });
  await goal.selectOption("Continuous");
  await expect(check).toHaveCount(0);
  await page.getByLabel("Template", { exact: true }).selectOption("flag");
  await expect(goal).toHaveValue("Finish");
  await check.click();
  await expect(page.getByText(/Seychelles · [0-9.]+s/)).toBeVisible({
    timeout: 30000,
  });
  await page.screenshot({ path: "storage/finite-editor.png" });
});

test("reviewed cut presets apply to gallery download and editor", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("a004-1");
  await expect(page.locator(".gallery article")).toHaveCount(1);
  await expect(page.getByText(/Four straight vanes/)).toBeVisible();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "JSON", exact: true }).click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({ template: "propeller", arms: 4, bend: 0 });
  await page.getByRole("button", { name: "A003-1" }).click();
  await expect(page.getByText(/Three curved continuous/)).toBeVisible();
  await page.screenshot({ path: "storage/cut-preset.png" });
  await page.getByText("Customize", { exact: true }).click();
  const exported = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await exported).path(), "utf8")),
  ).toMatchObject({ template: "propeller", arms: 3, bend: 1.4 });
});

test("a folder search finds all cut mechanics including a base-template preset", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  const search = page.getByLabel("Search templates");
  await search.fill("A041");
  await expect(
    page.getByRole("button", { name: "A041-2", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "A041-2", exact: true }).click();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "JSON", exact: true }).click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({ template: "peg_race", count: 4, rows: 12 });
  await search.fill("A045");
  for (const cut of [1, 2, 3, 4, 5])
    await expect(
      page.getByRole("button", { name: "A045-" + cut, exact: true }),
    ).toBeVisible();
  await page.getByRole("button", { name: "A045-5", exact: true }).click();
  await expect(page.locator(".gallery article")).toHaveCount(1);
  await expect(page.getByText("Solar Flare", { exact: true })).toBeVisible();
});

test("A050 selects either the maze or the counter-rotating pair with its own housing", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  const search = page.getByLabel("Search templates");
  await search.fill("A050");
  await expect(page.locator(".gallery article")).toHaveCount(2);
  await expect(page.getByText("Star Labyrinth", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "A050-3", exact: true }).click();
  await page.getByText("Customize", { exact: true }).click();
  const housing = page.getByRole("combobox", { name: "Housing", exact: true });
  await expect(housing).toHaveValue("Rounded square");
  await housing.selectOption("Round");
  const file = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({ template: "scissor", arms: 2, housing: "Round" });
});

test("the alternate crown cut keeps its shape through the editor and JSON", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("A059-2");
  await page.getByText("Customize", { exact: true }).click();
  const shape = page.getByRole("combobox", { name: "Fuse shape", exact: true });
  await expect(shape).toHaveValue("Crown");
  const file = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({ template: "cherry_fuse", tiles: 19, fuse_shape: "Crown" });
  await shape.selectOption("Cherry");
  await expect(shape).toHaveValue("Cherry");
});

test("the rotating transit preset keeps its independent target and pool limit", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("B062-3");
  await page.getByText("Customize", { exact: true }).click();
  const goal = page.getByRole("spinbutton", {
    name: "F2 transits to release",
    exact: true,
  });
  const count = page.getByRole("spinbutton", {
    name: "Active bodies",
    exact: true,
  });
  await expect(goal).toHaveValue("97");
  await expect(count).toHaveValue("96");
  await expect(count).toHaveAttribute("max", "400");
  const release = page.getByRole("combobox", { name: "Release", exact: true });
  await release.selectOption("Cascade");
  await expect(goal).toHaveCount(0);
  await release.selectOption("Transit");
  await expect(goal).toHaveValue("97");
  const file = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({
    template: "focal_relay",
    count: 96,
    transit_goal: 97,
    spin: 0.8,
    focus_mode: "Transit",
  });
});

test("the paint race switches team count and preserves it in exports", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("A066-1");
  await page.getByText("Customize", { exact: true }).click();
  const mode = page.getByRole("combobox", { name: "Paint teams", exact: true });
  const count = page.getByRole("spinbutton", {
    name: "Active bodies",
    exact: true,
  });
  await expect(mode).toHaveValue("Trio");
  await expect(count).toHaveValue("3");
  await expect(count).toHaveAttribute("min", "3");
  await mode.selectOption("Quartet");
  await expect(count).toHaveValue("4");
  await expect(count).toHaveAttribute("min", "4");
  await mode.selectOption("Duel");
  await expect(count).toHaveValue("2");
  await mode.selectOption("Trio");
  const file = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({
    template: "paint_flood",
    paint_mode: "Trio",
    count: 3,
    tiles: 17,
  });
});

test("reviewed gravity fields reach the editor and survive a manual change", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("A079-3");
  await page.getByText("Customize", { exact: true }).click();
  const field = page.getByRole("combobox", {
    name: "Gravity field",
    exact: true,
  });
  await expect(field).toHaveValue("Compass");
  await field.selectOption("Halo");
  const file = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({ template: "field_rotor", field_mode: "Halo", arms: 4 });
});

test("the alternate eight-gate race opens both lanes", async ({ page }) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("B079-2");
  await page.getByText("Customize", { exact: true }).click();
  const count = page.getByRole("spinbutton", {
    name: "Racers",
    exact: true,
  });
  await expect(count).toHaveValue("2");
  await expect(count).toHaveAttribute("max", "2");
  await expect(
    page.getByRole("spinbutton", { name: "Gates", exact: true }),
  ).toHaveValue("8");
  await page.screenshot({ path: "storage/gate-race.png" });
});

test("an alternate optics cut exports an editable final fan", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("B081-2");
  await page.getByText("Customize", { exact: true }).click();
  const count = page.getByRole("spinbutton", {
    name: "Final rays",
    exact: true,
  });
  await expect(count).toHaveValue("211");
  await count.fill("180");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("spinbutton", { name: "Slit width", exact: true }),
  ).toHaveValue("7");
  const file = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({ template: "slit_focus", count: 180, slit_width: 7 });
});

test("mirror homecoming can be customized by alternate cut ID", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("B082-2");
  await page.getByText("Customize", { exact: true }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Round trips", exact: true }),
  ).toHaveValue("281");
  await page
    .getByRole("spinbutton", { name: "Mirror turn rate", exact: true })
    .fill("-1.3");
  await page.keyboard.press("Tab");
  const file = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({ template: "mirror_home", count: 281, spin: -1.3 });
});

test("recovered wave cut loads the complete wave challenge", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("B083-3");
  await page.getByText("Customize", { exact: true }).click();
  await expect(
    page.getByRole("spinbutton", { name: "Final pairs", exact: true }),
  ).toHaveValue("184");
  await expect(
    page.getByRole("spinbutton", { name: "Focal length", exact: true }),
  ).toHaveValue("46");
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/287 MEETINGS/).first()).toBeVisible({
    timeout: 20000,
  });
  await page.screenshot({ path: "storage/meeting-waves.png" });
});

test("reservoir stores the reviewed final fan and accepts a custom size", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("B084-2");
  await page.getByText("Customize", { exact: true }).click();
  const count = page.getByRole("spinbutton", {
    name: "Final rays",
    exact: true,
  });
  await expect(count).toHaveValue("144");
  await count.fill("212");
  await page.keyboard.press("Tab");
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/ALL 212 HOME/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("confocal duet loads a partial cut and verifies the custom pair count", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("B085-3");
  await page.getByText("Customize", { exact: true }).click();
  const count = page.getByRole("spinbutton", {
    name: "Final pairs",
    exact: true,
  });
  await expect(count).toHaveValue("160");
  await expect(
    page.getByRole("spinbutton", { name: "Path ratio", exact: true }),
  ).toHaveValue("1.24");
  await count.fill("194");
  await page.keyboard.press("Tab");
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/ALL 194 PAIRS TOGETHER/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("flat mirror challenge loads its fan and checks the edited mirror count", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("B086-2");
  await page.getByText("Customize", { exact: true }).click();
  const count = page.getByRole("spinbutton", {
    name: "Final mirrors",
    exact: true,
  });
  await expect(count).toHaveValue("322");
  await count.fill("369");
  await page.keyboard.press("Tab");
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/369 \/ 369 FOCUSED/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("change paddle shape and arm count inside one reviewed burst template", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  await page.goto(base + "/#/templates");
  await page.getByLabel("Search templates").fill("A004-1");
  await page.getByText("Customize", { exact: true }).click();
  const profile = page.getByRole("combobox", {
    name: "Paddle shape",
    exact: true,
  });
  await expect(profile).toHaveValue("Original");
  await profile.selectOption("Whirl");
  const count = page.getByRole("spinbutton", {
    name: "Arms / repeats",
    exact: true,
  });
  await count.fill("3");
  await page.keyboard.press("Tab");
  await page.getByRole("button", { name: "Check ending" }).click();
  const file = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({ template: "propeller", paddle: "Whirl", arms: 3 });
  await page.screenshot({ path: "storage/87-paddle.png" });
});

test("bent and flat trials share a template and switch controls", async ({
  page,
}) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("B088-2");
  await page.getByText("Customize", { exact: true }).click();
  const mode = page.getByRole("combobox", { name: "Mirror mode", exact: true });
  await expect(mode).toHaveValue("Bent");
  await expect(
    page.getByRole("spinbutton", { name: "Final rays", exact: true }),
  ).toHaveValue("221");
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/221 \/ 221 FOCUSED/).first()).toBeVisible({
    timeout: 20000,
  });
  await mode.selectOption("Flat");
  await expect(
    page.getByRole("spinbutton", { name: "Final mirrors", exact: true }),
  ).toHaveValue("221");
});

test("leaf relay supports four mirrors in the editor", async ({ page }) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("B089-2");
  await page.getByText("Customize", { exact: true }).click();
  const mode = page.getByRole("combobox", {
    name: "Mirror layout",
    exact: true,
  });
  await expect(mode).toHaveValue("Trefoil");
  await mode.selectOption("Quatrefoil");
  await expect(
    page.getByRole("spinbutton", { name: "Final laps", exact: true }),
  ).toHaveValue("121");
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/121 LAPS HOME/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("a feed cut selects the correct pivot chain and permits a different bend", async ({
  page,
}) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("B091-6");
  await page.getByText("Customize", { exact: true }).click();
  const mode = page.getByRole("combobox", { name: "Chain mode", exact: true });
  await expect(mode).toHaveValue("Gapped");
  await mode.selectOption("Joined");
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/63 TILES DOWN/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("split spokes retain the preset's fixed ramps and can change pin layout", async ({
  page,
}) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("A094-3");
  await page.getByText("Customize", { exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Paddle shape", exact: true }),
  ).toHaveValue("Split");
  const pins = page.getByRole("combobox", { name: "Pin layout", exact: true });
  await expect(pins).toHaveValue("Rails");
  await pins.selectOption("Funnels");
  const file = page.waitForEvent("download");
  await page.getByTitle("Export JSON").click();
  expect(
    JSON.parse(readFileSync(await (await file).path(), "utf8")),
  ).toMatchObject({
    template: "field_rotor",
    rotor_pins: "Funnels",
    paddle: "Split",
    arms: 4,
  });
});

test("plus arena resolves the contact goal from a gallery cut", async ({
  page,
}) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("A103-2");
  await page.getByText("Customize", { exact: true }).click();
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/NO ROOM LEFT/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("a train feed cut exposes editable bridge sections and a rear-car finish", async ({
  page,
}) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("A106-7");
  await page.getByText("Customize", { exact: true }).click();
  const sections = page.getByRole("spinbutton", {
    name: "Bridge sections",
    exact: true,
  });
  await expect(sections).toHaveValue("7");
  await sections.fill("9");
  await sections.blur();
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/TRAIN ACROSS/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("a feed cut selects a seeded gear and the chosen tooth count", async ({
  page,
}) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("A109-7");
  await page.getByText("Customize", { exact: true }).click();
  const teeth = page.getByRole("spinbutton", {
    name: "Gear teeth",
    exact: true,
  });
  await expect(teeth).toHaveValue("14");
  await teeth.fill("17");
  await teeth.blur();
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/17 \/ 17 TEETH/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("the drop chain crosses its socket and exposes the joined alternative", async ({
  page,
}) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("B111-3");
  await page.getByText("Customize", { exact: true }).click();
  const mode = page.getByRole("combobox", { name: "Chain mode", exact: true });
  await expect(mode).toHaveValue("Drop");
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/83 TILES DOWN/).first()).toBeVisible({
    timeout: 20000,
  });
  await mode.selectOption("Joined");
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/89 TILES DOWN/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("eye counting uses pairs and accepts a different reveal count", async ({
  page,
}) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("A113-7");
  await page.getByText("Customize", { exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Counting task", exact: true }),
  ).toHaveValue("Eyes");
  const pairs = page.getByRole("spinbutton", {
    name: "Eye pairs",
    exact: true,
  });
  await expect(pairs).toHaveValue("12");
  await pairs.fill("16");
  await pairs.blur();
  await page.getByRole("button", { name: "Check ending" }).click();
  await expect(page.getByText(/16 PAIRS/).first()).toBeVisible({
    timeout: 20000,
  });
});

test("family selection preserves designs through customization and undo", async ({
  page,
}) => {
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  test.setTimeout(120000);
  for (const [family, label, first, second] of [
    ["machine_gears", "Gear arrangement", "planetary", "twin_gears"],
    ["break_shapes", "Target design", "diamond", "heart"],
    ["capture_fields", "Field layout", "quadrupole", "binary"],
    ["descent_race", "Obstacle layout", "slalom", "duel"],
    ["curve_tracer", "Curve equation", "helix", "bloom"],
  ]) {
    await page.goto(base + "/#/templates");
    await page.getByLabel("Search templates").fill(first);
    const card = page
      .locator(".gallery article")
      .filter({ has: page.getByLabel(label) });
    await expect(card.getByLabel(label)).toHaveValue(first);
    await card.getByLabel(label).selectOption(second);
    await card.getByText("Customize").click();
    await expect(page.getByLabel("Template", { exact: true })).toHaveValue(
      family,
    );
    await expect(page.getByLabel(label)).toHaveValue(second);
    await page.getByLabel(label).selectOption(first);
    await expect(page.getByLabel(label)).toHaveValue(first);
    await page.getByTitle("Undo", { exact: true }).click();
    await expect(page.getByLabel(label)).toHaveValue(second);
    await page.screenshot({ path: "storage/" + family + ".png" });
  }
});

test("A117 sand lettering and B117 layout survive editor export", async ({
  page,
}) => {
  test.setTimeout(90000);
  const base = process.env.STUDIO_URL || "http://127.0.0.1:8118";
  for (const cut of ["A117-7", "B117-3"]) {
    await page.goto(base + "/#/templates");
    await page.getByLabel("Search templates").fill(cut);
    await page.getByText("Customize", { exact: true }).click();
    if (cut === "A117-7")
      await page.getByLabel(/Sand lettering/).fill("SHELLS");
    else
      await expect(page.getByLabel("Tile arrangement")).toHaveValue(
        "Wide left",
      );
    const file = page.waitForEvent("download");
    await page.getByTitle("Export JSON").click();
    expect(
      JSON.parse(readFileSync(await (await file).path(), "utf8")),
    ).toMatchObject(
      cut === "A117-7"
        ? { template: "sand_name", inscription: "SHELLS" }
        : {
            template: "tile_count",
            tile_layout: "Wide left",
            count_mode: "Compare",
          },
    );
  }
});

for (const [cut, label, value, key] of [
  ["Bext-1", "Merge ladder", "Dev tools", "merge_ladder"],
  ["Bext-3", "Light swaps (0 uses cycles)", "33", "star_swaps"],
  ["Bext-5", "Ink brush", "Brush", "ink_style"],
  ["Bext-15", "Picture subject", "Lahore", "cut_subject"],
  ["Bext-17", "Month race style", "Bike", "sprint_style"],
  ["A351-1", "Pin layout", "Center rift", "rotor_pins"],
  ["A360-1", "Layout repeats", "6", "gate_count"],
  ["A351-2", "Solo damage sequence", "Factorial", "damage_rule"],
  ["A356-4", "Swarm size", "55", "count"],
  ["A359-2", "First wall HP", "816", "first_hp"],
  ["B351-1", "Month race style", "Penguin", "sprint_style"],
  ["B360-3", "Boost rounds", "12", "sprint_boosts"],
  ["B326-1", "Picture subject", "Kiwi", "cut_subject"],
  ["B341-1", "Wink character", "Owl", "blink_face"],
  ["B350-1", "Cue rhythm", "Echo", "blink_pattern"],
  ["A326-1", "Pin layout", "Cross shears", "rotor_pins"],
  ["A326-2", "Battle arena", "Diagonal", "rps_arena"],
  ["A331-2", "Multiplier course", "Heart", "gate_route"],
  ["A341-2", "Gate factors", "Seeded", "gate_factors"],
  ["A198-1", "Layout radius (0 for automatic)", "175", "pin_distance"],
  ["A226-1", "Tray count", "4", "gate_count"],
  ["A313-1", "Split below speed", "580", "split_speed"],
  ["A301-2", "Breath guide", "Ocean", "breath_mode"],
  ["A304-2", "Attention task", "Rows", "memory_mode"],
  ["A311-2", "Rhythm task", "Bend", "rhythm_task"],
  ["A321-2", "Battle arena", "Pillars", "rps_arena"],
  ["B301-1", "Scene subject", "Ocean Beacon", "scene_subject"],
  ["B311-1", "Picture subject", "Animals", "cut_subject"],
  ["B322-1", "Final grid width", "64", "cut_grid"],
  ["A276-1", "Wake style", "Music box", "wake_style"],
  ["B291-1", "Fusion routes", "Wave", "circuit_path"],
  ["A281-2", "Bead layout", "Heart", "bead_layout"],
  ["B281-1", "Light shuffle", "Ripple", "star_pattern"],
  ["A276-2", "Contour shape", "Pinwheel", "contour_shape"],
  ["B276-1", "Feed pattern", "Pulse", "feed_pattern"],
  ["A266-2", "Contour shape", "Infinity", "contour_shape"],
  ["B271-1", "Feed pattern", "Twin", "feed_pattern"],
  ["B266-1", "Shuffle pattern", "Relay", "shuffle_pattern"],
  ["A262-2", "Contour shape", "Twins", "contour_shape"],
  ["B261-1", "Shuffle pattern", "Mirror", "shuffle_pattern"],
  ["A256-2", "Staggered rows", "4", "gate_count"],
  ["A258-1", "Wake style", "Vapor", "wake_style"],
  ["A252-2", "Drain layout", "Funnel", "drain_layout"],
  ["A253-1", "Wake style", "Aurora", "wake_style"],
  ["A241-2", "Drain layout", "Hourglass", "drain_layout"],
  ["A241-1", "Wake style", "Sparks", "wake_style"],
  ["A237-4", "Arena rotation in degrees", "30", "arena_turn"],
  ["A232-1", "Shelf count", "5", "gate_count"],
  [
    "A228-4",
    "Team badges (Classic uses numbers or flags)",
    "Mixed",
    "team_set",
  ],
  ["A211-2", "Light path", "Knot", "light_path"],
  ["A221-4", "Country codes", "br,de,pk,in,us,jp", "countries"],
] as const) {
  test("reviewed controls round-trip " + cut, async ({ page }) => {
    await page.goto(
      (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
    );
    await page.getByLabel("Search templates").fill(cut);
    await page.getByText("Customize", { exact: true }).click();
    const select = ![
      "star_swaps",
      "count",
      "first_hp",
      "sprint_boosts",
      "gate_count",
      "pin_distance",
      "arena_turn",
      "countries",
      "split_speed",
    ].includes(key);
    const input = select
      ? page.getByRole("combobox", { name: label, exact: true })
      : page.getByLabel(label, { exact: true });
    if (select) await input.selectOption(value);
    else {
      await input.fill(value);
      await input.press("Tab");
    }
    if (key === "gate_route") {
      await expect(page.getByText("96 bodies", { exact: true })).toHaveCount(0);
      await expect(
        page.getByLabel("Body radius", { exact: true }),
      ).toBeVisible();
    }
    const file = page.waitForEvent("download");
    await page.getByTitle("Export JSON").click();
    const saved = JSON.parse(readFileSync(await (await file).path(), "utf8"));
    if (key === "damage_rule") expect(saved.name).toBe("Swarm vs Solo");
    expect(saved[key]).toEqual(
      !select && key !== "countries" ? Number(value) : value,
    );
    await page.screenshot({ path: "storage/controls-" + cut + ".png" });
  });
}

test("large recipe lists keep the selected folder and authored timing", async ({
  page,
}) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  const search = page.getByLabel("Search templates");
  await search.fill("A301-1");
  await expect(
    page.getByRole("button", { name: "A301-1", exact: true }),
  ).toBeVisible();
  await page.getByText(/More cuts/).click();
  await expect(
    page.getByRole("button", { name: "A313-1", exact: true }),
  ).toBeVisible();
  await search.fill("A301-2");
  await page.getByText("Customize", { exact: true }).click();
  await expect(page.getByLabel("Duration", { exact: true })).toHaveValue("16");
});

test("find a reviewed preset by its machine setting", async ({ page }) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  await page.getByLabel("Search templates").fill("granite rollers");
  await page.getByLabel("Matching presets").selectOption("A326-1");
  await expect(page.getByLabel("Search templates")).toHaveValue("A326-1");
  await page.getByText("Customize", { exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Pin layout", exact: true }),
  ).toHaveValue("Granite rollers");
});

test("open a scene from an unnumbered compilation", async ({ page }) => {
  await page.goto(
    (process.env.STUDIO_URL || "http://127.0.0.1:8118") + "/#/templates",
  );
  const search = page.getByLabel("Search templates");
  await search.fill("bext-25");
  const group = page.getByRole("region", { name: "Archive source" });
  await expect(group.getByRole("button")).toHaveCount(4);
  await group.getByRole("button", { name: /Lunar Echo/ }).click();
  await expect(search).toHaveValue("B348-1");
  await page.getByText("Customize", { exact: true }).click();
  await expect(
    page.getByRole("combobox", { name: "Wink character" }),
  ).toHaveValue("Moon");
});
