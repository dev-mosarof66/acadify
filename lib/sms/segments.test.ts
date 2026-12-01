import assert from "node:assert/strict";
import test from "node:test";

import { formatPoisha, smsSegments } from "./segments";

test("empty text costs nothing", () => {
  assert.deepEqual(smsSegments(""), { segments: 0, unicode: false, length: 0 });
});

test("plain English fits 160 characters in one part, then 153 per part", () => {
  assert.equal(smsSegments("a".repeat(160)).segments, 1);
  assert.equal(smsSegments("a".repeat(161)).segments, 2);
  assert.equal(smsSegments("a".repeat(306)).segments, 2);
  assert.equal(smsSegments("a".repeat(307)).segments, 3);
});

test("Bangla is Unicode: 70 characters in one part, then 67 per part", () => {
  assert.equal(smsSegments("আ".repeat(70)).unicode, true);
  assert.equal(smsSegments("আ".repeat(70)).segments, 1);
  assert.equal(smsSegments("আ".repeat(71)).segments, 2);
  assert.equal(smsSegments("আ".repeat(135)).segments, 3);
});

test("GSM-7 extended characters count as two", () => {
  assert.equal(smsSegments("€").length, 2);
  assert.equal(smsSegments("a".repeat(159) + "€").segments, 2);
});

test("one non-GSM character turns the whole message into Unicode", () => {
  assert.equal(smsSegments("Hello আ").unicode, true);
});

test("poisha are shown as taka with two decimals", () => {
  assert.equal(formatPoisha(35), "৳0.35");
  assert.equal(formatPoisha(150000), "৳1,500.00");
});
