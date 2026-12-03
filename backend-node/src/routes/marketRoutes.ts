// backend-node/src/routes/marketRoutes.ts
// Dados de mercado reais (Yahoo Finance). Exige login para a API não virar um
// proxy público de cotações.

import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { rateLimit } from '../middleware/security';
import { getHistory, getQuote } from '../services/marketService';
import { HttpError } from '../lib/httpError';
import { isValidTicker, normalizeTicker, parseHistoryRange } from '../lib/validation';

const router = Router();
router.use(authenticate);
router.use(rateLimit({ max: 120, windowMs: 60_000, message: 'Muitas consultas de mercado.' }));

function requireTicker(value: unknown): string {
  const ticker = normalizeTicker(value);
  if (!isValidTicker(ticker)) throw new HttpError(400, 'Ticker inválido.');
  return ticker;
}

/** GET /api/market/quote/:ticker — cotação atual. */
router.get('/quote/:ticker', async (req, res) => {
  const ticker = requireTicker(req.params.ticker);
  const quote = await getQuote(ticker);
  if (!quote) throw new HttpError(404, `Não encontramos cotação para ${ticker}. Confira o ticker.`);
  res.setHeader('Cache-Control', 'private, max-age=60');
  res.json(quote);
});

/** GET /api/market/history/:ticker?range=3mo|6mo|1y|2y — fechamentos diários. */
router.get('/history/:ticker', async (req, res) => {
  const ticker = requireTicker(req.params.ticker);
  const range = parseHistoryRange(req.query.range);
  const history = await getHistory(ticker, range);
  if (!history) throw new HttpError(404, `Histórico de preços indisponível para ${ticker}.`);
  res.setHeader('Cache-Control', 'private, max-age=900');
  res.json(history);
});

export default router;
