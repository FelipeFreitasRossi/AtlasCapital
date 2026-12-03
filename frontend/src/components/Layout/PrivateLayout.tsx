// frontend/src/components/Layout/PrivateLayout.tsx

import { Outlet } from "react-router-dom";
import { AppShell } from "./AppShell";
import { usePortfolio } from "../../context/PortfolioContext";

export function PrivateLayout() {
  const { openCreateForm } = usePortfolio();
  return (
    <AppShell onAddStock={openCreateForm}>
      <Outlet />
    </AppShell>
  );
}
