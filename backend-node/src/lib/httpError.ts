// backend-node/src/lib/httpError.ts
// Erro com status HTTP. As rotas lançam HttpError e o errorHandler converte em
// uma resposta JSON padronizada: { error: string, details?: Record<string, string> }.

export class HttpError extends Error {
  readonly status: number;
  readonly details?: Record<string, string>;

  constructor(status: number, message: string, details?: Record<string, string>) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

export function badRequest(message: string, details?: Record<string, string>): HttpError {
  return new HttpError(400, message, details);
}
