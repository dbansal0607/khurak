import { test, expect, type Page } from "@playwright/test";
import { samples } from "../lib/samples";

async function home(page: Page, language = "en") {
  await page.goto("/");
  await page.locator("#locale").selectOption(language);
}

test("three languages, optional provider and editable custom transcript with blockers", async ({
  page,
}, info) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.locator("a.skip")).toBeFocused();
  await expect(page.locator("#locale")).toHaveValue("hi");
  await expect(page.locator("#locale option")).toHaveCount(3);
  await page.locator("#locale").selectOption("en");
  await page.getByRole("button", { name: "Live Gemini" }).click();
  await expect(page.getByText("Key not configured.")).toBeVisible();
  await page.getByRole("button", { name: "Local rules" }).click();
  await page
    .getByLabel("Medicine instructions")
    .fill("Telma one tablet at night, skip every other day.");
  await page.getByRole("button", { name: "Build card" }).click();
  await expect(page.locator("main [role=alert]")).toContainText(/mobile number/i);
  await page.getByLabel(/Patient phone number/).fill("+919876543210");
  await page.getByRole("button", { name: "Build card" }).click();
  await expect(page.locator("main [role=alert]")).toBeVisible();
  await expect(page.getByLabel("Medicine instructions")).toHaveValue(
    /skip every other day/,
  );
  await page.getByLabel("Medicine instructions").fill(samples[0].text);
  await page.getByRole("button", { name: "Sample demo" }).click();
  await page.screenshot({ path: info.outputPath("desktop.png") });
  await page.getByRole("button", { name: "Build card" }).click();
  await expect(
    page.getByRole("heading", { name: "Check each medicine" }),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("review.png") });
  await page.getByRole("button", { name: /Edit medicine 3/ }).click();
  await expect(
    page.getByText("Duration corrected from 3 to 5 days."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirm reviewed" }),
  ).toBeDisabled();
  await page.getByRole("link", { name: "Edit transcript in BOLO" }).click();
  await expect(page.getByLabel("Medicine instructions")).toHaveValue(
    samples[0].text,
  );
});

test("published Hindi wallet matches its label, supports completion, opt-in reminders and no-script reading", async ({
  page,
  browser,
}, info) => {
  await home(page, "hi");
  await page.getByRole("button", { name: "उदाहरण चुनें" }).click();
  await page.getByRole("button", { name: /तय समय और अलग-अलग खुराकें/ }).click();
  await page.getByLabel(/मरीज़ का फ़ोन नंबर/).fill("+919876543210");
  await page.getByRole("button", { name: "कार्ड बनाएँ" }).click();
  await expect(page.getByLabel("स्थानीय समय")).toHaveCount(0);
  await page.getByRole("button", { name: /दवा बदलें 1/ }).click();
  await page.getByLabel("स्थानीय समय").last().fill("21:45");
  await page
    .getByLabel("पर्चे से क्या मिलाया या सुधारा?")
    .fill("Matched both times with the fictional package.");
  await page.getByRole("button", { name: "जाँच की पुष्टि" }).click();
  await expect(page.locator(".print-label")).toHaveCount(1);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".print-label")).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  await expect(
    page.getByRole("button", { name: "WhatsApp पर भेजें" }),
  ).toBeDisabled();
  await page.evaluate(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw new Error("Denied");
        },
      },
      configurable: true,
    }),
  );
  await page.getByRole("button", { name: "लिंक कॉपी करें" }).click();
  await expect(
    page.getByText("लिंक चुन लिया है। डिवाइस पर कॉपी करें।"),
  ).toBeVisible();
  const url = await page.locator("input[readonly]").inputValue();
  const printedIdentifier = await page
    .locator(".print-label .marker")
    .getAttribute("aria-label");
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
  const wallet = phone.getByRole("region", { name: "Demo A", exact: true });
  await expect(wallet).toHaveCount(1);
  await expect(wallet.locator("header .marker")).toHaveAttribute(
    "aria-label",
    printedIdentifier!,
  );
  expect(
    await wallet
      .locator(".dose-card p")
      .first()
      .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
  ).toBeGreaterThanOrEqual(28);
  expect(
    (await wallet.locator(".dose-card .listen").first().boundingBox())!.height,
  ).toBeGreaterThanOrEqual(48);
  await expect(wallet.locator(".dose-card")).toHaveCount(2);
  await expect(wallet.locator(".dose-card").last()).toContainText("21:45 बजे");
  await expect(wallet.locator(".dose-card").last()).toContainText("1/2 गोली");
  await phone.getByRole("button", { name: "सभी निर्देश सुनिए" }).click();
  await expect(phone.getByText(/हिंदी आवाज़ उपलब्ध नहीं है/)).toBeVisible();
  const checks = wallet.getByRole("checkbox");
  await checks.first().focus();
  await phone.keyboard.press("Space");
  await expect(checks.first()).toBeChecked();
  await expect(wallet.getByText(/शाबाश!/)).toBeVisible();
  await phone.reload();
  await expect(checks.first()).toBeChecked();
  await expect(checks.last()).not.toBeChecked();
  await checks.first().uncheck();
  await expect(wallet.getByText(/शाबाश!/)).toHaveCount(0);
  await phone.getByLabel("कार्ड पर अनुस्मारक चालू करें").check();
  await phone.getByLabel("कब याद दिलाएँ").selectOption("quarter");
  await expect(
    phone.getByRole("heading", { name: "आने वाले अनुस्मारक" }),
  ).toBeVisible();
  await phone.getByLabel("कार्ड पर अनुस्मारक चालू करें").uncheck();
  expect(
    await phone.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  // The accelerated timeline never changes the real patient journal.
  await phone.getByText("अनुस्मारक का डेमो देखें").click();
  await phone.getByRole("button", { name: "डेमो चलाएँ" }).click();
  await expect(
    phone.getByRole("status").filter({ hasText: "13:15" }),
  ).toBeVisible();
  await expect(checks.first()).not.toBeChecked();
  await phone.getByRole("button", { name: "डेमो रोकें" }).click();
  await phone.evaluate(() => scrollTo(0, 0));
  await phone.screenshot({ path: info.outputPath("patient-mobile.png") });
  const privateResponse = await phone.goto(page.url());
  expect(privateResponse?.status()).toBe(404);
  await anonymous.close();
  const plain = await browser.newContext({ javaScriptEnabled: false });
  const plainPage = await plain.newPage();
  await plainPage.goto(url);
  await expect(plainPage.getByText("21:45 बजे")).toBeVisible();
  await plain.close();
});

test("Hinglish free-form handoff and mobile microphone fallback", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addInitScript(() => {
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        constructor(public text: string) {}
      },
    });
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [{ lang: "hi-IN", localService: true }],
        cancel() {},
        speak(u: SpeechSynthesisUtterance) {
          document.body.dataset.spoken = u.text;
          u.onstart?.call(u, {} as SpeechSynthesisEvent);
          u.onend?.call(u, {} as SpeechSynthesisEvent);
        },
      },
    });
    Object.defineProperty(window, "SpeechRecognition", { value: undefined });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      value: undefined,
    });
  });
  await home(page, "hinglish");
  await page
    .getByLabel("Dawai ke nirdesh")
    .fill("Telma subah ek goli khaali pet");
  await page.getByRole("button", { name: "Browser mic" }).click();
  await expect(page.getByText(/Browser mic nahi mil raha/)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({
    path: info.outputPath("home-mobile.png"),
    fullPage: true,
  });
  await page.getByLabel(/Patient ka phone number/).fill("9876543210");
  await page.getByRole("button", { name: "Card banaayein" }).click();
  await expect(
    page.getByRole("button", { name: /Dawai badlein 1/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Jaanch ki pushti" }).click();
  const url = await page.locator("input[readonly]").inputValue();
  await page.goto(url);
  await page.getByRole("button", { name: "Saare nirdesh suniye" }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-spoken",
    /Gola.*Telma.*1 goli.*Khaali pet/,
  );
  await expect(
    page
      .getByRole("region", { name: "Telma", exact: true })
      .getByText("Khaali pet", { exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Maine dawai le li")).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Dose reminders" }),
  ).toHaveCount(0);
});

test("English reminder fires only with consent and stops for the reported occurrence", async ({
  page,
  request,
  baseURL,
}) => {
  const write = async (path: string, data: unknown, method = "POST") => {
    const response = await request.fetch("/api/drafts" + path, {
      method,
      data,
      headers: { origin: baseURL! },
    });
    expect(response.ok()).toBeTruthy();
    return response.json();
  };
  let draft = await write("", {
    language: "en",
    transcript: "Telma one tablet at 14:00",
  });
  const path = "/" + draft.id;
  draft = await write(path + "/extract", {
    mode: "local",
    revision: draft.revision,
  });
  draft.review.rows[0].matched = true;
  draft = await write(
    path,
    { review: draft.review, revision: draft.revision },
    "PATCH",
  );
  draft = await write(path + "/verify", {
    revision: draft.revision,
    assertedDemoReview: true,
  });
  draft = await write(path + "/publish", { revision: draft.revision });
  const noon = new Date();
  noon.setDate(noon.getDate() + 1);
  noon.setHours(13, 44, 55, 0);
  await page.clock.install({ time: noon });
  await page.clock.pauseAt(new Date(noon.getTime() + 100));
  await page.addInitScript(() =>
    Object.defineProperty(window, "Notification", {
      value: class {
        static permission = "default";
        static async requestPermission() {
          this.permission = "granted";
          return "granted";
        }
        constructor() {
          document.body.dataset.notified = "yes";
        }
      },
    }),
  );
  await page.goto("/c/" + draft.cardToken);
  await expect(page.getByLabel("Enable in-app reminders")).not.toBeChecked();
  await page.getByLabel("Enable in-app reminders").check();
  await page.getByLabel("When to remind me").selectOption("quarter");
  await page
    .getByRole("button", { name: "Enable device notifications" })
    .click();
  await page.clock.runFor(5200);
  await expect(page.getByText("Dose reminder", { exact: true })).toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-notified", "yes");
  await page.getByLabel("I took this dose").check();
  await expect(page.getByText("Dose reminder", { exact: true })).toHaveCount(0);
  await page.evaluate(() => delete document.body.dataset.notified);
  await page.clock.runFor(5 * 60 * 1000);
  await expect(page.locator("body")).not.toHaveAttribute(
    "data-notified",
    "yes",
  );
});
test("reported Local rules sentence reaches CHECK with the literal unknown package", async ({
  page,
}) => {
  await home(page, "en");
  await page.getByRole("button", { name: "Local rules" }).click();
  await page
    .getByLabel("Medicine instructions")
    .fill("Dolo 650 in the morning and Pentos X 45 in the evening");
  await page.getByLabel(/Patient phone number/).fill("+919876543210");
  const response = page.waitForResponse((r) => r.url().endsWith("/extract"));
  await page.getByRole("button", { name: "Build card" }).click();
  expect((await response).status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: "Pentos X 45" }),
  ).toBeVisible();
  await expect(page.getByText(/Evening ·/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Confirm reviewed" }),
  ).toBeDisabled();
});

test("three unflagged medicines need one CHECK action and retain independent languages", async ({
  page,
}) => {
  await home(page, "en");
  const source =
    "Dolo one tablet in the morning and Telma one tablet at night and Shelcal one capsule in the afternoon";
  await page.getByLabel("Medicine instructions").fill(source);
  await page.locator("#locale").selectOption("hi");
  await page.locator("#locale").selectOption("en");
  await expect(page.getByLabel("Medicine instructions")).toHaveValue(source);
  await page
    .getByText("Patient and dictation languages", { exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Patient card language", exact: true })
    .selectOption("hinglish");
  await page
    .getByRole("combobox", { name: "Dictation language", exact: true })
    .selectOption("hi");
  await page.reload();
  await page
    .getByText("Patient and dictation languages", { exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Patient card language", exact: true }),
  ).toHaveValue("hinglish");
  await expect(
    page.getByRole("combobox", { name: "Dictation language", exact: true }),
  ).toHaveValue("hi");
  await page.getByLabel("Medicine instructions").fill(source);
  await page.getByLabel(/Patient phone number/).fill("+919876543210");
  await page.getByRole("button", { name: "Build card" }).click();
  await expect(page.getByRole("button", { name: /Edit medicine/ })).toHaveCount(
    3,
  );
  await page.reload();
  const confirm = page.getByRole("button", { name: "Confirm reviewed" });
  await expect(confirm).toBeEnabled();
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/drafts/") && r.method() !== "GET")
      writes.push(new URL(r.url()).pathname.split("/").pop()!);
  });
  await page.evaluate(() => {
    sessionStorage.setItem("qa-review-clicks", "0");
    document.addEventListener(
      "click",
      () =>
        sessionStorage.setItem(
          "qa-review-clicks",
          String(Number(sessionStorage.getItem("qa-review-clicks")) + 1),
        ),
      true,
    );
  });
  const started = performance.now();
  await confirm.click();
  await expect(page).toHaveURL(/\/bhejo\//);
  expect(writes).toEqual(["confirm"]);
  const clicks = await page.evaluate(() =>
    Number(sessionStorage.getItem("qa-review-clicks")),
  );
  expect(clicks).toBe(1);
  console.log(
    "CHECK benchmark: " +
      clicks +
      " click, " +
      Math.round(performance.now() - started) +
      " ms from enabled approval to BHEJO (automated).",
  );
  const url = await page.locator("input[readonly]").inputValue();
  await page.goto(url);
  await expect(page.getByLabel("Maine dawai le li")).toHaveCount(3);
  await page.goBack();
  await expect(
    page.getByRole("button", { name: "Print medicine labels" }),
  ).toBeVisible();
});
test("denied notifications leave the live timeline usable through snooze, acknowledgement and the due reminder", async ({
  page,
  baseURL,
}) => {
  const origin = baseURL!;
  async function write(path: string, data: unknown) {
    const r = await page.request.post("/api/drafts" + path, {
      headers: { origin },
      data,
    });
    expect(r.ok(), await r.text()).toBeTruthy();
    return r.json();
  }
  let d = await write("", {
    transcript: "Telma one tablet at 14:00",
    language: "en",
  });
  const path = "/" + d.id;
  d = await write(path + "/extract", { revision: d.revision, mode: "local" });
  d.review.rows[0].matched = true;
  d = await write(path + "/confirm", {
    review: d.review,
    revision: d.revision,
    assertedDemoReview: true,
  });
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(13, 14, 55, 0);
  await page.clock.install({ time: tomorrow });
  await page.clock.pauseAt(tomorrow.getTime() + 100);
  await page.addInitScript(() =>
    Object.defineProperty(window, "Notification", {
      value: { permission: "denied" },
    }),
  );
  await page.goto("/c/" + d.cardToken);
  await page.getByLabel("Enable in-app reminders").check();
  await page.getByLabel("When to remind me").selectOption("advance45");
  await page
    .getByRole("button", { name: "Enable device notifications" })
    .click();
  await expect(
    page.getByText(/Device permission is unavailable/),
  ).toBeVisible();
  await page.clock.runFor(5000);
  await page.getByRole("button", { name: "Snooze 15 minutes" }).click();
  await expect(page.getByText("Dose reminder", { exact: true })).toHaveCount(0);
  // Jump to shortly before each wake, allowing the real browser event loop to settle.
  async function advanceQuarter() {
    await page.clock.fastForward(899000);
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));
    await page.clock.runFor(1500);
  }
  await advanceQuarter();
  await page.getByRole("button", { name: "Acknowledge reminder" }).click();
  await expect(page.getByLabel("I took this dose")).not.toBeChecked();
  await advanceQuarter();
  await expect(page.getByText("Dose reminder", { exact: true })).toHaveCount(0);
  await advanceQuarter();
  await expect(
    page.getByRole("link", { name: "Open dose on card" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mark dose taken" }).click();
  await expect(page.getByLabel("I took this dose")).toBeChecked();
});

test("optional named-period reminder time in CHECK enables patient card reminders", async ({
  page,
}) => {
  await home(page, "en");
  await page.getByLabel("Medicine instructions").fill("Dolo one tablet in the morning");
  await page.getByLabel(/Patient phone number/).fill("+919876543210");
  await page.getByRole("button", { name: "Build card" }).click();
  await expect(page).toHaveURL(/\/check\//);
  await page.getByRole("button", { name: /Edit medicine 1/ }).click();
  await page.getByLabel("Optional reminder time").fill("08:00");
  await page.getByRole("button", { name: "Confirm reviewed" }).click();
  await expect(page).toHaveURL(/\/bhejo\//);
  const url = await page.locator("input[readonly]").inputValue();
  await page.goto(url);
  await expect(page.getByText("Dose reminder · 08:00")).toBeVisible();
  await page.getByLabel("Enable in-app reminders").check();
  await expect(page.getByRole("heading", { name: "Upcoming reminders" })).toBeVisible();
});

test("natural bulleted local-rules prescription resolves via pre-options and renders strip visuals and multi-language card/tracker", async ({
  page,
}) => {
  await page.route("**/api/package-photos", async (route) => {
    const req = route.request();
    if (req.method() === "POST" && req.postData()?.includes('"lookup"')) {
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ candidates: [] }) });
      return;
    }
    await route.continue();
  });

  await home(page, "en");
  await page.getByRole("button", { name: "Local rules" }).click();
  await page
    .getByLabel("Medicine instructions")
    .fill(
      "First, Dolo 650: whenever there is fever, after food... Point 2) Pantoc 40 - 1 tablet before food in the morning; Point 3: Telma 40 — 1 tablet after food in the evening. (4) Syp. Relief: 5 ml at night",
    );
  await page.getByLabel(/Patient phone number/).fill("9876543210");
  await page.getByRole("button", { name: "Build card" }).click();
  await expect(page).toHaveURL(/\/check\//);
  await expect(page.getByText("Course start and tracking")).toHaveCount(0);
  await expect(page.getByText("Pharmacist contact")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Edit medicine/ })).toHaveCount(4);
  await expect(page.getByText(/✓ Shape verified/)).toHaveCount(4);
  await expect(page.getByRole("img", { name: "Tablet blister strip · Dolo 650" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Syrup bottle · Relief" })).toBeVisible();

  await page.getByRole("button", { name: "1 tablet", exact: true }).click();
  await page.getByRole("button", { name: "At most twice a day", exact: true }).click();
  await page.getByRole("button", { name: "Confirmed dose and timing", exact: true }).click();

  await page.getByRole("button", { name: /Edit medicine 2/ }).click();
  await page.getByText("Edit schedule and other fields").click();
  await page.getByRole("button", { name: "5 days", exact: true }).click();
  await page.getByRole("button", { name: "✓ Pantoc 40", exact: true }).click();
  await page.getByRole("button", { name: "Confirmed dose and timing", exact: true }).click();

  await page.getByRole("button", { name: /Edit medicine 4/ }).click();
  await page.getByRole("button", { name: "✓ Relief", exact: true }).click();
  await page.getByRole("button", { name: "Confirmed dose and timing", exact: true }).click();

  await page.getByRole("button", { name: "Confirm reviewed" }).click();
  await expect(page).toHaveURL(/\/bhejo\//);

  await expect(page.getByLabel(/Patient phone number/)).toHaveValue("+919876543210");
  await expect(page.getByText("(optional)")).toHaveCount(0);

  await page.getByRole("combobox", { name: "Card & tracker language" }).selectOption("hi");
  await expect(page.locator("[data-print-surface='labels']").getByText("गोला")).toBeVisible();
  await page.getByRole("button", { name: "Activity tracker preview" }).click();
  const tracker = page.locator("[data-print-surface='tracker']");
  await expect(tracker).toBeVisible();
  await expect(tracker.getByText("गोला")).toBeVisible();
  await expect(tracker.getByText(/टैबलेट की पट्टी/)).toBeVisible();
  await page.getByRole("button", { name: "Today", exact: true }).click();

  await expect(tracker.getByText(/चिह्नित खुराकें: 0 \/ 5/)).toBeVisible();
  await tracker.getByRole("checkbox").first().click();
  await expect(tracker.getByText(/चिह्नित खुराकें: 1 \/ 5/)).toBeVisible();

  await page.getByLabel("Callback number").fill("+919811122233");
  await page.getByLabel("Show this number on the patient card.").check();
  await page.getByRole("button", { name: "Save course & contact" }).click();
  await expect(page.getByText("Course date and pharmacist contact updated on the patient card.")).toBeVisible();

  const url = await page.locator("input[readonly]").inputValue();
  await page.goto(url);

  await expect(page.getByRole("link", { name: /Call the pharmacist/ })).toHaveAttribute("href", "tel:+919811122233");
  await expect(page.getByText("0 / 3 doses recorded")).toBeVisible();
  await page.getByRole("img", { name: "Tablet blister strip · Dolo 650" }).waitFor();
  await page.getByRole("img", { name: "Syrup bottle · Relief" }).waitFor();

  await page.locator('input[type="checkbox"]').first().check();
  await expect(page.getByText("1 / 3 doses recorded")).toBeVisible();

  const langGroup = page.getByRole("group", {
    name: /Card & tracker language|कार्ड और रिकॉर्ड की भाषा|Card aur record ki bhasha/,
  });
  await langGroup.getByRole("button", { name: "हिन्दी" }).click();
  await expect(page.getByText("1 / 3 खुराक दर्ज")).toBeVisible();
  await expect(page.getByRole("img", { name: "टैबलेट की पट्टी · Dolo 650" })).toBeVisible();
  await expect(page.getByRole("img", { name: "सिरप की बोतल · Relief" })).toBeVisible();

  await langGroup.getByRole("button", { name: "Hinglish" }).click();
  await expect(page.getByText("1 / 3 khurak darj")).toBeVisible();
  await expect(page.getByRole("img", { name: "Tablet ki patti · Dolo 650" })).toBeVisible();
});
