// frontend/src/lib/jwt.ts
// Leitura (SEM verificação de assinatura) da validade do token, só para a
// interface saber quando a sessão vai expirar. Quem valida de verdade é o
// backend, a cada requisição.

export interface TokenClaims {
  exp?: number;
  iat?: number;
  userId?: string;
  sub?: string;
}

function base64UrlDecode(segment: string): string {
  const base64 = segment.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function readTokenClaims(token: string | null | undefined): TokenClaims | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  try {
    const claims = JSON.parse(base64UrlDecode(parts[1])) as unknown;
    return claims && typeof claims === "object" ? (claims as TokenClaims) : null;
  } catch {
    return null;
  }
}

/** Milissegundos até expirar (negativo se já expirou; null se não há exp). */
export function msUntilExpiry(token: string | null | undefined, now: number = Date.now()): number | null {
  const exp = readTokenClaims(token)?.exp;
  return typeof exp === "number" ? exp * 1000 - now : null;
}

export function isTokenExpired(token: string | null | undefined, now: number = Date.now()): boolean {
  const remaining = msUntilExpiry(token, now);
  return remaining !== null && remaining <= 0;
}
