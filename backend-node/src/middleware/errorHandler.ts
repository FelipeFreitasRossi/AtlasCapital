// backend-node/src/middleware/errorHandler.ts

import type { Request, Response, NextFunction } from 'express';
import { HttpError } from '../lib/httpError';

export function notFound(req: Request, res: Response) {
  res.status(404).json({ error: `Rota não encontrada: ${req.method} ${req.path}` });
}

// Express 5 encaminha para cá também os erros de handlers async.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.details ? { details: err.details } : {}) });
  }

  const anyErr = err as { type?: string; status?: number; name?: string; message?: string };

  // JSON malformado ou corpo grande demais (body-parser)
  if (anyErr?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'O corpo da requisição não é um JSON válido.' });
  }
  if (anyErr?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'O corpo da requisição é grande demais.' });
  }
  if (anyErr?.name === 'ValidationError' || anyErr?.name === 'CastError') {
    return res.status(400).json({ error: 'Dados inválidos.' });
  }
  if (anyErr?.message === 'Origem não permitida pelo CORS.') {
    return res.status(403).json({ error: anyErr.message });
  }

  // Erro inesperado: registra o detalhe no log, mas não vaza para o cliente.
  console.error(`❌ ${req.method} ${req.originalUrl}:`, err);
  return res.status(500).json({ error: 'Erro interno do servidor. Tente novamente em instantes.' });
}
