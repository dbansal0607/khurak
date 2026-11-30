import { expect, test, type APIRequestContext } from "@playwright/test";
import { samples } from "../lib/samples";
import type { Draft } from "../lib/domain";

async function publishFixture(
  api: APIRequestContext,
  origin: string,
  transcript: string,
) {
  async function write(
    path: string,
    data: unknown,
    method = "POST",
  ): Promise<Draft> {
    const response = await api.fetch("/api/drafts" + path, {
      method,
      data,
      headers: { origin },
    });
    expect(response.status(), await response.text()).toBeLessThan(300);
    return response.json();
  }
  let d = await write("", { transcript, language: "en" });
  const path = "/" + d.id;
  d = await write(path + "/extract", { revision: d.revision, mode: "demo" });
  const review = d.review!;
  review.rows.forEach((row) => {
    row.matched = true;
  });
  d = await write(path, { revision: d.revision, review }, "PATCH");
  d = await write(path + "/verify", {
    revision: d.revision,
    assertedDemoReview: true,
  });
  return write(path + "/publish", { revision: d.revision });
}

test("A4 labels and activity planner contain only the selected output; wallet celebrates one new report", async ({
  page,
  baseURL,
}, info) => {
  const d = await publishFixture(page.request, baseURL!, samples[4].text);
  await page.addInitScript(() => {
    window.print = () => {
      document.body.dataset.printRequested = "yes";
    };
  });
  await page.goto("/bhejo/" + d.id);
  await page
    .getByRole("button", { name: "Print my medicine timetable" })
    .click();
  const plan = page.locator('[data-print-surface="timetable"]');
  await expect(
    plan.getByRole("columnheader", { name: "Exact time" }),
  ).toBeVisible();
  await expect(plan.getByText("08:30", { exact: true })).toBeVisible();
  await expect(plan.getByText("20:15", { exact: true })).toBeVisible();
  await expect(plan.getByRole("columnheader", { name: "Night" })).toHaveCount(
    0,
  );
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.locator(".share-box")).toBeHidden();
  await expect(plan.locator("tbody tr")).toHaveCount(1);
  const pdf = await page.pdf({
    path: info.outputPath("medicine-timetable.pdf"),
    preferCSSPageSize: true,
  });
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  await page.emulateMedia({ media: "screen" });
  await page.getByRole("button", { name: "Print medicine labels" }).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-label")).toHaveCount(1);
  await expect(plan).toHaveCount(0);
  await page.emulateMedia({ media: "screen", reducedMotion: "reduce" });
  await page.goto("/c/" + d.cardToken);
  const wallet = page.getByRole("region", { name: "Demo A", exact: true });
  await expect(wallet.getByText("Package photo unavailable")).toBeVisible();
  const done = wallet.getByRole("checkbox").first();
  await done.check();
  await expect(wallet.locator("[data-dose-burst]")).toBeAttached();
  await expect(wallet.locator("[data-dose-burst]")).toHaveCSS(
    "animation-name",
    "none",
  );
  await page.reload();
  await expect(done).toBeChecked();
  await expect(wallet.locator("[data-dose-burst]")).toHaveCount(0);
  await done.uncheck();
  await expect(wallet.locator("[data-dose-burst]")).toHaveCount(0);
});
test("as-needed instructions print apart from scheduled doses and never create daily boxes", async ({
  page,
  baseURL,
}) => {
  const d = await publishFixture(page.request, baseURL!, samples[5].text);
  await page.addInitScript(() => {
    window.print = () => {};
  });
  await page.goto("/bhejo/" + d.id);
  await page
    .getByRole("button", { name: "Print my medicine timetable" })
    .click();
  const plan = page.locator('[data-print-surface="timetable"]');
  await expect(plan.getByRole("heading", { name: "As needed" })).toBeVisible();
  await expect(plan).toContainText("Demo B");
  await expect(plan).toContainText("At most once a day");
  await expect(plan.getByRole("table")).toHaveCount(0);
});
