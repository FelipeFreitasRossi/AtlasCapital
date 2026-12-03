// frontend/src/pages/NotFoundPage.tsx
// Antes, uma rota inexistente mostrava uma tela em branco.

import { Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, EmptyState } from "../components/ui";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

export function NotFoundPage() {
  useDocumentTitle("Página não encontrada");
  return (
    <Card>
      <EmptyState
        icon={<Compass size={22} />}
        title="Página não encontrada"
        description="O endereço acessado não existe ou foi movido."
        action={<Link to="/">Voltar para o início</Link>}
      />
    </Card>
  );
}
