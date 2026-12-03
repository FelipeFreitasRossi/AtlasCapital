// frontend/src/lib/portfolio.ts
// Cálculos da carteira (puros, sem React) — usados por cards, gráficos e
// relatórios para que todos mostrem exatamente os mesmos números.

import type { Stock, StockWithMetrics } from "../types/stock";

export interface PortfolioTotals {
  investedValue: number;
  currentValue: number;
  profitLoss: number;
  profitLossPercent: number;
  /** Variação do dia em R$ (só ativos com fechamento anterior conhecido). */
  dayChange: number | null;
}

export interface Position {
  ticker: string;
  name: string;
  quantity: number;
  averagePrice: number;
  currentPrice: number;
  investedValue: number;
  currentValue: number;
  profitLoss: number;
  profitLossPercent: number;
  weightPercent: number;
  lots: number;
}

export function enrichStock(stock: Stock): StockWithMetrics {
  const investedValue = stock.quantity * stock.buyPrice;
  const currentValue = stock.quantity * stock.currentPrice;
  const profitLoss = currentValue - investedValue;
  return {
    ...stock,
    investedValue,
    currentValue,
    profitLoss,
    profitLossPercent: investedValue > 0 ? (profitLoss / investedValue) * 100 : 0,
  };
}

export function computeTotals(stocks: StockWithMetrics[]): PortfolioTotals {
  let investedValue = 0;
  let currentValue = 0;
  let dayChange = 0;
  let hasDayChange = false;

  for (const stock of stocks) {
    investedValue += stock.investedValue;
    currentValue += stock.currentValue;
    if (typeof stock.previousClose === "number" && stock.previousClose > 0 && stock.priceSource !== "manual") {
      dayChange += (stock.currentPrice - stock.previousClose) * stock.quantity;
      hasDayChange = true;
    }
  }

  const profitLoss = currentValue - investedValue;
  return {
    investedValue,
    currentValue,
    profitLoss,
    profitLossPercent: investedValue > 0 ? (profitLoss / investedValue) * 100 : 0,
    dayChange: hasDayChange ? dayChange : null,
  };
}

/**
 * Agrupa lançamentos do mesmo ticker em uma posição (preço médio ponderado).
 * Sem isso, duas compras de PETR4 viravam duas barras "PETR4" no gráfico.
 */
export function aggregatePositions(stocks: StockWithMetrics[]): Position[] {
  const map = new Map<string, Omit<Position, "averagePrice" | "profitLoss" | "profitLossPercent" | "weightPercent">>();

  for (const stock of stocks) {
    const ticker = stock.ticker.toUpperCase();
    const existing = map.get(ticker);
    if (existing) {
      existing.quantity += stock.quantity;
      existing.investedValue += stock.investedValue;
      existing.currentValue += stock.currentValue;
      existing.currentPrice = stock.currentPrice;
      existing.lots += 1;
    } else {
      map.set(ticker, {
        ticker,
        name: stock.name,
        quantity: stock.quantity,
        currentPrice: stock.currentPrice,
        investedValue: stock.investedValue,
        currentValue: stock.currentValue,
        lots: 1,
      });
    }
  }

  const total = [...map.values()].reduce((sum, p) => sum + p.currentValue, 0);
  return [...map.values()].map((p) => {
    const profitLoss = p.currentValue - p.investedValue;
    return {
      ...p,
      averagePrice: p.quantity > 0 ? p.investedValue / p.quantity : 0,
      profitLoss,
      profitLossPercent: p.investedValue > 0 ? (profitLoss / p.investedValue) * 100 : 0,
      weightPercent: total > 0 ? (p.currentValue / total) * 100 : 0,
    };
  });
}

export interface AllocationSlice {
  key: string;
  label: string;
  value: number;
  percent: number;
}

/**
 * Fatias de alocação por ativo. Mantém os `maxSlices - 1` maiores e agrupa
 * o restante em "Outros" para o gráfico continuar legível.
 */
export function buildAllocation(positions: Position[], maxSlices = 7): AllocationSlice[] {
  const sorted = [...positions].filter((p) => p.currentValue > 0).sort((a, b) => b.currentValue - a.currentValue);
  const total = sorted.reduce((sum, p) => sum + p.currentValue, 0);
  if (total <= 0) return [];

  const head = sorted.length > maxSlices ? sorted.slice(0, maxSlices - 1) : sorted;
  const tail = sorted.length > maxSlices ? sorted.slice(maxSlices - 1) : [];
  const slices: AllocationSlice[] = head.map((p) => ({
    key: p.ticker,
    label: p.ticker,
    value: p.currentValue,
    percent: (p.currentValue / total) * 100,
  }));
  if (tail.length > 0) {
    const value = tail.reduce((sum, p) => sum + p.currentValue, 0);
    slices.push({ key: "__outros__", label: `Outros (${tail.length})`, value, percent: (value / total) * 100 });
  }
  return slices;
}

/** Data mais recente de atualização de preços da carteira. */
export function latestPriceUpdate(stocks: Stock[]): string | null {
  let latest: number | null = null;
  for (const stock of stocks) {
    if (!stock.lastUpdated) continue;
    const time = new Date(stock.lastUpdated).getTime();
    if (!Number.isNaN(time) && (latest === null || time > latest)) latest = time;
  }
  return latest === null ? null : new Date(latest).toISOString();
}
