import { test } from "node:test";
import assert from "node:assert/strict";
import { themeFrom } from "./theme";

test("only an explicit light cookie picks the light theme", () => {
  assert.equal(themeFrom("light"), "light");
  assert.equal(themeFrom("dark"), "dark");
  assert.equal(themeFrom(undefined), "dark");
  assert.equal(themeFrom("LIGHT; x"), "dark");
});
