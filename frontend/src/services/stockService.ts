// frontend/src/services/stockService.ts

import { API_BASE_URL } from "./apiConfig";
import { request } from "../lib/http";
import type { PriceHistory, HistoryRange, RefreshResult, Stock, StockInput, StockQuote } from "../types/stock";

export const stockService = {
  getAll(signal?: AbortSignal): Promise<Stock[]> {
    return request<Stock[]>(`${API_BASE_URL}/stocks`, {
      auth: true,
      signal,
      errorMessage: "Não foi possível carregar sua carteira.",
    });
  },

  create(data: StockInput): Promise<Stock> {
    return request<Stock>(`${API_BASE_URL}/stocks`, {
      method: "POST",
      auth: true,
      body: data,
      errorMessage: "Não foi possível cadastrar a ação.",
    });
  },

  update(id: string, data: StockInput): Promise<Stock> {
    return request<Stock>(`${API_BASE_URL}/stocks/${encodeURIComponent(id)}`, {
      method: "PUT",
      auth: true,
      body: data,
      errorMessage: "Não foi possível atualizar a ação.",
    });
  },

  delete(id: string): Promise<void> {
    return request<void>(`${API_BASE_URL}/stocks/${encodeURIComponent(id)}`, {
      method: "DELETE",
      auth: true,
      errorMessage: "Não foi possível apagar a ação.",
    });
  },

  refreshPrices(): Promise<RefreshResult> {
    return request<RefreshResult>(`${API_BASE_URL}/stocks/refresh`, {
      method: "POST",
      auth: true,
      timeoutMs: 90_000,
      errorMessage: "Não foi possível atualizar as cotações.",
    });
  },
};

export const marketService = {
  getQuote(ticker: string, signal?: AbortSignal): Promise<StockQuote> {
    return request<StockQuote>(`${API_BASE_URL}/market/quote/${encodeURIComponent(ticker)}`, {
      auth: true,
      signal,
      errorMessage: "Não foi possível buscar a cotação.",
    });
  },

  getHistory(ticker: string, range: HistoryRange, signal?: AbortSignal): Promise<PriceHistory> {
    return request<PriceHistory>(
      `${API_BASE_URL}/market/history/${encodeURIComponent(ticker)}?range=${encodeURIComponent(range)}`,
      { auth: true, signal, errorMessage: "Não foi possível carregar o histórico de preços." },
    );
  },
};
