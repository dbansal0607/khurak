import { test, expect } from "@playwright/test";

test("the microphone commits final segments once, respects its selected language and routes new speech through Local Rules", async ({
  page,
}) => {
  await page.addInitScript(() => {
    type Result = { isFinal: boolean; 0: { transcript: string } };
    class BrowserRecognition {
      lang = "";
      interimResults = false;
      onresult?: (e: { results: Result[] }) => void;
      onend?: () => void;
      deliver = (event: Event) =>
        this.onresult?.({ results: (event as CustomEvent<Result[]>).detail });
      start() {
        document.documentElement.dataset.recognitionLocale = this.lang;
        document.documentElement.dataset.wantsInterim = String(
          this.interimResults,
        );
        window.addEventListener("test-dictation", this.deliver);
      }
      stop() {
        window.setTimeout(() => {
          this.abort();
          this.onend?.();
        }, 30);
      }
      abort() {
        window.removeEventListener("test-dictation", this.deliver);
      }
    }
    Object.defineProperty(window, "SpeechRecognition", {
      value: BrowserRecognition,
    });
  });
  await page.goto("/");
  await page.locator("#locale").selectOption("en");
  await page
    .getByText("Patient and dictation languages", { exact: true })
    .click();
  await page
    .getByRole("combobox", { name: "Dictation language", exact: true })
    .selectOption("hi");
  await page.getByRole("button", { name: "Browser mic" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-recognition-locale",
    "hi-IN",
  );
  await expect(page.locator("html")).toHaveAttribute(
    "data-wants-interim",
    "true",
  );
  await page.evaluate(() =>
    window.dispatchEvent(
      new CustomEvent("test-dictation", {
        detail: [{ 0: { transcript: "Dolo something" }, isFinal: false }],
      }),
    ),
  );
  await expect(page.getByText(/Heard so far.*Dolo something/)).toBeVisible();
  await expect(page.getByLabel("Medicine instructions")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Build card" })).toBeDisabled();
  await page.evaluate(() => {
    const parts = [
      "Dolo 650 in the morning",
      "and Pentos X 45 in the evening.",
    ].map((transcript) => ({ isFinal: true, 0: { transcript } }));
    for (const detail of [[parts[0]], parts, parts])
      window.dispatchEvent(new CustomEvent("test-dictation", { detail }));
  });
  await page.getByRole("button", { name: "Stop listening" }).click();
  await expect(page.getByLabel("Medicine instructions")).toHaveValue(
    "Dolo 650 in the morning and Pentos X 45 in the evening.",
  );
  await page.getByLabel(/Patient phone number/).fill("+919876543210");
  await page.getByRole("button", { name: "Build card" }).click();
  await expect(page).toHaveURL(/\/check\//);
  await expect(page.getByRole("heading", { name: /Dolo 650/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: /Pentos X 45/ }),
  ).toBeVisible();
});
