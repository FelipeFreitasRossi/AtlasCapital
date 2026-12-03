// backend-node/src/services/authService.ts

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { JwtPayload, SignOptions } from 'jsonwebtoken';
import User from '../models/User';
import type { IUser } from '../models/User';
import { config } from '../config/env';
import { HttpError } from '../lib/httpError';
import { escapeRegex } from '../lib/validation';
import type { LoginInput, RegisterInput } from '../lib/validation';

const BCRYPT_COST = 12;
const JWT_ISSUER = 'atlascapital-node-api';
const JWT_AUDIENCE = 'atlascapital';

// Hash fixo usado quando o e-mail não existe: a comparação leva o mesmo tempo
// e o tempo de resposta não revela quais e-mails estão cadastrados.
const DUMMY_HASH = bcrypt.hashSync('atlascapital-dummy-password', 10);

export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

export interface TokenPayload {
  userId: string;
  email: string;
}

function toPublicUser(user: IUser): PublicUser {
  return { id: String(user._id), name: user.name, email: user.email };
}

export function signToken(user: PublicUser): string {
  const options: SignOptions = {
    expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
    issuer: JWT_ISSUER,
    audience: JWT_AUDIENCE,
    subject: user.id,
    algorithm: 'HS256',
  };
  // `userId` continua no payload por compatibilidade com o backend Python.
  return jwt.sign({ userId: user.id, email: user.email }, config.jwtSecret, options);
}

export function verifyToken(token: string): TokenPayload {
  // Tokens antigos (anteriores a esta versão) não têm issuer/audience. Eles
  // continuam válidos até expirarem para ninguém ser deslogado no deploy.
  const decoded = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  if (typeof decoded !== 'object' || decoded === null) throw new Error('Token inválido.');
  const payload = decoded as JwtPayload & Partial<TokenPayload>;
  if (payload.iss !== undefined && payload.iss !== JWT_ISSUER) throw new Error('Emissor inválido.');
  if (payload.aud !== undefined && payload.aud !== JWT_AUDIENCE) throw new Error('Audiência inválida.');
  const userId = payload.userId ?? payload.sub;
  if (!userId || typeof userId !== 'string') throw new Error('Token sem usuário.');
  return { userId, email: String(payload.email ?? '') };
}

/** Busca exata em minúsculas e, se não achar, sem diferenciar maiúsculas (contas antigas). */
async function findUserByEmail(email: string, withPassword = false) {
  const projection = withPassword ? '+password' : '';
  const exact = await User.findOne({ email }).select(projection);
  if (exact) return exact;
  return User.findOne({ email: { $regex: `^${escapeRegex(email)}$`, $options: 'i' } }).select(projection);
}

export async function register(input: RegisterInput) {
  const existing = await findUserByEmail(input.email);
  if (existing) throw new HttpError(409, 'Este e-mail já está cadastrado. Faça login ou use outro e-mail.', { email: 'E-mail já cadastrado.' });

  const hashedPassword = await bcrypt.hash(input.password, BCRYPT_COST);
  try {
    const user = await User.create({ name: input.name, email: input.email, password: hashedPassword });
    const publicUser = toPublicUser(user);
    return { user: publicUser, token: signToken(publicUser) };
  } catch (error) {
    // Corrida entre dois cadastros simultâneos: o índice único barra o segundo.
    if ((error as { code?: number }).code === 11000) {
      throw new HttpError(409, 'Este e-mail já está cadastrado. Faça login ou use outro e-mail.', { email: 'E-mail já cadastrado.' });
    }
    throw error;
  }
}

export async function login(input: LoginInput) {
  const user = await findUserByEmail(input.email, true);
  const isValid = await bcrypt.compare(input.password, user?.password ?? DUMMY_HASH);
  if (!user || !isValid) throw new HttpError(401, 'E-mail ou senha incorretos.');

  const publicUser = toPublicUser(user);
  return { user: publicUser, token: signToken(publicUser) };
}

export async function getUserById(userId: string): Promise<PublicUser | null> {
  const user = await User.findById(userId);
  return user ? toPublicUser(user) : null;
}
