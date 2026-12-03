// backend-node/src/models/Stock.ts

import mongoose, { Schema, Document } from 'mongoose';

export interface IStock extends Document {
  ticker: string;
  name: string;
  quantity: number;
  buyPrice: number;
  currentPrice: number;
  purchaseDate: string; // AAAA-MM-DD
  userId: string;
  lastUpdated: Date;
  previousClose?: number;
  /** Variação do dia em FRAÇÃO (0.0123 = +1,23%), mantida assim por compatibilidade. */
  changePercent?: number;
  /** "market" quando o preço veio da cotação online, "manual" quando foi digitado. */
  priceSource?: 'market' | 'manual';
  createdAt: Date;
  updatedAt: Date;
}

const StockSchema = new Schema<IStock>(
  {
    ticker: { type: String, required: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 0.000001 },
    buyPrice: { type: Number, required: true, min: 0.01 },
    currentPrice: { type: Number, required: true, min: 0.01 },
    purchaseDate: { type: String, required: true },
    userId: { type: String, required: true, index: true },
    lastUpdated: { type: Date, default: Date.now },
    previousClose: { type: Number },
    changePercent: { type: Number },
    priceSource: { type: String, enum: ['market', 'manual'] },
  },
  {
    timestamps: true,
    toJSON: {
      // O frontend sempre usou `stock.id`, mas o Mongoose serializa `_id`.
      // Sem este transform, editar/apagar chamava /stocks/undefined e a
      // edição acabava criando uma ação duplicada.
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.userId;
        return ret;
      },
    },
  },
);

StockSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model<IStock>('Stock', StockSchema);
