import assert from "node:assert/strict";
import test from "node:test";

import { BD_MOBILE, localMobile, toAsciiDigits } from "./rules";

test("Bangla digits are converted to ASCII", () => {
  assert.equal(toAsciiDigits("০১৭১২৩৪৫৬৭৮"), "01712345678");
});

test("international and formatted numbers are reduced to the local 11 digits", () => {
  assert.equal(localMobile("+880 1712-345678"), "01712345678");
  assert.equal(localMobile("8801712345678"), "01712345678");
  assert.equal(localMobile("০১৭১২-৩৪৫৬৭৮"), "01712345678");
});

test("the Bangladesh mobile pattern accepts valid operators and rejects the rest", () => {
  assert.equal(BD_MOBILE.test("01712345678"), true);
  assert.equal(BD_MOBILE.test("01312345678"), true);
  assert.equal(BD_MOBILE.test("01212345678"), false, "012 is not an operator prefix");
  assert.equal(BD_MOBILE.test("0171234567"), false, "too short");
});
