// backend-node/src/lib/validation.ts
//
// Validação de entrada pura (sem Express nem Mongoose) para poder ser testada
// isoladamente. Cada função devolve { ok: true, value } com os dados
// normalizados ou { ok: false, errors } com uma mensagem por campo.

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; errors: Record<string, string> };

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;
const ISO_DATE_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
// B3 (PETR4, BOVA11), BDRs, ETFs e tickers internacionais simples (AAPL, BRK.B)
const TICKER_REGEX = /^[A-Z0-9][A-Z0-9.\-]{0,11}$/;

export const PASSWORD_MIN_LENGTH = 8;
// O bcrypt considera apenas os primeiros 72 bytes da senha.
export const PASSWORD_MAX_BYTES = 72;

const MAX_QUANTITY = 1_000_000_000;
const MAX_PRICE = 10_000_000;

function asTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function normalizeEmail(value: unknown): string {
  return asTrimmedString(value).toLowerCase();
}

export function isValidEmail(email: string): boolean {
  return email.length <= 254 && EMAIL_REGEX.test(email);
}

export function isValidObjectId(value: unknown): value is string {
  return typeof value === 'string' && OBJECT_ID_REGEX.test(value);
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeTicker(value: unknown): string {
  return asTrimmedString(value).toUpperCase();
}

export function isValidTicker(ticker: string): boolean {
  return TICKER_REGEX.test(ticker);
}

/** Valida "AAAA-MM-DD" e confere se a data existe no calendário (rejeita 2024-02-31). */
export function isValidIsoDate(value: string): boolean {
  const match = ISO_DATE_REGEX.exec(value);
  if (!match) return false;
  const [, y, m, d] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/** Data de hoje (AAAA-MM-DD) no fuso de São Paulo, usado para barrar compras no futuro. */
export function todayInSaoPaulo(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function toNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value.replace(',', '.'));
  return Number.NaN;
}

// ---------------------------------------------------------------------------
// Autenticação
// ---------------------------------------------------------------------------

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export function validateRegister(body: unknown): ValidationResult<RegisterInput> {
  const data = (body ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};

  const name = asTrimmedString(data.name).replace(/\s+/g, ' ');
  const email = normalizeEmail(data.email);
  const password = typeof data.password === 'string' ? data.password : '';

  if (name.length < 2) errors.name = 'Informe seu nome (mínimo de 2 caracteres).';
  else if (name.length > 80) errors.name = 'O nome deve ter no máximo 80 caracteres.';

  if (!email) errors.email = 'Informe seu e-mail.';
  else if (!isValidEmail(email)) errors.email = 'Informe um e-mail válido.';

  if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `A senha deve ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`;
  } else if (Buffer.byteLength(password, 'utf8') > PASSWORD_MAX_BYTES) {
    errors.password = 'A senha é longa demais (máximo de 72 bytes).';
  } else if (!/[A-Za-zÀ-ÿ]/.test(password) || !/\d/.test(password)) {
    errors.password = 'A senha deve conter letras e números.';
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, email, password } };
}

export interface LoginInput {
  email: string;
  password: string;
}

/**
 * O login não aplica a política de senha do cadastro: contas antigas foram
 * criadas com o mínimo de 6 caracteres e precisam continuar entrando.
 */
export function validateLogin(body: unknown): ValidationResult<LoginInput> {
  const data = (body ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const email = normalizeEmail(data.email);
  const password = typeof data.password === 'string' ? data.password : '';

  if (!email || !isValidEmail(email)) errors.email = 'Informe um e-mail válido.';
  if (!password) errors.password = 'Informe sua senha.';
  else if (Buffer.byteLength(password, 'utf8') > 1024) errors.password = 'Senha inválida.';

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { email, password } };
}

// ---------------------------------------------------------------------------
// Ações da carteira
// ---------------------------------------------------------------------------

export interface StockPayload {
  ticker: string;
  name: string;
  quantity: number;
  buyPrice: number;
  purchaseDate: string;
  /** Preço informado pelo usuário; usado apenas se a cotação online falhar. */
  currentPrice?: number;
}

/**
 * Valida o corpo de criação (partial = false) ou de edição (partial = true).
 * Na edição apenas os campos enviados são validados e devolvidos.
 */
export function validateStockPayload(
  body: unknown,
  { partial, now = new Date() }: { partial: boolean; now?: Date },
): ValidationResult<Partial<StockPayload>> {
  const data = (body ?? {}) as Record<string, unknown>;
  const errors: Record<string, string> = {};
  const value: Partial<StockPayload> = {};
  const has = (key: string) => data[key] !== undefined && data[key] !== null && data[key] !== '';

  if (has('ticker') || !partial) {
    const ticker = normalizeTicker(data.ticker);
    if (!ticker) errors.ticker = 'Informe o ticker.';
    else if (!isValidTicker(ticker)) errors.ticker = 'Ticker inválido. Use apenas letras e números (ex.: PETR4).';
    else value.ticker = ticker;
  }

  if (has('name')) {
    const name = asTrimmedString(data.name).replace(/\s+/g, ' ');
    if (name.length > 120) errors.name = 'O nome deve ter no máximo 120 caracteres.';
    else if (name) value.name = name;
  }

  if (has('quantity') || !partial) {
    const quantity = toNumber(data.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) errors.quantity = 'Informe uma quantidade maior que zero.';
    else if (quantity > MAX_QUANTITY) errors.quantity = 'Quantidade acima do limite permitido.';
    else value.quantity = quantity;
  }

  if (has('buyPrice') || !partial) {
    const buyPrice = toNumber(data.buyPrice);
    if (!Number.isFinite(buyPrice) || buyPrice <= 0) errors.buyPrice = 'Informe um preço de compra maior que zero.';
    else if (buyPrice > MAX_PRICE) errors.buyPrice = 'Preço de compra acima do limite permitido.';
    else value.buyPrice = Math.round(buyPrice * 100) / 100;
  }

  if (has('currentPrice')) {
    const currentPrice = toNumber(data.currentPrice);
    if (!Number.isFinite(currentPrice) || currentPrice <= 0) errors.currentPrice = 'Informe um preço atual maior que zero.';
    else if (currentPrice > MAX_PRICE) errors.currentPrice = 'Preço atual acima do limite permitido.';
    else value.currentPrice = Math.round(currentPrice * 100) / 100;
  }

  if (has('purchaseDate') || !partial) {
    const purchaseDate = asTrimmedString(data.purchaseDate);
    if (!isValidIsoDate(purchaseDate)) errors.purchaseDate = 'Informe uma data de compra válida (AAAA-MM-DD).';
    else if (purchaseDate > todayInSaoPaulo(now)) errors.purchaseDate = 'A data da compra não pode estar no futuro.';
    else if (purchaseDate < '1970-01-01') errors.purchaseDate = 'Data de compra muito antiga.';
    else value.purchaseDate = purchaseDate;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value };
}

export const HISTORY_RANGES = ['3mo', '6mo', '1y', '2y'] as const;
export type HistoryRange = (typeof HISTORY_RANGES)[number];

export function parseHistoryRange(value: unknown): HistoryRange {
  return typeof value === 'string' && (HISTORY_RANGES as readonly string[]).includes(value)
    ? (value as HistoryRange)
    : '6mo';
}
