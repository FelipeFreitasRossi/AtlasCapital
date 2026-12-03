// frontend/src/types/stock.ts
// Formato de uma ação como a API Node devolve (ver backend-node/src/models/Stock.ts).

export interface Stock {
  id: string;
  ticker: string; // Ex: PETR4
  name: string; // Ex: Petrobras
  quantity: number;
  buyPrice: number; // preço pago por ação
  currentPrice: number; // última cotação conhecida
  purchaseDate: string; // "AAAA-MM-DD"
  lastUpdated?: string;
  previousClose?: number;
  /** Variação do dia em FRAÇÃO (0.0123 = +1,23%) */
  changePercent?: number;
  priceSource?: "market" | "manual";
  createdAt?: string;
  updatedAt?: string;
}

/** Dados enviados ao criar/editar. `currentPrice` só é usado se não houver cotação online. */
export interface StockInput {
  ticker: string;
  name: string;
  quantity: number;
  buyPrice: number;
  currentPrice?: number;
  purchaseDate: string;
}

export interface StockWithMetrics extends Stock {
  investedValue: number; // quantidade x preço de compra
  currentValue: number; // quantidade x preço atual
  profitLoss: number; // em R$
  profitLossPercent: number; // em %
}

export interface StockQuote {
  ticker: string;
  symbol: string;
  name: string;
  currency: string | null;
  currentPrice: number;
  previousClose: number;
  change: number;
  changePercent: number;
  marketTime: string | null;
}

export type HistoryRange = "3mo" | "6mo" | "1y" | "2y";

export interface PriceHistory {
  ticker: string;
  symbol: string;
  currency: string | null;
  range: HistoryRange;
  points: { date: string; close: number }[];
}

export interface RefreshResult {
  updated: string[];
  failed: string[];
  message: string;
}
