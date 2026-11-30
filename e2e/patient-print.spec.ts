import { expect, test, type APIRequestContext } from "@playwright/test";
import { samples } from "../lib/samples";
import type { Draft } from "../lib/domain";

async function publishFixture(
  api: APIRequestContext,
  origin: string,
  transcript: string,
  mode: "demo" | "local" = "demo",
  courseStart?: string,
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
  d = await write(path + "/extract", { revision: d.revision, mode });
  const review = d.review!;
  review.rows.forEach((row) => {
    row.matched = true;
  });
  d = await write(path, { revision: d.revision, review: {...review, courseStart} }, "PATCH");
  d = await write(path + "/verify", {
    revision: d.revision,
    assertedDemoReview: true,
  });
  return write(path + "/publish", { revision: d.revision });
}

test("a confirmed start produces dated multi-week A4 tracker pages, separately from package labels", async ({
  page,
  baseURL,
}, info) => {
  const source = "Telma one tablet at 08:30 and half a tablet at 20:15 for 30 days. Dolo one tablet in the morning for three days.";
  const d = await publishFixture(page.request, baseURL!, source, "local");
  await page.addInitScript(() => {
    window.print = () => {
      document.body.dataset.printRequested = "yes";
    };
  });
  await page.goto("/bhejo/" + d.id);
  const printTracker = page.getByRole("button", { name: "Print activity tracker" });
  await expect(page.getByLabel("Course start date", {exact:false})).toHaveValue("");
  await printTracker.click();
  await expect(page.locator("body")).not.toHaveAttribute("data-print-requested","yes");
  await page.getByLabel("Course start date",{exact:false}).fill("2028-02-26");
  await page.getByLabel("Days to print").selectOption("30");
  await printTracker.click();
  const plan = page.locator('[data-print-surface="tracker"]');
  await expect(plan.locator("[data-week]")).toHaveCount(5);
  await expect(plan.locator('time[datetime="2028-02-29"]')).toHaveCount(1);
  await expect(plan.locator('time[datetime="2028-03-26"]')).toHaveCount(1);
  await expect(plan.locator("tbody tr").first()).toContainText("08:30");
  await expect(plan.locator("tbody tr").nth(1)).toContainText("20:15");
  await expect(plan.locator('td[data-active="true"]')).toHaveCount(63);
  await expect(plan.locator('td[data-active="false"]')).toHaveCount(27);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.locator(".share-box")).toBeHidden();
  await expect(plan.locator("tbody tr")).toHaveCount(15);
  const pdf = await page.pdf({
    path: info.outputPath("activity-tracker.pdf"),
    preferCSSPageSize: true,
  });
  expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length).toBe(5);
  await page.emulateMedia({ media: "screen" });
  await page.getByRole("button", { name: "Print medicine labels" }).click();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-label")).toHaveCount(2);
  await expect(plan).toHaveCount(0);
});

test("tracker reuses the published course date and keeps medicines of unspecified duration outside the grid", async ({page,baseURL})=>{
  const source="Dolo one tablet each morning for five days. Telma one tablet at night.";
  const d=await publishFixture(page.request,baseURL!,source,"local","2027-01-29");
  await page.addInitScript(()=>{window.print=()=>{};});
  await page.goto("/bhejo/"+d.id);
  await expect(page.getByLabel("Course start date")).toHaveValue("2027-01-29");
  await expect(page.getByLabel("Course start date")).not.toHaveAttribute("readonly","");
  await page.getByRole("button",{name:"Print activity tracker"}).click();
  const tracker=page.locator('[data-print-surface="tracker"]');
  await expect(tracker.locator('td[data-active="true"]')).toHaveCount(5);
  await expect(tracker.getByRole("heading",{name:"Duration unspecified"})).toBeVisible();
  await expect(tracker.locator("tbody")).not.toContainText("Telma");
  await expect(tracker.locator('time[datetime="2027-02-02"]')).toHaveCount(1);
});

test("wallet celebrates a newly reported dose once and respects reduced motion", async ({page,baseURL}) => {
  const d = await publishFixture(page.request, baseURL!, samples[4].text);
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
    .getByRole("button", { name: "Print activity tracker" })
    .click();
  const plan = page.locator('[data-print-surface="tracker"]');
  await expect(plan.getByRole("heading", { name: "As needed" })).toBeVisible();
  await expect(plan).toContainText("Demo B");
  await expect(plan).toContainText("At most once a day");
  await expect(plan.getByRole("table")).toHaveCount(0);
});
