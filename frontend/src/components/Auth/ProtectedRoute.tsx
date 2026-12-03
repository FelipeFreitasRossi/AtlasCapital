// frontend/src/components/Auth/ProtectedRoute.tsx
// Só deixa passar quem está autenticado. Guarda a rota pedida para devolver
// o usuário a ela depois do login.

import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { FullScreenLoader } from "../SplashScreen/FullScreenLoader";

export function ProtectedRoute() {
  const { isAuthenticated, isCheckingSession } = useAuth();
  const location = useLocation();

  if (isCheckingSession) return <FullScreenLoader label="Verificando sua sessão..." />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />;
  }

  return <Outlet />;
}
