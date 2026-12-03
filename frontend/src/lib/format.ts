// frontend/src/lib/format.ts
// Formatação centralizada no padrão brasileiro. Antes, cada componente tinha
// sua própria cópia de formatCurrency/formatDate (7 cópias), com pequenas
// diferenças entre si.

const LOCALE = "pt-BR";
const TIME_ZONE = "America/Sao_Paulo";

const currencyFormatter = new Intl.NumberFormat(LOCALE, { style: "currency", currency: "BRL" });
const compactCurrencyFormatter = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "BRL",
  notation: "compact",
  maximumFractionDigits: 1,
});
const numberFormatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 6 });
const percentFormatter = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const dateTimeFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Normaliza o "-0" para 0 e valores não finitos para 0. */
function clean(value: number): number {
  return Number.isFinite(value) && value !== 0 ? value : 0;
}

/** 1234.5 -> "R$ 1.234,50" */
export function formatCurrency(value: number): string {
  return currencyFormatter.format(clean(value));
}

/** Com sinal explícito: +R$ 10,00 / -R$ 10,00 */
export function formatSignedCurrency(value: number): string {
  const v = clean(value);
  const formatted = currencyFormatter.format(Math.abs(v));
  return v > 0 ? `+${formatted}` : v < 0 ? `-${formatted}` : formatted;
}

/** 1250000 -> "R$ 1,3 mi" (eixos de gráfico) */
export function formatCompactCurrency(value: number): string {
  const v = clean(value);
  if (Math.abs(v) < 1000) return currencyFormatter.format(v).replace(/,00$/, "");
  return compactCurrencyFormatter.format(v);
}

/** 12.345 -> "+12,35%" (o valor já está em pontos percentuais) */
export function formatPercent(value: number, { signed = true }: { signed?: boolean } = {}): string {
  const v = clean(value);
  const formatted = `${percentFormatter.format(Math.abs(v))}%`;
  if (!signed) return v < 0 ? `-${formatted}` : formatted;
  return v > 0 ? `+${formatted}` : v < 0 ? `-${formatted}` : formatted;
}

/** Quantidades: 10 -> "10", 0.5 -> "0,5" */
export function formatNumber(value: number): string {
  return numberFormatter.format(clean(value));
}

/**
 * "AAAA-MM-DD" -> "DD/MM/AAAA" SEM passar por Date (evita o bug de fuso
 * em que new Date("2024-03-01") vira 29/02 no Brasil).
 */
export function formatIsoDay(value: string | null | undefined): string {
  if (!value) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return "—";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/** "AAAA-MM-DD" -> "DD/MM" (rótulos de eixo) */
export function formatShortDay(value: string): string {
  const match = /^\d{4}-(\d{2})-(\d{2})/.exec(value);
  return match ? `${match[2]}/${match[1]}` : value;
}

/**
 * Data/hora ISO completa (com fuso) -> "DD/MM/AAAA HH:mm" no horário de Brasília.
 * Strings sem fuso vindas de versões antigas da API são tratadas como UTC.
 */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return "—";
  const hasZone = /(Z|[+-]\d{2}:?\d{2})$/.test(value);
  const date = new Date(hasZone ? value : `${value}Z`);
  return Number.isNaN(date.getTime()) ? "—" : dateTimeFormatter.format(date).replace(",", " às");
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

/** Hoje em "AAAA-MM-DD" no fuso de Brasília. */
export function todayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** "há 5 min", "há 2 h", "há 3 dias" */
export function formatRelativeTime(value: string | Date | null | undefined, now: Date = new Date()): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  const minutes = Math.round((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return "agora";
  if (minutes < 60) return `há ${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.round(hours / 24);
  return `há ${days} dia${days > 1 ? "s" : ""}`;
}

/** Converte texto digitado em pt-BR ("1.234,56" ou "1234.56") em número. */
export function parseDecimal(input: string): number {
  const text = input.trim().replace(/\s|R\$/g, "");
  if (!text) return Number.NaN;
  const normalized = text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text;
  return /^-?\d*\.?\d+$/.test(normalized) ? Number(normalized) : Number.NaN;
}
