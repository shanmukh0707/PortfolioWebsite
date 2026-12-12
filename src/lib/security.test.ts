import { test } from "node:test";
import assert from "node:assert/strict";
import { authCookieOptions } from "./env";
import { ipFromHeaders } from "./client-ip";
import { cleanText } from "./clean-text";
import { RETENTION_SECONDS } from "./retention";

test("auth cookies never outlive the 24-hour retention window", () => {
  assert.equal(RETENTION_SECONDS, 86_400);
  assert.equal(authCookieOptions({ maxAge: 400 * 24 * 60 * 60 }).maxAge, RETENTION_SECONDS);
  assert.equal(authCookieOptions({}).maxAge, RETENTION_SECONDS);
  assert.equal(authCookieOptions({ maxAge: 60 }).maxAge, 60);
});

test("a sign-out (maxAge 0) still deletes the cookie", () => {
  assert.equal(authCookieOptions({ maxAge: 0 }).maxAge, 0);
});

test("our cookie attributes win over Supabase's", () => {
  const o = authCookieOptions({ httpOnly: false, sameSite: "none", path: "/somewhere" });
  assert.equal(o.httpOnly, true);
  assert.equal(o.sameSite, "lax");
  assert.equal(o.path, "/");
});

test("the rate-limit IP comes from Cloudflare and never from a forgeable header in production", () => {
  const both = new Headers({ "cf-connecting-ip": "203.0.113.7", "x-forwarded-for": "198.51.100.1" });
  assert.equal(ipFromHeaders(both, false), "203.0.113.7");
  const spoofed = new Headers({ "x-forwarded-for": "198.51.100.1, 192.0.2.9", "x-real-ip": "198.51.100.2" });
  assert.equal(ipFromHeaders(spoofed, false), "unknown");
  assert.equal(ipFromHeaders(spoofed, true), "198.51.100.1");
  assert.equal(ipFromHeaders(new Headers(), true), "unknown");
});

test("contact text loses markup and control characters, keeps line breaks, and is capped", () => {
  assert.equal(cleanText("  <script>alert(1)</script> hi\u0007 ", 100), "scriptalert(1)/script hi");
  assert.equal(cleanText("<img src=x onerror=alert(1)>", 100), "img src=x onerror=alert(1)");
  assert.equal(cleanText("line 1\nline 2\ttabbed", 100), "line 1\nline 2\ttabbed");
  assert.equal(cleanText("a".repeat(50), 10), "a".repeat(10));
});
