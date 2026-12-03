// backend-node/src/routes/stockRoutes.ts
// Montado em /api/stocks. Todas as rotas exigem autenticação e só enxergam as
// ações do próprio usuário (userId vem do token, nunca do corpo).

import { Router } from 'express';
import Stock from '../models/Stock';
import { getQuote, refreshPrices } from '../services/marketService';
import { authenticate } from '../middleware/auth';
import { noStore } from '../middleware/security';
import { badRequest, HttpError } from '../lib/httpError';
import { isValidObjectId, validateStockPayload } from '../lib/validation';
import type { StockPayload } from '../lib/validation';

const router = Router();
router.use(authenticate, noStore);

const MAX_STOCKS_PER_USER = 500;

function requireStockId(id: unknown): string {
  if (!isValidObjectId(id)) throw new HttpError(404, 'Ação não encontrada.');
  return id;
}

router.get('/', async (req, res) => {
  const stocks = await Stock.find({ userId: req.userId }).sort({ createdAt: -1 });
  res.json(stocks);
});

router.post('/', async (req, res) => {
  const parsed = validateStockPayload(req.body, { partial: false });
  if (!parsed.ok) throw badRequest('Revise os dados da ação.', parsed.errors);
  const data = parsed.value as StockPayload;

  const count = await Stock.countDocuments({ userId: req.userId });
  if (count >= MAX_STOCKS_PER_USER) {
    throw new HttpError(422, `Limite de ${MAX_STOCKS_PER_USER} lançamentos por carteira atingido.`);
  }

  const quote = await getQuote(data.ticker);
  const fallbackPrice = data.currentPrice ?? data.buyPrice;

  const stock = await Stock.create({
    ticker: data.ticker,
    name: quote?.name ?? data.name ?? data.ticker,
    quantity: data.quantity,
    buyPrice: data.buyPrice,
    currentPrice: quote?.currentPrice ?? fallbackPrice,
    previousClose: quote?.previousClose,
    changePercent: quote?.changePercent,
    priceSource: quote ? 'market' : 'manual',
    purchaseDate: data.purchaseDate,
    lastUpdated: new Date(),
    userId: req.userId,
  });

  res.status(201).json(stock);
});

// Declarada antes de "/:id" por clareza (métodos diferentes, mas evita ambiguidade).
router.post('/refresh', async (req, res) => {
  const { updated, failed } = await refreshPrices(req.userId);
  res.json({
    updated,
    failed,
    message:
      failed.length === 0
        ? `${updated.length} ativo(s) atualizado(s).`
        : `${updated.length} ativo(s) atualizado(s); sem cotação para: ${failed.join(', ')}.`,
  });
});

router.put('/:id', async (req, res) => {
  const id = requireStockId(req.params.id);
  const parsed = validateStockPayload(req.body, { partial: true });
  if (!parsed.ok) throw badRequest('Revise os dados da ação.', parsed.errors);
  const data = parsed.value;

  const stock = await Stock.findOne({ _id: id, userId: req.userId });
  if (!stock) throw new HttpError(404, 'Ação não encontrada.');

  const tickerChanged = data.ticker !== undefined && data.ticker !== stock.ticker;
  if (data.ticker) stock.ticker = data.ticker;
  if (data.name) stock.name = data.name;
  if (data.quantity !== undefined) stock.quantity = data.quantity;
  if (data.buyPrice !== undefined) stock.buyPrice = data.buyPrice;
  if (data.purchaseDate) stock.purchaseDate = data.purchaseDate;

  const quote = await getQuote(stock.ticker);
  if (quote) {
    stock.currentPrice = quote.currentPrice;
    stock.previousClose = quote.previousClose;
    stock.changePercent = quote.changePercent;
    stock.priceSource = 'market';
    if (tickerChanged || !data.name) stock.name = quote.name;
  } else if (data.currentPrice !== undefined) {
    // Sem cotação online: respeita o preço informado pelo usuário em vez de ignorá-lo.
    stock.currentPrice = data.currentPrice;
    stock.previousClose = undefined;
    stock.changePercent = undefined;
    stock.priceSource = 'manual';
  }
  stock.lastUpdated = new Date();

  await stock.save();
  res.json(stock);
});

router.delete('/:id', async (req, res) => {
  const id = requireStockId(req.params.id);
  const deleted = await Stock.findOneAndDelete({ _id: id, userId: req.userId });
  if (!deleted) throw new HttpError(404, 'Ação não encontrada.');
  res.status(204).send();
});

export default router;
