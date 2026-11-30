import { test, expect, type APIRequestContext } from "@playwright/test";
import sharp from "sharp";
import { packageIdentity } from "../lib/package-identity";
import type { Draft, Review } from "../lib/domain";
import { samples } from "../lib/samples";

async function openReview(api: APIRequestContext, origin: string) {
  const write = async (path: string, data: unknown, method = "POST") => {
    const response = await api.fetch("/api/drafts" + path, {
      method,
      data,
      headers: { origin },
    });
    expect(response.ok(), await response.text()).toBeTruthy();
    return (await response.json()) as Draft;
  };
  let draft = await write("", { transcript: samples[4].text, language: "en" });
  const path = "/" + draft.id;
  draft = await write(path + "/extract", {
    mode: "demo",
    revision: draft.revision,
  });
  const save = (d: Draft, review: Review) =>
    write(path, { review, revision: d.revision }, "PATCH");
  return { draft, path, write, save };
}

test("an optional actual package photo is private until the matching row is published", async ({
  page,
  request,
  baseURL,
}) => {
  const { draft, path, write, save } = await openReview(page.request, baseURL!);
  const review = draft.review!,
    row = review.rows[0];
  const data = {
    action: "upload",
    draftId: draft.id,
    revision: draft.revision,
    rowId: row.id,
    identity: packageIdentity(row),
  };
  const upload = (encoded: string) =>
    page.request.post("/api/package-photos", {
      headers: { origin: baseURL! },
      data: { ...data, encoded },
    });
  expect((await upload("bm90YW5pbWFnZQ==")).status()).toBe(422);
  const bytes = await sharp({
    create: { width: 16, height: 16, channels: 3, background: "#c7ad87" },
  })
    .png()
    .toBuffer();
  const uploaded = await upload(bytes.toString("base64"));
  expect(uploaded.status(), await uploaded.text()).toBe(200);
  const { id } = await uploaded.json();
  const imagePath = "/api/package-photos/" + id;
  expect((await page.request.get(imagePath)).headers()["content-type"]).toBe(
    "image/webp",
  );
  expect((await request.get(imagePath)).status()).toBe(404);
  row.matched = true;
  row.photoChoice = { kind: "actual", id };
  const mismatch = structuredClone(review);
  mismatch.rows[0].strength = "different";
  mismatch.rows[0].reason = "Compared with the fictional source";
  let current = await save(draft, mismatch);
  const denied = await page.request.post("/api/drafts" + path + "/verify", {
    headers: { origin: baseURL! },
    data: { revision: current.revision, assertedDemoReview: true },
  });
  expect(denied.status()).toBe(422);
  expect((await denied.json()).error.code).toBe("PHOTO_MISMATCH");
  current = await save(current, review);
  current = await write(path + "/verify", {
    revision: current.revision,
    assertedDemoReview: true,
  });
  current = await write(path + "/publish", { revision: current.revision });
  const publicPhoto = await request.get(imagePath);
  expect(publicPhoto.ok()).toBeTruthy();
  expect((await publicPhoto.body()).subarray(8, 12).toString()).toBe("WEBP");
  await page.goto("/c/" + current.cardToken);
  await expect(page.locator('img[src="' + imagePath + '"]')).toBeVisible();
});

test("CHECK suggests a licensed exact package automatically and publishes only the selected reference", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator("#locale").selectOption("en");
  await page
    .getByLabel("Medicine instructions")
    .fill("Favipill 800 mg one tablet in the morning");
  await page.getByLabel(/Patient phone number/).fill("+919876543210");
  await page.getByRole("button", { name: "Build card" }).click();
  await expect(
    page.getByRole("button", { name: "Confirm reviewed" }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: /Edit medicine 1/ }),
  ).toHaveAttribute("aria-expanded", "true");
  await page
    .getByLabel("Re-enter the checked package name to resolve the conflict")
    .fill("Favipill");
  await page.getByRole("button", { name: "Record source comparison" }).click();
  const match = page.getByRole("button", { name: "Confirm image" }).first();
  await expect(match).toBeVisible({ timeout: 15000 });
  await match.click();
  await expect(page.getByText("Confirmed", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Confirm reviewed" }).click();
  const link = await page.locator("input[readonly]").inputValue();
  await page.goto(link);
  const med = page.getByRole("region", { name: "Favipill", exact: true });
  await expect(med.locator("figure img")).toBeVisible();
  await expect(med.locator("figure")).toContainText("Biswarup Ganguly");
});

test("pharmacist can preview, remove, and replace an uploaded package photo before publishing", async ({
  page,
  baseURL,
}) => {
  const { draft } = await openReview(page.request, baseURL!);
  await page.goto("/check/" + draft.id);
  await page
    .getByText("Photo options and product details", { exact: true })
    .click();
  const upload = async (background: string) => {
    const payload = await sharp({
      create: { width: 48, height: 48, channels: 3, background },
    })
      .png()
      .toBuffer();
    const chooser = page.waitForEvent("filechooser");
    await page
      .getByRole("button", { name: "Upload actual package photo" })
      .click();
    await (
      await chooser
    ).setFiles({
      name: "test-package.png",
      mimeType: "image/png",
      buffer: payload,
    });
    const image = page.getByRole("img", { name: "Actual package photo" });
    await expect(image).toBeVisible();
    return await image.getAttribute("src");
  };
  const first = await upload("#224f43");
  await page.getByRole("button", { name: "Remove photo" }).click();
  await expect(
    page.getByRole("img", { name: "Actual package photo" }),
  ).toHaveCount(0);
  const second = await upload("#e6c9a0");
  expect(second).not.toEqual(first);
  await page.getByRole("button", { name: "Confirm reviewed" }).click();
  const link = await page.locator("input[readonly]").inputValue();
  await page.goto(link);
  await expect(page.locator('figure img[src="' + second + '"]')).toBeVisible();
  await expect(page.locator('img[src="' + first + '"]')).toHaveCount(0);
});
test("Dolo returns two exact packs, tolerates a broken preview and preserves the confirmed image in another browser", async ({
  page,
  browser,
  baseURL,
}) => {
  const { draft, save } = await openReview(page.request, baseURL!);
  const review = draft.review!,
    row = review.rows[0];
  Object.assign(row, {
    name: "Dolo",
    strength: "650 mg",
    formulation: "tablet",
    reason: "Compared the fictional prescription and dispensed pack.",
    matched: true,
  });
  await save(draft, review);
  await page.goto("/check/" + draft.id);
  const figure = page.locator("figure").filter({ hasText: "Pharmassist" });
  await expect(figure.locator("img")).toHaveAttribute(
    "src",
    "/references/dolo-650.webp",
  );
  await page.getByRole("button", { name: "Choose another" }).click();
  await expect(figure.locator("img")).toHaveAttribute(
    "src",
    "/references/dolo-650-alt.webp",
  );
  await page.getByRole("button", { name: "Skip this image" }).click();
  await expect(figure.locator("img")).toHaveAttribute(
    "src",
    "/references/dolo-650.webp",
  );
  await page.route("**/references/dolo-650.webp", (r) => r.abort());
  await page.reload();
  await expect(figure.locator("img")).toHaveAttribute(
    "src",
    "/references/dolo-650-alt.webp",
  );
  await page.getByRole("button", { name: "Confirm image" }).click();
  await page.getByRole("button", { name: "Confirm reviewed" }).click();
  const url = await page.locator("input[readonly]").inputValue();
  const second = await browser.newContext({
    viewport: { width: 360, height: 800 },
  });
  try {
    const phone = await second.newPage();
    await phone.goto(url);
    await phone.reload();
    const image = phone.locator(
      'figure img[src="/references/dolo-650-alt.webp"]',
    );
    await expect(image).toBeVisible();
    expect(
      await image.evaluate((el) => (el as HTMLImageElement).naturalWidth),
    ).toBeGreaterThan(0);
    await expect(phone.locator("figure")).toContainText("CC BY 4.0");
  } finally {
    await second.close();
  }
});
