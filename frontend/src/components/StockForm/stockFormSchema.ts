// frontend/src/components/StockForm/stockFormSchema.ts
// Validação do formulário de ação. Os números ficam como texto (o usuário
// pode digitar "35,50") e são convertidos só no envio. Antes, campos vazios
// viravam NaN e o Zod mostrava mensagens em inglês.

import { z } from "zod";
import { parseDecimal, todayIso } from "../../lib/format";

const positiveDecimal = (message: string) =>
  z.string().trim().refine((value) => {
    const parsed = parseDecimal(value);
    return Number.isFinite(parsed) && parsed > 0;
  }, message);

export const stockFormSchema = z.object({
  ticker: z
    .string()
    .trim()
    .min(1, "Informe o ticker.")
    .max(12, "O ticker deve ter no máximo 12 caracteres.")
    .regex(/^[A-Za-z0-9][A-Za-z0-9.\-]*$/, "Use apenas letras e números (ex.: PETR4)."),
  name: z.string().trim().max(120, "Nome muito longo."),
  quantity: positiveDecimal("Informe uma quantidade maior que zero."),
  buyPrice: positiveDecimal("Informe um preço de compra maior que zero."),
  currentPrice: z
    .string()
    .trim()
    .refine((value) => {
      if (value === "") return true;
      const parsed = parseDecimal(value);
      return Number.isFinite(parsed) && parsed > 0;
    }, "Informe um preço válido ou deixe em branco."),
  purchaseDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data da compra.")
    .refine((value) => value <= todayIso(), "A data da compra não pode estar no futuro."),
});

export type StockFormValues = z.infer<typeof stockFormSchema>;
