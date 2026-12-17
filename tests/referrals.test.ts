import { test } from "node:test";
import assert from "node:assert/strict";
import { CODE_LENGTH, friendLabel, generateReferralCode, normaliseReferralCode, referralLink, shareMessage } from "../lib/referrals";

test("referral codes: right length, unambiguous alphabet, accepted by the validator", () => {
  for (let i = 0; i < 500; i++) {
    const code = generateReferralCode();
    assert.equal(code.length, CODE_LENGTH);
    assert.match(code, /^[A-HJKMNP-Z2-9]+$/);
    assert.equal(normaliseReferralCode(code), code);
  }
});

test("referral codes: lower case is accepted; other shapes (ambassador codes, junk) are not", () => {
  assert.equal(normaliseReferralCode(" abcd2345 "), "ABCD2345");
  for (const bad of ["ABC", "ABCD234", "ABCD23456", "ABCDEFG0", "ABCDEFGI", "ABCD 234", "AMBASSADOR-1", "", 7, null, undefined]) {
    assert.equal(normaliseReferralCode(bad), null, String(bad));
  }
});

test("referral link and share message carry the code", () => {
  assert.equal(referralLink("ABCD2345", "https://geonaija.com"), "https://geonaija.com/?ref=ABCD2345");
  assert.match(shareMessage("https://geonaija.com/?ref=ABCD2345"), /https:\/\/geonaija\.com\/\?ref=ABCD2345$/);
});

test("friends are shown by first name only", () => {
  assert.equal(friendLabel("Amina Yusuf Bello"), "Amina");
  assert.equal(friendLabel("  "), "New member");
  assert.equal(friendLabel(null), "New member");
});
