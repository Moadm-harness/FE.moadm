import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_ZIP, krw, validatePreset, validateSource } from "./market-rules.ts";

const zip = (name: string, size: number) => ({ name, size }) as File;

test("validateSource checks zip name/size and GitHub URL", () => {
  assert.equal(validateSource({ sourceType: "zip", file: zip("a.zip", 10) }), undefined);
  assert.ok(validateSource({ sourceType: "zip", file: zip("a.tar", 10) }));
  assert.ok(validateSource({ sourceType: "zip", file: zip("a.zip", MAX_ZIP + 1) }));
  assert.equal(validateSource({ sourceType: "git", repoUrl: "https://github.com/o/r" }), undefined);
  assert.ok(validateSource({ sourceType: "git", repoUrl: "http://example.com/o/r" }));
});

test("validatePreset enforces the API-03 limits", () => {
  const ok = { title: "t", description: "d", priceKrw: 0, source: { sourceType: "git" as const, repoUrl: "https://github.com/o/r" } };
  assert.deepEqual(validatePreset(ok), {});
  assert.deepEqual(Object.keys(validatePreset({ ...ok, title: " ", priceKrw: 1.5 })).sort(), ["priceKrw", "title"]);
  assert.ok(validatePreset({ ...ok, priceKrw: 100_000_001 }).priceKrw);
});

test("krw", () => {
  assert.equal(krw(0), "무료");
  assert.equal(krw(12000), "₩12,000");
});
