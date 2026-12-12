import { test } from "node:test";
import assert from "node:assert/strict";
import { vcardFile, vcardFor } from "./vcard";

const card = vcardFor({
  name: "Shanmukh Chavvakula",
  email: "shajith.shanmukh@gmail.com",
  location: "Marietta, Georgia",
  links: [
    { label: "Portfolio", href: "https://example.com/" },
    { label: "Resume", href: "https://example.com/resume.pdf" },
  ],
});

test("the card names, addresses and links, in vCard 3.0 with CRLF lines", () => {
  const lines = card.split("\r\n");
  assert.equal(lines[0], "BEGIN:VCARD");
  assert.equal(lines[1], "VERSION:3.0");
  assert.ok(lines.includes("N:Chavvakula;Shanmukh;;;"));
  assert.ok(lines.includes("FN:Shanmukh Chavvakula"));
  assert.ok(lines.includes("EMAIL;TYPE=INTERNET,PREF:shajith.shanmukh@gmail.com"));
  assert.ok(lines.includes("ADR;TYPE=HOME:;;;Marietta;Georgia;;"));
  assert.ok(lines.includes("item2.URL:https://example.com/resume.pdf") && lines.includes("item2.X-ABLabel:Resume"));
  assert.equal(lines.at(-2), "END:VCARD");
  assert.ok(card.endsWith("\r\n"));
});

test("never a phone number, and text is escaped", () => {
  assert.ok(!/^TEL/m.test(card));
  const odd = vcardFor({ name: "A; B, C", email: "a@b.co", links: [] });
  assert.ok(odd.includes(String.raw`FN:A\; B\, C`));
  assert.equal(vcardFile("Shanmukh Chavvakula"), "Shanmukh-Chavvakula.vcf");
  assert.equal(vcardFile("  "), "contact.vcf");
});
