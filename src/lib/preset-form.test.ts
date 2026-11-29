import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_ZIP_BYTES,
  buildPresetPatch,
  filenameFromDisposition,
  parsePrice,
  validatePresetForm,
  validateSource,
  won,
} from "./preset-form.ts";

const ok = { title: "가게 홈페이지", description: "설명", price: "0", sourceType: "zip" as const, file: { name: "kit.zip", size: 10 } };

test("EC-05 a valid zip preset has no errors", () => {
  assert.deepEqual(validatePresetForm(ok), {});
});

test("EC-05 title 1~100 and description 1~5000 characters (trimmed)", () => {
  assert.ok(validatePresetForm({ ...ok, title: "   " }).title);
  assert.ok(validatePresetForm({ ...ok, title: "가".repeat(101) }).title);
  assert.equal(validatePresetForm({ ...ok, title: "가".repeat(100) }).title, undefined);
  assert.ok(validatePresetForm({ ...ok, description: "" }).description);
  assert.ok(validatePresetForm({ ...ok, description: "a".repeat(5001) }).description);
});

test("EC-05 price is 0 or a whole number in 980..100,000,000", () => {
  assert.equal(parsePrice("0"), 0);
  assert.equal(parsePrice("980"), 980);
  assert.equal(parsePrice("12,000"), 12000);
  assert.equal(parsePrice("100000000"), 100_000_000);
  for (const bad of ["", "-1", "1.5", "1", "979", "100000001", "abc"]) assert.equal(parsePrice(bad), null, bad);
  assert.ok(validatePresetForm({ ...ok, price: "1.5" }).price);
  assert.ok(validatePresetForm({ ...ok, price: "500" }).price);
  assert.equal(validatePresetForm({ ...ok, price: "980" }).price, undefined);
});

test("EC-05 a price saved below 980 stays editable while the price field is untouched", () => {
  const before = { title: "A", description: "B", priceKrw: 500, listed: true };
  const same = { title: "A", description: "B", price: "500", listed: true };
  assert.deepEqual(buildPresetPatch(before, { ...same, title: "A2" }), { errors: {}, patch: { title: "A2" } });
  assert.ok(buildPresetPatch(before, { ...same, price: "600" }).errors.price);
  assert.deepEqual(buildPresetPatch(before, { ...same, price: "980" }).patch, { priceKrw: 980 });
});

test("EC-05 zip source: file required, .zip only, 50MB max", () => {
  assert.ok(validateSource({ sourceType: "zip", file: null }).file);
  assert.ok(validateSource({ sourceType: "zip", file: { name: "kit.tar", size: 1 } }).file);
  assert.ok(validateSource({ sourceType: "zip", file: { name: "kit.zip", size: MAX_ZIP_BYTES + 1 } }).file);
  assert.deepEqual(validateSource({ sourceType: "zip", file: { name: "KIT.ZIP", size: MAX_ZIP_BYTES } }), {});
});

test("EC-05 git source needs a public GitHub repository URL", () => {
  assert.deepEqual(validateSource({ sourceType: "git", repoUrl: "https://github.com/owner/repo" }), {});
  assert.deepEqual(validateSource({ sourceType: "git", repoUrl: "https://github.com/owner/repo.git" }), {});
  for (const bad of ["", "http://github.com/o/r", "https://gitlab.com/o/r", "https://github.com/o", "https://github.com/o/r/tree/main"])
    assert.ok(validateSource({ sourceType: "git", repoUrl: bad }).repoUrl, bad);
});

test("EC-05 PATCH sends only changed fields, and nothing when nothing changed", () => {
  const before = { title: "A", description: "B", priceKrw: 1000, listed: true };
  const same = { title: "A", description: "B", price: "1000", listed: true };
  assert.deepEqual(buildPresetPatch(before, same), { errors: {}, patch: null });
  assert.deepEqual(buildPresetPatch(before, { ...same, title: " A2 ", listed: false }).patch, { title: "A2", listed: false });
  assert.deepEqual(buildPresetPatch(before, { ...same, price: "0" }).patch, { priceKrw: 0 });
  const bad = buildPresetPatch(before, { ...same, title: "" });
  assert.equal(bad.patch, null);
  assert.ok(bad.errors.title);
});

test("AC-05 download file name comes from Content-Disposition without paths", () => {
  assert.equal(filenameFromDisposition(null, "preset.zip"), "preset.zip");
  assert.equal(filenameFromDisposition('attachment; filename="kit.zip"', "x.zip"), "kit.zip");
  assert.equal(filenameFromDisposition("attachment; filename=kit.zip", "x.zip"), "kit.zip");
  assert.equal(filenameFromDisposition("attachment; filename=\"a.zip\"; filename*=UTF-8''%EA%B0%80.zip", "x.zip"), "가.zip");
  assert.equal(filenameFromDisposition('attachment; filename="../../etc/kit.zip"', "x.zip"), ".._.._etc_kit.zip");
  assert.equal(filenameFromDisposition("attachment; filename*=UTF-8''..%2Fkit.zip", "x.zip"), ".._kit.zip");
});

test("prices show 무료 for 0 and won otherwise", () => {
  assert.equal(won(0), "무료");
  assert.equal(won(12000), "₩12,000");
});
