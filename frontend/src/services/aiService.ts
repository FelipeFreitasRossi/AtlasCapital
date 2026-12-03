// frontend/src/services/aiService.ts
// Chamadas ao backend Python (previsão, diversificação, simulação e alertas).

import { PYTHON_API_URL } from "./apiConfig";
import { request } from "../lib/http";
import type { Stock } from "../types/stock";
import type {
  AlertCheckResponse,
  AlertCreateInput,
  AlertOut,
  DiversificationResponse,
  ForecastResponse,
  HorizonDays,
  PricePoint,
  SimulationRequest,
  SimulationResponse,
} from "../types/aiFeatures";

/** Só os campos que o backend usa (evita enviar dados desnecessários). */
function toPayloadStocks(stocks: Stock[]) {
  return stocks.map(({ ticker, name, quantity, buyPrice, currentPrice, purchaseDate }) => ({
    ticker,
    name,
    quantity,
    buyPrice,
    currentPrice,
    purchaseDate,
  }));
}

// 1) Previsão — exige o histórico REAL de fechamentos
export function getForecast(
  ticker: string,
  horizonDays: HorizonDays,
  history: PricePoint[],
  signal?: AbortSignal,
): Promise<ForecastResponse> {
  return request<ForecastResponse>(`${PYTHON_API_URL}/forecast`, {
    method: "POST",
    body: { ticker, horizonDays, history },
    signal,
    errorMessage: "Não foi possível gerar a projeção.",
  });
}

// 2) Diversificação
export function getDiversification(stocks: Stock[], signal?: AbortSignal): Promise<DiversificationResponse> {
  return request<DiversificationResponse>(`${PYTHON_API_URL}/diversification`, {
    method: "POST",
    body: { stocks: toPayloadStocks(stocks) },
    signal,
    errorMessage: "Não foi possível analisar a diversificação.",
  });
}

// 3) Simulação "E se"
export function simulateOperation(payload: SimulationRequest): Promise<SimulationResponse> {
  return request<SimulationResponse>(`${PYTHON_API_URL}/simulate`, {
    method: "POST",
    body: { ...payload, stocks: toPayloadStocks(payload.stocks) },
    errorMessage: "Não foi possível simular essa operação.",
  });
}

// 4) Alertas (autenticados: cada usuário vê só os próprios)
export function listAlerts(signal?: AbortSignal): Promise<AlertOut[]> {
  return request<AlertOut[]>(`${PYTHON_API_URL}/alerts`, {
    auth: true,
    signOutOnUnauthorized: false,
    signal,
    errorMessage: "Não foi possível carregar os alertas.",
  });
}

export function createAlert(data: AlertCreateInput): Promise<AlertOut> {
  return request<AlertOut>(`${PYTHON_API_URL}/alerts`, {
    method: "POST",
    auth: true,
    signOutOnUnauthorized: false,
    body: data,
    errorMessage: "Não foi possível criar o alerta.",
  });
}

export function deleteAlert(id: string): Promise<void> {
  return request<void>(`${PYTHON_API_URL}/alerts/${encodeURIComponent(id)}`, {
    method: "DELETE",
    auth: true,
    signOutOnUnauthorized: false,
    errorMessage: "Não foi possível apagar o alerta.",
  });
}

export function resetAlert(id: string): Promise<AlertOut> {
  return request<AlertOut>(`${PYTHON_API_URL}/alerts/${encodeURIComponent(id)}/reset`, {
    method: "POST",
    auth: true,
    signOutOnUnauthorized: false,
    errorMessage: "Não foi possível reativar o alerta.",
  });
}

export function checkAlerts(stocks: Stock[], totalPortfolioValue: number): Promise<AlertCheckResponse> {
  return request<AlertCheckResponse>(`${PYTHON_API_URL}/alerts/check`, {
    method: "POST",
    auth: true,
    signOutOnUnauthorized: false,
    body: { stocks: toPayloadStocks(stocks), totalPortfolioValue },
    errorMessage: "Não foi possível verificar os alertas.",
  });
}
