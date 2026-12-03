// backend-node/src/config/env.ts
//
// Ponto único de leitura das variáveis de ambiente. Este módulo precisa ser
// importado ANTES de qualquer outro (server.ts o importa na primeira linha):
// antes desta refatoração o JWT_SECRET era lido no import do authService,
// antes do dotenv.config() rodar, e o segredo padrão inseguro era sempre usado
// em desenvolvimento.

import dotenv from 'dotenv';

dotenv.config();

const DEV_ONLY_JWT_SECRET = 'atlascapital-dev-only-secret-nao-use-em-producao';

export const isProduction =
  process.env.NODE_ENV === 'production' || process.env.RENDER === 'true';

function readJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret) {
    if (isProduction && secret.length < 32) {
      console.warn('⚠️  JWT_SECRET tem menos de 32 caracteres. Use um segredo longo e aleatório.');
    }
    return secret;
  }
  if (isProduction) {
    // Falhar na subida é melhor do que assinar tokens com um segredo público.
    throw new Error('JWT_SECRET não configurado. Defina a variável de ambiente antes de iniciar a API.');
  }
  console.warn('⚠️  JWT_SECRET não definido: usando segredo de DESENVOLVIMENTO. Nunca use assim em produção.');
  return DEV_ONLY_JWT_SECRET;
}

function readCorsOrigins(): string[] {
  const raw = process.env.CORS_ORIGINS;
  if (raw && raw.trim()) {
    return raw
      .split(',')
      .map((origin) => origin.trim().replace(/\/$/, ''))
      .filter(Boolean);
  }
  return [
    'https://atlascapitalbr.netlify.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
  ];
}

export const config = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/atlascapital',
  jwtSecret: readJwtSecret(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  corsOrigins: readCorsOrigins(),
  priceRefreshCron: process.env.PRICE_REFRESH_CRON || '*/30 * * * *',
};
