import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formatCompactCurrency,
  formatCurrency,
  formatDateTime,
  formatIsoDay,
  formatPercent,
  formatRelativeTime,
  formatSignedCurrency,
  parseDecimal,
  todayIso,
} from "./format.ts";

const nbsp = (s: string) => s.replace(/ /g, " ");

test("moeda no padrão brasileiro", () => {
  assert.equal(nbsp(formatCurrency(1234.5)), "R$ 1.234,50");
  assert.equal(nbsp(formatCurrency(-0)), "R$ 0,00");
  assert.equal(nbsp(formatCurrency(Number.NaN)), "R$ 0,00");
  assert.equal(nbsp(formatSignedCurrency(10)), "+R$ 10,00");
  assert.equal(nbsp(formatSignedCurrency(-10)), "-R$ 10,00");
});

test("moeda compacta para eixos", () => {
  assert.equal(nbsp(formatCompactCurrency(950)), "R$ 950");
  assert.match(nbsp(formatCompactCurrency(1_250_000)), /^R\$ 1,3 mi/);
});

test("percentual com sinal", () => {
  assert.equal(formatPercent(12.345), "+12,35%");
  assert.equal(formatPercent(-3), "-3,00%");
  assert.equal(formatPercent(0), "0,00%");
  assert.equal(formatPercent(5, { signed: false }), "5,00%");
});

test("datas sem deslocamento de fuso", () => {
  assert.equal(formatIsoDay("2024-03-01"), "01/03/2024");
  assert.equal(formatIsoDay(""), "—");
  // 03:00 UTC = 00:00 em Brasília
  assert.equal(formatDateTime("2026-12-03T03:00:00+00:00"), "03/12/2026 às 00:00");
  // Datas antigas sem fuso (API anterior) são tratadas como UTC
  assert.equal(formatDateTime("2026-12-03T03:00:00"), "03/12/2026 às 00:00");
  assert.equal(todayIso(new Date("2026-06-16T02:00:00Z")), "2026-06-15");
});

test("tempo relativo", () => {
  const now = new Date("2026-01-01T12:00:00Z");
  assert.equal(formatRelativeTime("2026-01-01T11:55:00Z", now), "há 5 min");
  assert.equal(formatRelativeTime("2026-01-01T09:00:00Z", now), "há 3 h");
  assert.equal(formatRelativeTime("2025-12-30T12:00:00Z", now), "há 2 dias");
});

test("parseDecimal aceita vírgula e milhar brasileiros", () => {
  assert.equal(parseDecimal("35,50"), 35.5);
  assert.equal(parseDecimal("1.234,56"), 1234.56);
  assert.equal(parseDecimal("1234.56"), 1234.56);
  assert.equal(parseDecimal("R$ 10"), 10);
  assert.ok(Number.isNaN(parseDecimal("abc")));
  assert.ok(Number.isNaN(parseDecimal("")));
});
