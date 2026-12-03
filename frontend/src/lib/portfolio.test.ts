import { test } from "node:test";
import assert from "node:assert/strict";
import { aggregatePositions, buildAllocation, computeTotals, enrichStock, latestPriceUpdate } from "./portfolio.ts";

const base = { name: "X", purchaseDate: "2026-01-02" };
const stocks = [
  enrichStock({ id: "1", ticker: "PETR4", quantity: 10, buyPrice: 20, currentPrice: 30, previousClose: 29, priceSource: "market", ...base }),
  enrichStock({ id: "2", ticker: "PETR4", quantity: 30, buyPrice: 40, currentPrice: 30, previousClose: 29, priceSource: "market", ...base }),
  enrichStock({ id: "3", ticker: "VALE3", quantity: 5, buyPrice: 60, currentPrice: 54, ...base }),
];

test("enrichStock calcula valores e percentuais", () => {
  assert.equal(stocks[0].investedValue, 200);
  assert.equal(stocks[0].currentValue, 300);
  assert.equal(stocks[0].profitLoss, 100);
  assert.equal(stocks[0].profitLossPercent, 50);
});

test("totais da carteira e variação do dia só com fechamento anterior", () => {
  const totals = computeTotals(stocks);
  assert.equal(totals.investedValue, 200 + 1200 + 300);
  assert.equal(totals.currentValue, 300 + 900 + 270);
  assert.equal(totals.profitLoss, 1470 - 1700);
  assert.equal(totals.dayChange, 40); // (30-29) x 40 ações de PETR4; VALE3 sem fechamento
  assert.equal(computeTotals([]).dayChange, null);
  assert.equal(computeTotals([]).profitLossPercent, 0);
});

test("lançamentos do mesmo ticker viram uma posição com preço médio", () => {
  const positions = aggregatePositions(stocks);
  assert.equal(positions.length, 2);
  const petr = positions.find((p) => p.ticker === "PETR4")!;
  assert.equal(petr.quantity, 40);
  assert.equal(petr.averagePrice, 35);
  assert.equal(petr.lots, 2);
  assert.equal(petr.profitLoss, -200);
  const weights = positions.reduce((sum, p) => sum + p.weightPercent, 0);
  assert.ok(Math.abs(weights - 100) < 1e-9);
});

test("alocação agrupa o excedente em 'Outros' e soma 100%", () => {
  const many = Array.from({ length: 10 }, (_, i) =>
    enrichStock({ id: String(i), ticker: `T${i}`, quantity: 1, buyPrice: 1, currentPrice: 10 - i, ...base }),
  );
  const slices = buildAllocation(aggregatePositions(many), 5);
  assert.equal(slices.length, 5);
  assert.equal(slices[4].label, "Outros (6)");
  assert.ok(Math.abs(slices.reduce((s, x) => s + x.percent, 0) - 100) < 1e-9);
  assert.deepEqual(buildAllocation([]), []);
});

test("data mais recente de cotação", () => {
  const latest = latestPriceUpdate([
    { ...stocks[0], lastUpdated: "2026-01-01T10:00:00Z" },
    { ...stocks[1], lastUpdated: "2026-01-02T10:00:00Z" },
    { ...stocks[2] },
  ]);
  assert.equal(latest, "2026-01-02T10:00:00.000Z");
});
