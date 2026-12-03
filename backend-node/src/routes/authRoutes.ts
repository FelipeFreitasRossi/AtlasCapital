// backend-node/src/routes/authRoutes.ts

import { Router } from 'express';
import { register, login, getUserById, signToken } from '../services/authService';
import { authenticate } from '../middleware/auth';
import { noStore, rateLimit } from '../middleware/security';
import { badRequest, HttpError } from '../lib/httpError';
import { validateLogin, validateRegister } from '../lib/validation';

const router = Router();
router.use(noStore);

// Até 10 tentativas de login por IP+e-mail a cada 15 minutos.
const loginLimiter = rateLimit({
  max: 10,
  windowMs: 15 * 60_000,
  byEmail: true,
  message: 'Muitas tentativas de login.',
});

// Até 5 cadastros por IP por hora.
const registerLimiter = rateLimit({
  max: 5,
  windowMs: 60 * 60_000,
  message: 'Muitos cadastros a partir desta rede.',
});

/** POST /api/auth/register — cria a conta e já devolve a sessão. */
router.post('/register', registerLimiter, async (req, res) => {
  const parsed = validateRegister(req.body);
  if (!parsed.ok) throw badRequest('Revise os dados do cadastro.', parsed.errors);
  const result = await register(parsed.value);
  res.status(201).json(result);
});

/** POST /api/auth/login */
router.post('/login', loginLimiter, async (req, res) => {
  const parsed = validateLogin(req.body);
  if (!parsed.ok) throw badRequest('Informe e-mail e senha válidos.', parsed.errors);
  const result = await login(parsed.value);
  loginLimiter.limiter.reset(loginLimiter.keyFor(req));
  res.json(result);
});

/** GET /api/auth/me — dados do usuário autenticado. */
router.get('/me', authenticate, async (req, res) => {
  const user = await getUserById(req.userId!);
  if (!user) throw new HttpError(401, 'Conta não encontrada. Faça login novamente.');
  res.json(user);
});

/** POST /api/auth/refresh — renova o token de uma sessão ainda válida. */
router.post('/refresh', authenticate, async (req, res) => {
  const user = await getUserById(req.userId!);
  if (!user) throw new HttpError(401, 'Conta não encontrada. Faça login novamente.');
  res.json({ user, token: signToken(user) });
});

export default router;
