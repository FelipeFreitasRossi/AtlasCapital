import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCsv, escapeCsvCell } from "./csv.ts";

test("protege contra injeção de fórmula no Excel", () => {
  assert.equal(escapeCsvCell("=HYPERLINK(\"x\")"), "\"'=HYPERLINK(\"\"x\"\")\"");
  assert.equal(escapeCsvCell("+55"), "'+55");
  assert.equal(escapeCsvCell("@SUM(A1)"), "'@SUM(A1)");
});

test("escapa separador, aspas e quebra de linha", () => {
  assert.equal(escapeCsvCell("Empresa; S.A."), "\"Empresa; S.A.\"");
  assert.equal(escapeCsvCell("Linha\nnova"), "\"Linha\nnova\"");
  assert.equal(escapeCsvCell("Normal"), "Normal");
});

test("números com vírgula decimal (Excel pt-BR)", () => {
  assert.equal(escapeCsvCell(1234.5), "1234,5");
  assert.equal(escapeCsvCell(-2.25), "-2,25");
  assert.equal(buildCsv(["A", "B"], [["x", 1.5]]), "A;B\r\nx;1,5");
});
