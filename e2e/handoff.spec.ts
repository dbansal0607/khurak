import { test, expect, type Page } from "@playwright/test";
import { samples } from "../lib/samples";

async function choose(page: Page, title: string) {
  await page.getByRole("button", { name: "Use a sample" }).click();
  await page.getByRole("button", { name: new RegExp("^" + title) }).click();
}
test("keyless home, unsupported transcript and actual blocking review", async ({
  page,
}, info) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Create a medicine card" }),
  ).toBeVisible();
  await page.screenshot({
    path: info.outputPath("desktop.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Live Gemini" }).click();
  await expect(page.getByText("Key not configured.")).toBeVisible();
  await page.getByRole("button", { name: "Demo Mode" }).click();
  await page
    .getByLabel("Medicine instructions")
    .fill("An unsupported fictional example");
  await page.getByRole("button", { name: "Banao · Build card" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText(
    "listed fictional examples",
  );
  await expect(page.getByLabel("Medicine instructions")).toHaveValue(
    "An unsupported fictional example",
  );
  page.once("dialog", (d) => d.accept());
  await choose(page, "Three medicines");
  await page.getByRole("button", { name: "Banao · Build card" }).click();
  await expect(
    page.getByRole("heading", { name: "Check each medicine" }),
  ).toBeVisible();
  await expect(
    page.getByText("Duration corrected from 3 to 5 days."),
  ).toBeVisible();
  await page.getByLabel("I checked the dummy packages").check();
  await page.getByRole("button", { name: "Verify review" }).click();
  await expect(page.getByRole("status")).toContainText("Confirm the package");
  await expect(page.getByRole("button", { name: "Publish card" })).toHaveCount(
    0,
  );
  await page.getByRole("link", { name: "Edit transcript in BOLO" }).click();
  await expect(page.getByLabel("Medicine instructions")).toHaveValue(
    samples[0].text,
  );
});
test("exact times, distinct amounts, one printed label and anonymous Hindi card", async ({
  page,
  browser,
}, info) => {
  await page.goto("/");
  await choose(page, "Exact times");
  await page.getByRole("button", { name: "Banao · Build card" }).click();
  await expect(page.getByLabel("Local clock time").first()).toHaveValue(
    "08:30",
  );
  await page.getByLabel("Local clock time").last().fill("21:45");
  await page
    .getByLabel("What did you confirm")
    .fill(
      "Compared both local times and amounts with the fictional package sheet.",
    );
  await page.getByLabel("I matched this package").check();
  await page.getByLabel("I checked the dummy packages").check();
  await page.getByRole("button", { name: "Verify review" }).click();
  await page.getByRole("button", { name: "Publish card" }).click();
  await expect(
    page.getByRole("heading", { name: "Your card is ready" }),
  ).toBeVisible();
  await expect(page.locator(".print-label")).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: "Open WhatsApp" }),
  ).toBeDisabled();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-label")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  const url = await page.getByLabel("Card link").inputValue();
  const anonymous = await browser.newContext({
    viewport: { width: 360, height: 800 },
  });
  const phone = await anonymous.newPage();
  await phone.addInitScript(() =>
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [],
        cancel() {},
        addEventListener() {},
        removeEventListener() {},
      },
    }),
  );
  await phone.goto(url);
  await expect(phone.locator(".dose-card")).toHaveCount(2);
  await expect(phone.locator(".dose-card").first()).toContainText("08:30 बजे");
  await expect(phone.locator(".dose-card").first()).toContainText("1 गोली");
  await expect(phone.locator(".dose-card").last()).toContainText("21:45 बजे");
  await expect(phone.locator(".dose-card").last()).toContainText("1/2 गोली");
  await phone.getByRole("button", { name: "सभी निर्देश सुनिए" }).click();
  await expect(phone.getByRole("status")).toContainText(
    "हिंदी आवाज़ उपलब्ध नहीं है",
  );
  await expect(phone.getByText(samples[4].text)).toHaveCount(0);
  expect(
    await phone.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBeTruthy();
  await phone.screenshot({
    path: info.outputPath("patient-mobile.png"),
    fullPage: true,
  });
  const privateUrl = page.url();
  const privateResponse = await phone.goto(privateUrl);
  expect(privateResponse?.status()).toBe(404);
  await anonymous.close();
  const plain = await browser.newContext({ javaScriptEnabled: false });
  const plainPage = await plain.newPage();
  await plainPage.goto(url);
  await expect(plainPage.getByText("21:45 बजे")).toBeVisible();
  await plain.close();
});
test("mobile home reflows and browser microphone failure preserves input", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechRecognition", { value: undefined });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      value: undefined,
    });
  });
  await page.goto("/");
  await page.getByLabel("Medicine instructions").fill("Fictional transcript");
  await page.getByRole("button", { name: /Browser mic|ब्राउज़र माइक/ }).click();
  await expect(page.getByRole("status")).toContainText(
    /Browser mic unavailable|ब्राउज़र माइक उपलब्ध नहीं है/,
  );
  await expect(page.getByLabel("Medicine instructions")).toHaveValue(
    "Fictional transcript",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: info.outputPath("home-mobile.png"),
    fullPage: true,
  });
});
