import { test, expect } from "@playwright/test";

test("consented patient reminder reaches a separate caregiver inbox and gets a display receipt", async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(115000);
  const alarm = (Math.floor(Date.now() / 60000) + 1) * 60000;
  const due = new Date(alarm + 15 * 60000);
  const clock = due.toISOString().slice(11, 16);
  const write = async (path: string, data: unknown) => {
    const res = await page.request.post("/api/drafts" + path, {
      data,
      headers: { origin: baseURL! },
    });
    expect(res.ok(), await res.text()).toBeTruthy();
    return res.json();
  };
  let draft = await write("", {
    transcript: "Telma one tablet at " + clock,
    language: "en",
  });
  const path = "/" + draft.id;
  draft = await write(path + "/extract", {
    revision: draft.revision,
    mode: "local",
  });
  draft.review.rows[0].matched = true;
  draft = await write(path + "/confirm", {
    revision: draft.revision,
    review: draft.review,
    assertedDemoReview: true,
  });
  const patient = await browser.newContext({ timezoneId: "UTC" });
  const caregiver = await browser.newContext({ timezoneId: "UTC" });
  try {
    const wallet = await patient.newPage(),
      inbox = await caregiver.newPage();
    await wallet.clock.install({ time: alarm - 6000 });
    await wallet.clock.pauseAt(alarm - 5000);
    await wallet.goto(baseURL + "/c/" + draft.cardToken);
    await wallet.getByLabel("Enable in-app reminders").check();
    await wallet.getByLabel("When to remind me").selectOption("advance45");
    await wallet.getByText("Caregiver alerts", { exact: true }).click();
    const create = wallet.getByRole("button", {
      name: "Create private invitation",
    });
    await expect(create).toBeDisabled();
    await wallet.getByLabel("I agree to share the due time").check();
    await create.click();
    const link = await wallet
      .getByLabel("Give this private invitation")
      .inputValue();
    await inbox.goto(link);
    await inbox.getByRole("combobox").selectOption("en");
    const accept = inbox.getByRole("button", { name: "Accept invitation" });
    await expect(accept).toBeDisabled();
    await inbox
      .getByLabel("I agree to receive upcoming reminder alerts")
      .check();
    await accept.click();
    await expect(
      inbox.getByText("No upcoming caregiver alerts."),
    ).toBeVisible();
    // The server independently enforces the real T-15 window. Only the patient tab's clock is accelerated.
    await new Promise((done) =>
      setTimeout(done, Math.max(0, alarm - Date.now() + 100)),
    );
    const request = wallet.waitForResponse(
      (r) =>
        r.url().endsWith("/api/caregiver") &&
        r.request().postDataJSON().action === "request",
    );
    await wallet.clock.runFor(5200);
    expect((await request).ok()).toBeTruthy();
    await expect(
      wallet.getByRole("button", { name: "Acknowledge reminder" }),
    ).toBeVisible();
    await expect(inbox.getByText(/Please check in if appropriate/)).toBeVisible(
      { timeout: 15000 },
    );
    await expect
      .poll(async () => {
        await wallet.clock.runFor(7100);
        return wallet.getByText(/Displayed in caregiver inbox/).isVisible();
      })
      .toBeTruthy();
    await wallet.getByRole("button", { name: "Acknowledge reminder" }).click();
    await expect(wallet.getByLabel("I took this dose")).not.toBeChecked();
    await wallet.reload();
    await expect(wallet.getByText(/Reminder acknowledged/)).toBeVisible();
    await wallet.getByText("Caregiver alerts", { exact: true }).click();
    await wallet.getByRole("button", { name: "Disconnect caregiver" }).click();
    await expect(
      inbox.getByText("Caregiver connection unavailable. Try again."),
    ).toBeVisible({ timeout: 15000 });
  } finally {
    await patient.close();
    await caregiver.close();
  }
});
