// backend-node/src/middleware/auth.ts

import type { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../services/authService';
import { isValidObjectId } from '../lib/validation';

export function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Sessão não encontrada. Faça login novamente.', code: 'TOKEN_MISSING' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const { userId } = verifyToken(token);
    if (!isValidObjectId(userId)) throw new Error('Usuário inválido.');
    req.userId = userId;
    return next();
  } catch {
    return res.status(401).json({ error: 'Sua sessão expirou. Faça login novamente.', code: 'TOKEN_INVALID' });
  }
}
