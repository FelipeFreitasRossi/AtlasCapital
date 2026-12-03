// frontend/src/pages/DashboardPage.tsx

import { useState } from "react";
import { Clock, Plus, RefreshCw } from "lucide-react";
import pageStyles from "./Page.module.css";
import { PageHeader } from "../components/PageHeader/PageHeader";
import { StatsCards } from "../components/StatsCards/StatsCards";
import { ProfitBarChart } from "../components/charts/ProfitBarChart";
import { AllocationChart } from "../components/charts/AllocationChart";
import { DiversificationCard } from "../components/Diversification/DiversificationCard";
import { ExportButtons } from "../components/ExportButtons/ExportButtons";
import { Reveal } from "../components/Reveal/Reveal";
import { Button, Card, CardHeader, ErrorState, Skeleton } from "../components/ui";
import { pushToast } from "../components/Toast/toastStore";
import { usePortfolio } from "../context/PortfolioContext";
import { useAuth } from "../context/AuthContext";
import { getErrorMessage } from "../lib/http";
import { formatDateTime, formatRelativeTime } from "../lib/format";

function WelcomeCard({ onAdd }: { onAdd: () => void }) {
  return (
    <Card className={pageStyles.welcome}>
      <h2 className={pageStyles.welcomeTitle}>Vamos montar sua carteira</h2>
      <p className={pageStyles.welcomeText}>
        Adicione suas ações e o AtlasCapital acompanha as cotações, calcula o resultado de cada posição e mostra como
        seu patrimônio está distribuído.
      </p>
      <ol className={pageStyles.welcomeSteps}>
        <li className={pageStyles.welcomeStep}>
          <span className={pageStyles.stepNumber}>1</span>
          <span><strong>Cadastre uma ação</strong>Informe ticker, quantidade, preço e data.</span>
        </li>
        <li className={pageStyles.welcomeStep}>
          <span className={pageStyles.stepNumber}>2</span>
          <span><strong>Acompanhe</strong>Cotações atualizadas e gráficos de resultado.</span>
        </li>
        <li className={pageStyles.welcomeStep}>
          <span className={pageStyles.stepNumber}>3</span>
          <span><strong>Analise</strong>Simulações, projeções, alertas e relatórios.</span>
        </li>
      </ol>
      <Button variant="primary" size="lg" icon={<Plus size={18} />} onClick={onAdd}>
        Adicionar primeira ação
      </Button>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className={pageStyles.chartsGrid} aria-hidden="true">
      <Card className={pageStyles.skeletonCard}>
        <Skeleton width="40%" height={18} />
        <Skeleton height={260} radius={12} />
      </Card>
      <Card className={pageStyles.skeletonCard}>
        <Skeleton width="50%" height={18} />
        <Skeleton height={260} radius={12} />
      </Card>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { stocks, positions, totals, status, error, reload, refreshPrices, openCreateForm, lastPriceUpdate } = usePortfolio();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  const isLoading = status === "loading" || status === "idle";
  const firstName = user?.name.split(" ")[0];

  async function handleRefresh() {
    setIsRefreshing(true);
    try {
      const result = await refreshPrices();
      pushToast(result.message, result.failed.length > 0 ? "warning" : "success", "Cotações");
    } catch (err) {
      pushToast(getErrorMessage(err, "Não foi possível atualizar as cotações."), "error");
    } finally {
      setIsRefreshing(false);
    }
  }

  async function handleRetry() {
    setIsRetrying(true);
    await reload();
    setIsRetrying(false);
  }

  return (
    <div className={pageStyles.stack}>
      <PageHeader
        eyebrow={firstName ? `Olá, ${firstName}` : undefined}
        title="Dashboard"
        subtitle="Visão geral do desempenho da sua carteira."
        actions={
          <>
            {lastPriceUpdate && (
              <span className={pageStyles.headerMeta} title={`Última cotação: ${formatDateTime(lastPriceUpdate)}`}>
                <Clock size={13} aria-hidden="true" /> Cotações {formatRelativeTime(lastPriceUpdate)}
              </span>
            )}
            <Button
              icon={<RefreshCw size={16} />}
              onClick={handleRefresh}
              isLoading={isRefreshing}
              loadingText="Atualizando..."
              disabled={isLoading || stocks.length === 0}
            >
              Atualizar cotações
            </Button>
          </>
        }
      />

      {status === "error" && error ? (
        <Card>
          <ErrorState message={error} onRetry={handleRetry} isRetrying={isRetrying} />
        </Card>
      ) : (
        <>
          <StatsCards totals={totals} positionsCount={positions.length} isLoading={isLoading} />

          {isLoading ? (
            <DashboardSkeleton />
          ) : stocks.length === 0 ? (
            <Reveal>
              <WelcomeCard onAdd={openCreateForm} />
            </Reveal>
          ) : (
            <>
              <div className={pageStyles.chartsGrid}>
                <Reveal>
                  <ProfitBarChart positions={positions} />
                </Reveal>
                <Reveal delay={0.08}>
                  <AllocationChart positions={positions} />
                </Reveal>
              </div>

              <Reveal>
                <DiversificationCard stocks={stocks} />
              </Reveal>

              <Reveal>
                <Card>
                  <CardHeader title="Exportação rápida" subtitle="Baixe o relatório completo da carteira" />
                  <ExportButtons stocks={stocks} />
                </Card>
              </Reveal>
            </>
          )}
        </>
      )}
    </div>
  );
}
