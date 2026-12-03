// frontend/src/components/Auth/PublicOnlyRoute.tsx
// Login e cadastro: quem já está logado vai direto para o app.

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { FullScreenLoader } from "../SplashScreen/FullScreenLoader";

export function PublicOnlyRoute() {
  const { isAuthenticated, isCheckingSession } = useAuth();
  const location = useLocation();

  if (isCheckingSession) return <FullScreenLoader label="Verificando sua sessão..." />;
  if (isAuthenticated) {
    const from = (location.state as { from?: string } | null)?.from;
    return <Navigate to={from && from.startsWith("/") && !from.startsWith("//") ? from : "/"} replace />;
  }
  return <Outlet />;
}
