// frontend/src/components/Auth/OnboardingGate.tsx
// Na primeira visita de cada usuário, mostra as boas-vindas antes do app.

import { Navigate, Outlet } from "react-router-dom";
import { useOnboarding } from "../../hooks/useOnboarding";

export function OnboardingGate() {
  const { hasSeenOnboarding } = useOnboarding();
  if (!hasSeenOnboarding) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}
