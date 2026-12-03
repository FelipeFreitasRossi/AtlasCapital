// backend-node/src/lib/marketData.ts
// Funções puras de tratamento de dados de mercado (testáveis sem rede).

export interface HistoryPoint {
  date: string; // AAAA-MM-DD
  close: number;
}

const B3_PATTERN = /^[A-Z]{4}\d{1,2}[A-Z]?$/;

/** Ordem de tentativa dos símbolos: tickers no padrão da B3 tentam primeiro o sufixo .SA. */
export function symbolCandidates(ticker: string): string[] {
  const normalized = ticker.trim().toUpperCase();
  if (normalized.endsWith('.SA')) return [normalized];
  return B3_PATTERN.test(normalized) ? [`${normalized}.SA`, normalized] : [normalized, `${normalized}.SA`];
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function toIsoDay(value: unknown): string | null {
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
}

/**
 * Normaliza a série do Yahoo: remove fechamentos nulos, ordena por data e
 * mantém um ponto por dia (o último), evitando datas desordenadas/duplicadas.
 */
export function normalizeHistory(rawQuotes: unknown[]): HistoryPoint[] {
  const byDate = new Map<string, number>();
  for (const raw of rawQuotes) {
    const quote = raw as { date?: unknown; close?: unknown; adjclose?: unknown };
    const close = isFiniteNumber(quote.close) ? quote.close : null;
    const date = toIsoDay(quote.date);
    if (!date || close === null || close <= 0) continue;
    byDate.set(date, Math.round(close * 100) / 100);
  }
  return [...byDate.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([date, close]) => ({ date, close }));
}

