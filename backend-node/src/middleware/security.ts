// backend-node/src/middleware/security.ts

import type { Request, Response, NextFunction, RequestHandler } from 'express';
import { FixedWindowRateLimiter } from '../lib/rateLimiter';
import { normalizeEmail } from '../lib/validation';

/** Cabeçalhos de segurança básicos para uma API JSON (equivalente enxuto ao helmet). */
export function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  res.setHeader('Strict-Transport-Security', 'max-age=15552000; includeSubDomains');
  next();
}

/** Respostas autenticadas não devem ficar em cache de navegador/proxy. */
export function noStore(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('Cache-Control', 'no-store');
  next();
}

interface RateLimitOptions {
  max: number;
  windowMs: number;
  /** Inclui o e-mail do corpo na chave (limita tentativas por conta e por IP). */
  byEmail?: boolean;
  message: string;
}

export function rateLimit({ max, windowMs, byEmail = false, message }: RateLimitOptions): RequestHandler & {
  limiter: FixedWindowRateLimiter;
  keyFor: (req: Request) => string;
} {
  const limiter = new FixedWindowRateLimiter(max, windowMs);
  const keyFor = (req: Request) => {
    const ip = req.ip ?? 'unknown';
    return byEmail ? `${ip}|${normalizeEmail((req.body as Record<string, unknown> | undefined)?.email)}` : ip;
  };

  const middleware = ((req: Request, res: Response, next: NextFunction) => {
    const result = limiter.hit(keyFor(req));
    res.setHeader('RateLimit-Limit', String(max));
    res.setHeader('RateLimit-Remaining', String(result.remaining));
    if (!result.allowed) {
      res.setHeader('Retry-After', String(result.retryAfterSeconds));
      const minutes = Math.max(1, Math.ceil(result.retryAfterSeconds / 60));
      return res.status(429).json({
        error: `${message} Tente novamente em ${minutes} minuto${minutes > 1 ? 's' : ''}.`,
        code: 'RATE_LIMITED',
      });
    }
    return next();
  }) as RequestHandler & { limiter: FixedWindowRateLimiter; keyFor: (req: Request) => string };

  middleware.limiter = limiter;
  middleware.keyFor = keyFor;
  return middleware;
}
