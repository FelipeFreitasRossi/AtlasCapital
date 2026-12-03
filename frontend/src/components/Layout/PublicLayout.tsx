// frontend/src/components/Layout/PublicLayout.tsx
// Páginas abertas (Sobre, Documentação). Mostra o menu completo e o usuário
// quando há sessão; para visitantes, só as páginas públicas + Entrar/Criar conta.

import { Outlet } from "react-router-dom";
import { AppShell } from "./AppShell";

export function PublicLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
