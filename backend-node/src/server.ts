// backend-node/src/server.ts

// Precisa ser o primeiro import: carrega o .env antes de qualquer outro módulo.
import { config, isProduction } from './config/env';

import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import cron from 'node-cron';
import authRoutes from './routes/authRoutes';
import stockRoutes from './routes/stockRoutes';
import marketRoutes from './routes/marketRoutes';
import { refreshPrices } from './services/marketService';
import { securityHeaders } from './middleware/security';
import { errorHandler, notFound } from './middleware/errorHandler';

const app = express();

// O Render fica atrás de um proxy: necessário para req.ip (rate limit) correto.
app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(securityHeaders);
app.use(
  cors({
    origin(origin, callback) {
      // Requisições sem Origin (curl, health checks) não são de navegador.
      if (!origin || config.corsOrigins.includes(origin.replace(/\/$/, ''))) return callback(null, true);
      return callback(new Error('Origem não permitida pelo CORS.'));
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  }),
);
app.use(express.json({ limit: '100kb' }));

// Health check ANTES das rotas autenticadas. Antes ele ficava depois de
// `app.use('/api', stockRoutes)`, cujo `router.use(authenticate)` respondia
// 401 para /api/health.
app.get('/api/health', (_req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const database = states[mongoose.connection.readyState] ?? 'unknown';
  res.status(database === 'connected' ? 200 : 503).json({
    status: database === 'connected' ? 'ok' : 'degraded',
    service: 'atlascapital-node-api',
    database,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/stocks', stockRoutes);
app.use('/api/market', marketRoutes);

app.use(notFound);
app.use(errorHandler);

// ---------------------------------------------------------------------------
// MongoDB com reconexão progressiva (antes era só uma tentativa extra)
// ---------------------------------------------------------------------------
const maskedUri = config.mongoUri.replace(/\/\/[^@]*@/, '//<credenciais>@');

async function connectWithRetry(attempt = 1): Promise<void> {
  try {
    console.log(`🔗 Conectando ao MongoDB (${maskedUri}) — tentativa ${attempt}`);
    await mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 30_000,
      socketTimeoutMS: 45_000,
      connectTimeoutMS: 30_000,
    });
    console.log(`✅ MongoDB conectado (banco: ${mongoose.connection.db?.databaseName ?? 'desconhecido'})`);
  } catch (error) {
    const delay = Math.min(60_000, 2_000 * 2 ** (attempt - 1));
    console.error(`❌ Falha ao conectar ao MongoDB: ${(error as Error).message}. Nova tentativa em ${delay / 1000}s.`);
    setTimeout(() => void connectWithRetry(attempt + 1), delay);
  }
}

mongoose.connection.on('error', (err) => console.error('⚠️  Erro na conexão MongoDB:', err.message));
mongoose.connection.on('disconnected', () => console.warn('📡 MongoDB desconectado'));

// ---------------------------------------------------------------------------
// Atualização periódica de cotações (sem execuções sobrepostas)
// ---------------------------------------------------------------------------
let isRefreshing = false;
cron.schedule(config.priceRefreshCron, async () => {
  if (isRefreshing || mongoose.connection.readyState !== 1) return;
  isRefreshing = true;
  try {
    const { updated, failed } = await refreshPrices();
    console.log(`🔄 Cotações atualizadas: ${updated.length}. Sem cotação: ${failed.length ? failed.join(', ') : 'nenhuma'}.`);
  } catch (error) {
    console.error('❌ Erro na atualização automática de cotações:', error);
  } finally {
    isRefreshing = false;
  }
});

void connectWithRetry();

const server = app.listen(config.port, () => {
  console.log(`🚀 API Node rodando na porta ${config.port} (${isProduction ? 'produção' : 'desenvolvimento'})`);
  console.log(`🌐 CORS liberado para: ${config.corsOrigins.join(', ')}`);
});

async function shutdown(signal: string) {
  console.log(`\n🛑 ${signal} recebido. Encerrando...`);
  server.close();
  await mongoose.connection.close().catch(() => undefined);
  process.exit(0);
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
