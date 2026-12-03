// frontend/src/lib/http.ts
//
// Cliente HTTP único para as duas APIs:
// - timeout (o Render "dorme" e a primeira resposta pode levar ~50s);
// - mensagens de erro do servidor repassadas ao usuário (antes, telas como o
//   login mostravam sempre uma mensagem genérica);
// - corpo de erro que não é JSON (ex.: página 502 do proxy) não quebra o app;
// - 401 em requisição autenticada dispara o evento de "sessão expirada".

import { readItem, removeItem, writeItem } from "./storage";

const TOKEN_KEY = "atlascapital:token";
export const UNAUTHORIZED_EVENT = "atlascapital:unauthorized";
const DEFAULT_TIMEOUT_MS = 60_000;

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: Record<string, string>;
  readonly code?: string;

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.code = code;
  }

  get isNetworkError(): boolean {
    return this.status === 0;
  }
}

// ---------------------------------------------------------------------------
// Token
// ---------------------------------------------------------------------------
export function getToken(): string | null {
  return readItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  writeItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  removeItem(TOKEN_KEY);
}

// ---------------------------------------------------------------------------
// Leitura de erros (Express: {error, details}; FastAPI: {detail})
// ---------------------------------------------------------------------------
interface FastApiValidationItem {
  loc?: (string | number)[];
  msg?: string;
}

export function extractErrorMessage(body: unknown, fallback: string): {
  message: string;
  fieldErrors: Record<string, string>;
  code?: string;
} {
  if (!body || typeof body !== "object") return { message: fallback, fieldErrors: {} };
  const data = body as Record<string, unknown>;

  const fieldErrors: Record<string, string> = {};
  if (data.details && typeof data.details === "object") {
    for (const [key, value] of Object.entries(data.details as Record<string, unknown>)) {
      if (typeof value === "string") fieldErrors[key] = value;
    }
  }

  if (typeof data.error === "string" && data.error) {
    return { message: data.error, fieldErrors, code: typeof data.code === "string" ? data.code : undefined };
  }
  if (typeof data.detail === "string" && data.detail) {
    return { message: data.detail, fieldErrors };
  }
  if (Array.isArray(data.detail) && data.detail.length > 0) {
    const first = data.detail[0] as FastApiValidationItem;
    const message = (first.msg ?? fallback).replace(/^Value error, /, "");
    return { message, fieldErrors };
  }
  return { message: fallback, fieldErrors };
}

// ---------------------------------------------------------------------------
// Requisição
// ---------------------------------------------------------------------------
export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Envia o token salvo no cabeçalho Authorization. */
  auth?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
  /** Mensagem usada quando o servidor não explica o erro. */
  errorMessage?: string;
  /**
   * Se um 401 deve encerrar a sessão (padrão: sim). As chamadas ao backend
   * Python usam `false`: um JWT_SECRET divergente lá não pode deslogar o
   * usuário do app inteiro.
   */
  signOutOnUnauthorized?: boolean;
}

export async function request<T>(url: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = "GET",
    body,
    auth = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    signal,
    errorMessage,
    signOutOnUnauthorized = true,
  } = options;
  const fallback = errorMessage ?? "Não foi possível completar a operação.";

  const headers: Record<string, string> = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth) {
    const token = getToken();
    if (!token) {
      if (signOutOnUnauthorized) window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
      throw new ApiError("Sua sessão expirou. Faça login novamente.", 401);
    }
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(new DOMException("timeout", "TimeoutError")), timeoutMs);
  const onExternalAbort = () => controller.abort(signal?.reason);
  signal?.addEventListener("abort", onExternalAbort, { once: true });

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error; // cancelamento pedido por quem chamou
    const isTimeout = controller.signal.aborted;
    throw new ApiError(
      isTimeout
        ? "O servidor demorou demais para responder. Ele pode estar iniciando — tente novamente em instantes."
        : "Não foi possível conectar ao servidor. Verifique sua conexão.",
      0,
    );
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener("abort", onExternalAbort);
  }

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const { message, fieldErrors, code } = extractErrorMessage(data, response.status >= 500 ? "O servidor encontrou um erro. Tente novamente em instantes." : fallback);
    if (response.status === 401 && auth && signOutOnUnauthorized) {
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT, { detail: message }));
    }
    throw new ApiError(message, response.status, fieldErrors, code);
  }

  return data as T;
}

/** Mensagem amigável a partir de qualquer erro. */
export function getErrorMessage(error: unknown, fallback = "Algo deu errado. Tente novamente."): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}
