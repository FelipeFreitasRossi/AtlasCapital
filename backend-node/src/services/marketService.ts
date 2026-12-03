// backend-node/src/services/marketService.ts
//
// Cotações e histórico REAIS via Yahoo Finance (yahoo-finance2). Nenhum valor é
// inventado: quando a fonte não responde, as funções devolvem null e quem
// chama decide como informar o usuário.

import YahooFinanceModule from 'yahoo-finance2';
import Stock from '../models/Stock';
import type { HistoryRange } from '../lib/validation';
import { isFiniteNumber, normalizeHistory, symbolCandidates, toIsoDay } from '../lib/marketData';
import type { HistoryPoint } from '../lib/marketData';

// A partir da v3 o export padrão do yahoo-finance2 é uma CLASSE que precisa ser
// instanciada; nas versões anteriores era uma instância pronta. O código antigo
// chamava `yahooFinance.quote` direto no export, o que falha na v3+ (a versão
// travada no package-lock é a 4.x) — por isso as cotações não atualizavam.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const yahooFinance: any =
  typeof YahooFinanceModule === 'function'
    ? // eslint-disable-next-line @typescript-eslint/no-explicit-any
      new (YahooFinanceModule as any)({ suppressNotices: ['yahooSurvey'] })
    : YahooFinanceModule;

export interface StockQuote {
  ticker: string;
  symbol: string;
  name: string;
  currency: string | null;
  currentPrice: number;
  previousClose: number;
  change: number;
  /** Fração: 0.0123 = +1,23% */
  changePercent: number;
  marketTime: string | null;
}

export interface PriceHistory {
  ticker: string;
  symbol: string;
  currency: string | null;
  range: HistoryRange;
  points: HistoryPoint[];
}

const QUOTE_TTL_MS = 60_000;
const HISTORY_TTL_MS = 30 * 60_000;
const RANGE_DAYS: Record<HistoryRange, number> = { '3mo': 92, '6mo': 183, '1y': 366, '2y': 731 };

const quoteCache = new Map<string, { expiresAt: number; value: StockQuote | null }>();
const historyCache = new Map<string, { expiresAt: number; value: PriceHistory | null }>();

export async function getQuote(ticker: string): Promise<StockQuote | null> {
  const key = ticker.trim().toUpperCase();
  const cached = quoteCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  let result: StockQuote | null = null;
  for (const symbol of symbolCandidates(key)) {
    try {
      const quote = await yahooFinance.quote(symbol);
      if (quote && isFiniteNumber(quote.regularMarketPrice) && quote.regularMarketPrice > 0) {
        const price: number = quote.regularMarketPrice;
        const previousClose: number = isFiniteNumber(quote.regularMarketPreviousClose) && quote.regularMarketPreviousClose > 0
          ? quote.regularMarketPreviousClose
          : price;
        result = {
          ticker: key,
          symbol,
          name: quote.longName || quote.shortName || key,
          currency: quote.currency ?? null,
          currentPrice: price,
          previousClose,
          change: price - previousClose,
          changePercent: previousClose > 0 ? price / previousClose - 1 : 0,
          marketTime: quote.regularMarketTime ? toIsoDay(quote.regularMarketTime) : null,
        };
        break;
      }
    } catch {
      // Símbolo inexistente nesse formato: tenta o próximo candidato.
    }
  }

  if (!result) console.warn(`⚠️  Cotação indisponível para ${key}`);
  quoteCache.set(key, { expiresAt: Date.now() + (result ? QUOTE_TTL_MS : QUOTE_TTL_MS / 2), value: result });
  return result;
}

export async function getHistory(ticker: string, range: HistoryRange): Promise<PriceHistory | null> {
  const key = `${ticker.trim().toUpperCase()}|${range}`;
  const cached = historyCache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const period1 = new Date(Date.now() - RANGE_DAYS[range] * 24 * 60 * 60 * 1000);
  let result: PriceHistory | null = null;

  for (const symbol of symbolCandidates(ticker)) {
    try {
      const chart = await yahooFinance.chart(symbol, { period1, interval: '1d' });
      const points = normalizeHistory(Array.isArray(chart?.quotes) ? chart.quotes : []);
      if (points.length > 0) {
        result = {
          ticker: ticker.trim().toUpperCase(),
          symbol,
          currency: chart?.meta?.currency ?? null,
          range,
          points,
        };
        break;
      }
    } catch {
      // tenta o próximo símbolo
    }
  }

  historyCache.set(key, { expiresAt: Date.now() + (result ? HISTORY_TTL_MS : 5 * 60_000), value: result });
  return result;
}

/** Busca as cotações de uma lista de tickers sem repetir o mesmo ticker. */
export async function getQuotesFor(tickers: string[]): Promise<Map<string, StockQuote | null>> {
  const unique = [...new Set(tickers.map((t) => t.trim().toUpperCase()))];
  const quotes = new Map<string, StockQuote | null>();
  // Lotes pequenos para não estourar limites da fonte.
  for (let i = 0; i < unique.length; i += 4) {
    const batch = unique.slice(i, i + 4);
    const results = await Promise.all(batch.map((ticker) => getQuote(ticker)));
    batch.forEach((ticker, index) => quotes.set(ticker, results[index]));
  }
  return quotes;
}

/**
 * Atualiza os preços das ações (de um usuário ou de todos). Retorna os tickers
 * atualizados e os que falharam — nada é silenciado.
 */
export async function refreshPrices(userId?: string): Promise<{ updated: string[]; failed: string[] }> {
  const stocks = await Stock.find(userId ? { userId } : {});
  const quotes = await getQuotesFor(stocks.map((stock) => stock.ticker));
  const updated = new Set<string>();
  const failed = new Set<string>();

  for (const stock of stocks) {
    const quote = quotes.get(stock.ticker.toUpperCase());
    if (!quote) {
      failed.add(stock.ticker);
      continue;
    }
    stock.currentPrice = quote.currentPrice;
    stock.previousClose = quote.previousClose;
    stock.changePercent = quote.changePercent;
    stock.priceSource = 'market';
    stock.lastUpdated = new Date();
    await stock.save();
    updated.add(stock.ticker);
  }

  return { updated: [...updated], failed: [...failed].filter((ticker) => !updated.has(ticker)) };
}
