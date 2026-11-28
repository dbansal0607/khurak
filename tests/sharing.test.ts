import test from "node:test";
import assert from "node:assert/strict";
import { issuesFor, makeCard } from "../lib/domain";
import { extractDemo } from "../lib/extraction";
import { samples } from "../lib/samples";
import { normalizePhone, publicCardUrl, whatsappUrl } from "../lib/sharing";

test("callback uses the reviewed valid number only with consent", () => {
  const e = extractDemo(samples[4].text);
  const review = {rows:e.rows, pharmacistPhone:"98765 43210", sharePhone:false};
  assert.equal(makeCard(review,"demo",0).pharmacistPhone,"");
  review.sharePhone = true;
  assert.equal(makeCard(review,"demo",0).pharmacistPhone,"+919876543210");
  review.pharmacistPhone = "+91 0123456789";
  assert.ok(issuesFor(e,review).some(issue => issue.id === "phone"));
});
test("Indian national, country-code and explicit international phone formats", () => {
  for (const number of [
    "98765 43210",
    "919876543210",
    "+91 (98765) 43210",
    "00919876543210",
  ])
    assert.equal(normalizePhone(number), "+919876543210");
  assert.equal(normalizePhone("+44 7700 900123"), "+447700900123");
  for (const invalid of [
    "1234567890",
    "+911234567890",
    "+91 98765",
    "abc",
    "++919876543210",
    "1-800-CALL",
  ])
    assert.equal(normalizePhone(invalid), null);
});
test("share only an HTTPS card route and encode the localized message and URL once", () => {
  const route = "/c/" + "A".repeat(43);
  const link = "https://demo.khurak.org" + route;
  for (const host of [
    "http://demo.khurak.org",
    "https://localhost",
    "https://127.0.0.1",
    "https://10.0.0.1",
    "https://[::1]",
    "https://workstation",
    "https://machine.lan",
    "https://pc.local.",
    "https://user:pass@demo.khurak.org",
  ]) {
    assert.equal(publicCardUrl(host + route), false, host);
    assert.equal(whatsappUrl("", host + route, "Card"), null);
  }
  assert.equal(publicCardUrl(link + "?patient=private"), false);
  assert.equal(publicCardUrl(link.replace("/c/", "/check/")), false);
  const message = "आपका कार्ड & निर्देश";
  const wa = new URL(whatsappUrl("9876543210", link, message)!);
  assert.equal(wa.origin, "https://wa.me");
  assert.equal(wa.pathname, "/919876543210");
  assert.equal(wa.searchParams.get("text"), message + "\n" + link);
  assert.equal(new URL(whatsappUrl("", link, message)!).pathname, "/");
  assert.equal(whatsappUrl("invalid", link, message), null);
});
