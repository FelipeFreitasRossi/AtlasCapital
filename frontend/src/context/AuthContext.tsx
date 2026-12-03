// frontend/src/context/AuthContext.tsx
//
// Sessão do usuário.
// - Ao abrir o app com um token válido, o usuário salvo aparece na hora e o
//   servidor confirma em segundo plano (antes, um "fallback de 5s" dava a
//   sessão como inexistente enquanto o Render ainda acordava).
// - Token expirado ou 401 do servidor encerram a sessão com aviso.
// - Sessões perto de expirar são renovadas automaticamente.
// - Logout em uma aba vale para as outras.

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { authService } from "../services/authService";
import { ApiError, UNAUTHORIZED_EVENT, getToken } from "../lib/http";
import { isTokenExpired, msUntilExpiry } from "../lib/jwt";
import type { LoginInput, RegisterInput, User } from "../types/auth";

type AuthStatus = "checking" | "authenticated" | "anonymous";

interface AuthContextType {
  user: User | null;
  status: AuthStatus;
  isAuthenticated: boolean;
  isCheckingSession: boolean;
  /** Motivo do último encerramento automático da sessão (exibido no login). */
  sessionNotice: string | null;
  clearSessionNotice: () => void;
  login: (data: LoginInput) => Promise<User>;
  register: (data: RegisterInput) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const REFRESH_WHEN_LESS_THAN_MS = 2 * 24 * 60 * 60 * 1000; // 2 dias
const MAX_TIMEOUT_MS = 2_147_000_000; // limite do setTimeout

function initialState(): { user: User | null; status: AuthStatus } {
  const token = getToken();
  if (!token || isTokenExpired(token)) {
    if (token) authService.logout();
    return { user: null, status: "anonymous" };
  }
  const cached = authService.getCachedUser();
  return cached ? { user: cached, status: "authenticated" } : { user: null, status: "checking" };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [{ user, status }, setState] = useState(initialState);
  const [sessionNotice, setSessionNotice] = useState<string | null>(null);

  const endSession = useCallback((notice: string | null) => {
    authService.logout();
    setState({ user: null, status: "anonymous" });
    setSessionNotice(notice);
  }, []);

  // Confirma a sessão salva com o servidor ao abrir o app.
  useEffect(() => {
    const token = getToken();
    if (!token) return;

    let cancelled = false;
    (async () => {
      try {
        const remaining = msUntilExpiry(token);
        const confirmedUser =
          remaining !== null && remaining < REFRESH_WHEN_LESS_THAN_MS
            ? await authService.refreshSession()
            : await authService.fetchCurrentUser();
        if (!cancelled) setState({ user: confirmedUser, status: "authenticated" });
      } catch (error) {
        if (cancelled) return;
        if (error instanceof ApiError && error.status === 401) {
          endSession("Sua sessão expirou. Faça login novamente.");
        } else {
          // Sem conexão/servidor acordando: mantém a sessão salva; as próximas
          // requisições confirmam (ou encerram) a sessão.
          setState((prev) => (prev.user ? prev : { user: null, status: "anonymous" }));
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [endSession]);

  // 401 vindo de qualquer requisição autenticada
  useEffect(() => {
    function onUnauthorized(event: Event) {
      const detail = (event as CustomEvent<string | undefined>).detail;
      endSession(detail || "Sua sessão expirou. Faça login novamente.");
    }
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, [endSession]);

  // Encerra exatamente quando o token expira
  useEffect(() => {
    if (status !== "authenticated") return;
    const remaining = msUntilExpiry(getToken());
    if (remaining === null) return;
    const timer = window.setTimeout(
      () => endSession("Sua sessão expirou. Faça login novamente."),
      Math.min(Math.max(remaining, 0), MAX_TIMEOUT_MS),
    );
    return () => window.clearTimeout(timer);
  }, [status, user, endSession]);

  // Sincroniza logout/login entre abas
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === "atlascapital:token" && !event.newValue) {
        setState({ user: null, status: "anonymous" });
        return;
      }
      if ((event.key === "atlascapital:token" || event.key === "atlascapital:session") && event.newValue && getToken()) {
        const cached = authService.getCachedUser();
        if (cached) setState({ user: cached, status: "authenticated" });
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const login = useCallback(async (data: LoginInput) => {
    const loggedUser = await authService.login(data);
    setSessionNotice(null);
    setState({ user: loggedUser, status: "authenticated" });
    return loggedUser;
  }, []);

  const register = useCallback(async (data: RegisterInput) => {
    const newUser = await authService.register(data);
    setSessionNotice(null);
    setState({ user: newUser, status: "authenticated" });
    return newUser;
  }, []);

  const logout = useCallback(() => endSession(null), [endSession]);
  const clearSessionNotice = useCallback(() => setSessionNotice(null), []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      status,
      isAuthenticated: status === "authenticated" && user !== null,
      isCheckingSession: status === "checking",
      sessionNotice,
      clearSessionNotice,
      login,
      register,
      logout,
    }),
    [user, status, sessionNotice, clearSessionNotice, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth deve ser usado dentro de um AuthProvider");
  return context;
}
