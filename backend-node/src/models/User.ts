// backend-node/src/models/User.ts

import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    // Novos e-mails são gravados em minúsculas pelo authService. Contas antigas
    // com maiúsculas continuam encontradas pela busca sem distinção de caixa.
    email: { type: String, required: true, unique: true, trim: true },
    // select: false — o hash nunca sai em consultas, a não ser que seja pedido.
    password: { type: String, required: true, select: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret: Record<string, unknown>) {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        return ret;
      },
    },
  },
);

export default mongoose.model<IUser>('User', UserSchema);
