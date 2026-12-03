// frontend/src/App.tsx
// Rotas. As páginas são carregadas sob demanda (code splitting): o Recharts
// e os geradores de relatório não entram mais no carregamento inicial.

import { Suspense, lazy, useState } from "react";
import { Outlet, Route, Routes } from "react-router-dom";
import { SplashScreen } from "./components/SplashScreen/SplashScreen";
import { FullScreenLoader } from "./components/SplashScreen/FullScreenLoader";
import { ProtectedRoute } from "./components/Auth/ProtectedRoute";
import { PublicOnlyRoute } from "./components/Auth/PublicOnlyRoute";
import { OnboardingGate } from "./components/Auth/OnboardingGate";
import { PrivateLayout } from "./components/Layout/PrivateLayout";
import { PublicLayout } from "./components/Layout/PublicLayout";
import { ToastStack } from "./components/Toast/ToastStack";
import { PortfolioProvider } from "./context/PortfolioContext";
import { useAuth } from "./context/AuthContext";
import { readItem, writeItem } from "./lib/storage";

const LoginPage = lazy(() => import("./pages/Auth/LoginPage").then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import("./pages/Auth/RegisterPage").then((m) => ({ default: m.RegisterPage })));
const OnboardingPage = lazy(() => import("./pages/Auth/OnboardingPage").then((m) => ({ default: m.OnboardingPage })));
const DashboardPage = lazy(() => import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })));
const WalletPage = lazy(() => import("./pages/WalletPage").then((m) => ({ default: m.WalletPage })));
const ReportsPage = lazy(() => import("./pages/ReportsPage").then((m) => ({ default: m.ReportsPage })));
const ForecastPage = lazy(() => import("./pages/ForecastPage").then((m) => ({ default: m.ForecastPage })));
const SimulationPage = lazy(() => import("./pages/SimulationPage").then((m) => ({ default: m.SimulationPage })));
const AlertsPage = lazy(() => import("./pages/AlertsPage").then((m) => ({ default: m.AlertsPage })));
const SobrePage = lazy(() => import("./pages/Sobre/SobrePage").then((m) => ({ default: m.SobrePage })));
const DocumentacaoPage = lazy(() => import("./pages/Documentacao/DocumentacaoPage").then((m) => ({ default: m.DocumentacaoPage })));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })));

const SPLASH_SEEN_KEY = "atlascapital:splash_seen";

/** Área logada: carteira carregada uma vez e compartilhada entre as páginas. */
function PortfolioBoundary() {
  return (
    <PortfolioProvider>
      <Outlet />
    </PortfolioProvider>
  );
}

function PageSuspense() {
  return (
    <Suspense fallback={<FullScreenLoader />}>
      <Outlet />
    </Suspense>
  );
}

export default function App() {
  const { isCheckingSession } = useAuth();
  const [showSplash, setShowSplash] = useState(() => readItem(SPLASH_SEEN_KEY, "session") !== "true");

  function handleSplashFinish() {
    writeItem(SPLASH_SEEN_KEY, "true", "session");
    setShowSplash(false);
  }

  return (
    <>
      {showSplash && <SplashScreen isReady={!isCheckingSession} onFinished={handleSplashFinish} />}

      <Routes>
        <Route element={<PageSuspense />}>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/cadastro" element={<RegisterPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/onboarding" element={<OnboardingPage />} />
            <Route element={<OnboardingGate />}>
              <Route element={<PortfolioBoundary />}>
                <Route element={<PrivateLayout />}>
                  <Route index element={<DashboardPage />} />
                  <Route path="carteira" element={<WalletPage />} />
                  <Route path="previsao" element={<ForecastPage />} />
                  <Route path="simulacao" element={<SimulationPage />} />
                  <Route path="alertas" element={<AlertsPage />} />
                  <Route path="relatorios" element={<ReportsPage />} />
                </Route>
              </Route>
            </Route>
          </Route>

          <Route element={<PublicLayout />}>
            <Route path="/sobre" element={<SobrePage />} />
            <Route path="/documentacao" element={<DocumentacaoPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>

      <ToastStack />
    </>
  );
}
