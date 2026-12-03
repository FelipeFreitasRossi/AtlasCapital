import { test } from "node:test";
import assert from "node:assert/strict";
import { isTokenExpired, msUntilExpiry, readTokenClaims } from "./jwt.ts";

function token(payload: object) {
  const encode = (obj: object) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  return `${encode({ alg: "HS256" })}.${encode(payload)}.assinatura`;
}

test("lê a expiração do token", () => {
  const t = token({ userId: "abc", exp: 2_000 });
  assert.equal(readTokenClaims(t)?.userId, "abc");
  assert.equal(msUntilExpiry(t, 1_000_000), 1_000_000);
  assert.equal(isTokenExpired(t, 2_000_001), true);
  assert.equal(isTokenExpired(t, 1_999_000), false);
});

test("tokens malformados não quebram", () => {
  assert.equal(readTokenClaims("lixo"), null);
  assert.equal(readTokenClaims(null), null);
  assert.equal(msUntilExpiry(token({ userId: "x" })), null);
  assert.equal(isTokenExpired("a.b.c"), false);
});
