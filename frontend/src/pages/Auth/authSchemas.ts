// frontend/src/pages/Auth/authSchemas.ts
// Mesmas regras do backend (backend-node/src/lib/validation.ts).

import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(1, "Informe seu e-mail.")
  .max(254, "E-mail muito longo.")
  .regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, "Informe um e-mail válido.");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Informe sua senha."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const PASSWORD_MIN = 8;

export const registerSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Informe seu nome (mínimo de 2 caracteres).")
      .max(80, "O nome deve ter no máximo 80 caracteres."),
    email,
    password: z
      .string()
      .min(PASSWORD_MIN, `A senha deve ter pelo menos ${PASSWORD_MIN} caracteres.`)
      .refine((value) => new TextEncoder().encode(value).length <= 72, "A senha é longa demais (máximo de 72 bytes).")
      .refine((value) => /[A-Za-zÀ-ÿ]/.test(value) && /\d/.test(value), "A senha deve conter letras e números."),
    confirmPassword: z.string().min(1, "Confirme sua senha."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não coincidem.",
    path: ["confirmPassword"],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

/** Força da senha de 0 a 4, só para orientar o usuário. */
export function passwordStrength(password: string): { score: number; label: string } {
  let score = 0;
  if (password.length >= PASSWORD_MIN) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  const labels = ["Muito fraca", "Fraca", "Razoável", "Boa", "Forte"];
  return { score, label: labels[score] };
}
