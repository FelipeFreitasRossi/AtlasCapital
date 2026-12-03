// backend-node/src/types/express.d.ts
// Declaração única do campo que o middleware de autenticação adiciona à request.

declare global {
  namespace Express {
    interface Request {
      userId?: string;
    }
  }
}

export {};
