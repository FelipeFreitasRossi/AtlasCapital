// frontend/src/services/reportService.ts
//
// Relatórios gerados no navegador a partir dos dados reais da carteira.
// As bibliotecas de PDF/Excel (~700 KB) só são baixadas quando o usuário
// clica em exportar (import dinâmico), em vez de no carregamento inicial.

import { buildCsv } from "../lib/csv";
import { computeTotals } from "../lib/portfolio";
import { formatCurrency, formatDateTime, formatIsoDay, formatNumber, formatPercent, todayIso } from "../lib/format";
import type { StockWithMetrics } from "../types/stock";

export type ReportFormat = "pdf" | "xlsx" | "csv";

const NAVY: [number, number, number] = [13, 24, 38];
const GOLD: [number, number, number] = [212, 175, 55];
const GREEN: [number, number, number] = [22, 132, 62];
const RED: [number, number, number] = [180, 35, 24];

function fileName(extension: string): string {
  return `atlascapital-carteira-${todayIso()}.${extension}`;
}

function sortedForReport(stocks: StockWithMetrics[]): StockWithMetrics[] {
  return [...stocks].sort((a, b) => a.ticker.localeCompare(b.ticker) || a.purchaseDate.localeCompare(b.purchaseDate));
}

function triggerDownload(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Revoga depois do clique ser processado (revogar imediatamente cancela o download em alguns navegadores).
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ------------------------------------------------------------------
// PDF
// ------------------------------------------------------------------
async function downloadPdf(stocks: StockWithMetrics[]): Promise<void> {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const rows = sortedForReport(stocks);
  const totals = computeTotals(rows);
  const doc = new jsPDF({ orientation: "landscape" });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(...NAVY);
  doc.rect(0, 0, pageWidth, 26, "F");
  doc.setTextColor(...GOLD);
  doc.setFontSize(17);
  doc.text("AtlasCapital", 14, 16);
  doc.setTextColor(238, 242, 247);
  doc.setFontSize(10);
  doc.text("Relatório da carteira", 52, 16);
  doc.text(`Gerado em ${formatDateTime(new Date().toISOString())}`, pageWidth - 14, 16, { align: "right" });

  // Resumo
  doc.setTextColor(40);
  doc.setFontSize(10);
  const summary: [string, string][] = [
    ["Valor investido", formatCurrency(totals.investedValue)],
    ["Patrimônio atual", formatCurrency(totals.currentValue)],
    ["Resultado", `${formatCurrency(totals.profitLoss)} (${formatPercent(totals.profitLossPercent)})`],
    ["Lançamentos", String(rows.length)],
  ];
  summary.forEach(([label, value], index) => {
    const x = 14 + index * ((pageWidth - 28) / 4);
    doc.setTextColor(110);
    doc.text(label, x, 36);
    doc.setTextColor(20);
    doc.setFontSize(12);
    doc.text(value, x, 43);
    doc.setFontSize(10);
  });

  autoTable(doc, {
    startY: 50,
    head: [["Ticker", "Empresa", "Data da compra", "Qtd.", "Preço médio", "Preço atual", "Investido", "Valor atual", "Resultado", "%"]],
    body: rows.map((s) => [
      s.ticker,
      s.name,
      formatIsoDay(s.purchaseDate),
      formatNumber(s.quantity),
      formatCurrency(s.buyPrice),
      formatCurrency(s.currentPrice),
      formatCurrency(s.investedValue),
      formatCurrency(s.currentValue),
      formatCurrency(s.profitLoss),
      formatPercent(s.profitLossPercent),
    ]),
    foot: [["Total", "", "", "", "", "", formatCurrency(totals.investedValue), formatCurrency(totals.currentValue), formatCurrency(totals.profitLoss), formatPercent(totals.profitLossPercent)]],
    styles: { fontSize: 8.5, cellPadding: 2.2 },
    headStyles: { fillColor: NAVY, textColor: [232, 200, 116] },
    footStyles: { fillColor: [240, 242, 246], textColor: 20, fontStyle: "bold" },
    columnStyles: { 3: { halign: "right" }, 4: { halign: "right" }, 5: { halign: "right" }, 6: { halign: "right" }, 7: { halign: "right" }, 8: { halign: "right" }, 9: { halign: "right" } },
    didParseCell: (data: { section: string; column: { index: number }; row: { index: number }; cell: { styles: { textColor: unknown } } }) => {
      if (data.section === "body" && (data.column.index === 8 || data.column.index === 9)) {
        data.cell.styles.textColor = rows[data.row.index].profitLoss >= 0 ? GREEN : RED;
      }
    },
  });

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(130);
    doc.text(
      "Valores baseados nas últimas cotações disponíveis. Este relatório não constitui recomendação de investimento.",
      14,
      doc.internal.pageSize.getHeight() - 8,
    );
    doc.text(`Página ${page} de ${pageCount}`, pageWidth - 14, doc.internal.pageSize.getHeight() - 8, { align: "right" });
  }

  doc.save(fileName("pdf"));
}

// ------------------------------------------------------------------
// Excel (.xlsx) — números como números (somáveis no Excel), com formato
// ------------------------------------------------------------------
async function downloadExcel(stocks: StockWithMetrics[]): Promise<void> {
  const XLSX = await import("xlsx");
  const rows = sortedForReport(stocks);
  const totals = computeTotals(rows);

  const header = ["Ticker", "Empresa", "Data da compra", "Quantidade", "Preço de compra", "Preço atual", "Valor investido", "Valor atual", "Resultado (R$)", "Resultado (%)"];
  const data = rows.map((s) => [
    s.ticker,
    s.name,
    formatIsoDay(s.purchaseDate),
    s.quantity,
    s.buyPrice,
    s.currentPrice,
    s.investedValue,
    s.currentValue,
    s.profitLoss,
    s.profitLossPercent / 100,
  ]);
  const totalRow = ["Total", "", "", "", "", "", totals.investedValue, totals.currentValue, totals.profitLoss, totals.profitLossPercent / 100];

  const sheet = XLSX.utils.aoa_to_sheet([header, ...data, [], totalRow]);
  const money = '"R$" #,##0.00;[Red]-"R$" #,##0.00';
  const lastRow = data.length + 2; // inclui linha em branco + total
  for (let r = 1; r <= lastRow; r += 1) {
    for (const c of [4, 5, 6, 7, 8]) {
      const cell = sheet[XLSX.utils.encode_cell({ r, c })];
      if (cell && typeof cell.v === "number") cell.z = money;
    }
    const pct = sheet[XLSX.utils.encode_cell({ r, c: 9 })];
    if (pct && typeof pct.v === "number") pct.z = "0.00%";
  }
  sheet["!cols"] = [10, 28, 14, 12, 16, 14, 16, 16, 16, 14].map((wch) => ({ wch }));

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, sheet, "Carteira");
  XLSX.writeFile(workbook, fileName("xlsx"));
}

// ------------------------------------------------------------------
// CSV (";" como separador e vírgula decimal — padrão do Excel pt-BR)
// ------------------------------------------------------------------
function downloadCsv(stocks: StockWithMetrics[]): void {
  const rows = sortedForReport(stocks);
  const round = (value: number) => Math.round(value * 100) / 100;
  const csv = buildCsv(
    ["Ticker", "Empresa", "Data da compra", "Quantidade", "Preço de compra", "Preço atual", "Valor investido", "Valor atual", "Resultado (R$)", "Resultado (%)"],
    rows.map((s) => [
      s.ticker,
      s.name,
      formatIsoDay(s.purchaseDate),
      s.quantity,
      round(s.buyPrice),
      round(s.currentPrice),
      round(s.investedValue),
      round(s.currentValue),
      round(s.profitLoss),
      round(s.profitLossPercent),
    ]),
  );
  // BOM para o Excel reconhecer UTF-8 (acentos)
  triggerDownload(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }), fileName("csv"));
}

export async function downloadReport(format: ReportFormat, stocks: StockWithMetrics[]): Promise<void> {
  if (stocks.length === 0) throw new Error("Cadastre ao menos uma ação para exportar.");
  if (format === "pdf") return downloadPdf(stocks);
  if (format === "xlsx") return downloadExcel(stocks);
  return downloadCsv(stocks);
}
