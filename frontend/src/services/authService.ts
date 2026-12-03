// frontend/src/services/authService.ts

import { API_BASE_URL } from "./apiConfig";
import { clearToken, request, setToken } from "../lib/http";
import { readJson, removeItem, writeItem } from "../lib/storage";
import type { AuthResponse, LoginInput, RegisterInput, User } from "../types/auth";

const SESSION_KEY = "atlascapital:session";

function persistSession({ user, token }: AuthResponse): User {
  setToken(token);
  writeItem(SESSION_KEY, JSON.stringify(user));
  return user;
}

function isUser(value: unknown): value is User {
  const user = value as User | null;
  return Boolean(user && typeof user.id === "string" && typeof user.name === "string" && typeof user.email === "string");
}

export const authService = {
  async login(data: LoginInput): Promise<User> {
    const result = await request<AuthResponse>(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      body: { email: data.email.trim().toLowerCase(), password: data.password },
      errorMessage: "Não foi possível entrar. Tente novamente.",
    });
    return persistSession(result);
  },

  async register(data: RegisterInput): Promise<User> {
    const result = await request<AuthResponse>(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      body: { name: data.name.trim(), email: data.email.trim().toLowerCase(), password: data.password },
      errorMessage: "Não foi possível criar a conta. Tente novamente.",
    });
    return persistSession(result);
  },

  /** Confirma a sessão com o servidor. Lança ApiError (401 = sessão inválida; 0 = sem conexão). */
  async fetchCurrentUser(): Promise<User> {
    const user = await request<User>(`${API_BASE_URL}/auth/me`, { auth: true, timeoutMs: 70_000 });
    writeItem(SESSION_KEY, JSON.stringify(user));
    return user;
  },

  async refreshSession(): Promise<User> {
    const result = await request<AuthResponse>(`${API_BASE_URL}/auth/refresh`, { method: "POST", auth: true });
    return persistSession(result);
  },

  /** Usuário salvo da última sessão (exibido enquanto o servidor confirma). */
  getCachedUser(): User | null {
    const cached = readJson<unknown>(SESSION_KEY);
    return isUser(cached) ? cached : null;
  },

  logout(): void {
    clearToken();
    removeItem(SESSION_KEY);
  },
};
