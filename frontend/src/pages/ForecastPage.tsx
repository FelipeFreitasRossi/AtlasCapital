// frontend/src/pages/ForecastPage.tsx
//
// Projeção estatística sobre FECHAMENTOS REAIS (Yahoo Finance via API Node).
// Antes, a API Python inventava 90 dias de preços passados (passeio
// aleatório) e o gráfico os exibia como se fossem históricos.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Info, LineChart, Minus, RefreshCw, TrendingDown, TrendingUp } from "lucide-react";
import pageStyles from "./Page.module.css";
import styles from "./ForecastPage.module.css";
import { PageHeader } from "../components/PageHeader/PageHeader";
import { Reveal } from "../components/Reveal/Reveal";
import { ForecastChart } from "../components/charts/ForecastChart";
import { Button, Card, CardHeader, EmptyState, ErrorState, Field, SegmentedControl, SelectModal, Skeleton, cx } from "../components/ui";
import { usePortfolio } from "../context/PortfolioContext";
import { marketService } from "../services/stockService";
import { getForecast } from "../services/aiService";
import { getErrorMessage } from "../lib/http";
import { formatCurrency, formatDateTime, formatIsoDay, formatPercent } from "../lib/format";
import type { ForecastResponse, HorizonDays, Trend } from "../types/aiFeatures";

const TREND: Record<Trend, { label: string; icon: typeof TrendingUp; className: string }> = {
  alta: { label: "Tendência de alta", icon: TrendingUp, className: styles.trendUp },
  queda: { label: "Tendência de queda", icon: TrendingDown, className: styles.trendDown },
  estável: { label: "Tendência estável", icon: Minus, className: styles.trendFlat },
};

type Phase = "idle" | "history" | "forecast" | "done" | "error";

export function ForecastPage() {
  const { positions, status: portfolioStatus } = usePortfolio();
  const [ticker, setTicker] = useState("");
  const [horizonDays, setHorizonDays] = useState<HorizonDays>(30);
  const [result, setResult] = useState<ForecastResponse | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const options = useMemo(
    () =>
      [...positions]
        .sort((a, b) => a.ticker.localeCompare(b.ticker))
        .map((p) => ({ value: p.ticker, label: p.ticker, description: p.name, meta: formatCurrency(p.currentPrice) })),
    [positions],
  );

  // Seleciona o primeiro ativo assim que a carteira carrega
  useEffect(() => {
    if (!ticker && options.length > 0) setTicker(options[0].value);
    if (ticker && options.length > 0 && !options.some((o) => o.value === ticker)) setTicker(options[0].value);
  }, [options, ticker]);

  const run = useCallback(async (selectedTicker: string, horizon: HorizonDays) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setError(null);
    setPhase("history");
    try {
      const history = await marketService.getHistory(selectedTicker, "6mo", controller.signal);
      if (controller.signal.aborted) return;
      setPhase("forecast");
      const response = await getForecast(
        selectedTicker,
        horizon,
        history.points.map((point) => ({ date: point.date, price: point.close })),
        controller.signal,
      );
      if (controller.signal.aborted) return;
      setResult(response);
      setPhase("done");
    } catch (err) {
      if (controller.signal.aborted) return;
      setResult(null);
      setError(getErrorMessage(err, "Não foi possível gerar a projeção."));
      setPhase("error");
    }
  }, []);

  // Gera automaticamente ao escolher ativo/horizonte
  useEffect(() => {
    if (ticker) void run(ticker, horizonDays);
  }, [ticker, horizonDays, run]);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const isWorking = phase === "history" || phase === "forecast";
  const trend = result ? TREND[result.trend] : null;
  const portfolioLoading = portfolioStatus === "loading" || portfolioStatus === "idle";

  return (
    <div className={pageStyles.stack}>
      <PageHeader title="Previsão" subtitle="Projeção estatística de preço a partir dos fechamentos reais dos últimos meses." />

      {portfolioLoading ? (
        <Card><Skeleton height={320} radius={12} /></Card>
      ) : positions.length === 0 ? (
        <Card>
          <EmptyState icon={<LineChart size={22} />} title="Nenhum ativo para projetar" description="Cadastre ações na sua carteira para gerar uma projeção de preço." />
        </Card>
      ) : (
        <>
          <Reveal>
            <Card className={styles.controls} as="div">
              <Field id="forecast-asset" label="Ativo">
                <SelectModal
                  id="forecast-asset"
                  value={ticker}
                  options={options}
                  onChange={setTicker}
                  modalTitle="Escolha o ativo"
                  searchPlaceholder="Buscar por ticker ou empresa"
                />
              </Field>
              <div className={styles.horizon}>
                <span className={styles.controlLabel} id="forecast-horizon-label">Horizonte</span>
                <SegmentedControl
                  label="Horizonte da projeção"
                  value={horizonDays}
                  onChange={setHorizonDays}
                  options={[
                    { value: 7, label: "7 dias" },
                    { value: 30, label: "30 dias" },
                    { value: 90, label: "90 dias" },
                  ]}
                  fullWidth
                />
              </div>
              <Button
                className={styles.runButton}
                icon={<RefreshCw size={16} />}
                onClick={() => ticker && void run(ticker, horizonDays)}
                isLoading={isWorking}
                loadingText={phase === "history" ? "Buscando histórico..." : "Calculando..."}
                disabled={!ticker}
              >
                Recalcular
              </Button>
            </Card>
          </Reveal>

          <Reveal delay={0.05}>
            <Card aria-busy={isWorking}>
              {phase === "error" && error ? (
                <ErrorState title="Projeção indisponível" message={error} onRetry={() => void run(ticker, horizonDays)} />
              ) : !result ? (
                <div className={styles.loading}>
                  <Skeleton width="45%" height={18} />
                  <Skeleton height={300} radius={12} />
                  <span className="visually-hidden" role="status">Gerando projeção...</span>
                </div>
              ) : (
                <div className={cx(styles.result, isWorking && styles.stale)}>
                  <CardHeader
                    icon={<LineChart size={18} />}
                    title={`${result.ticker} · próximos ${result.horizonDays} dias`}
                    subtitle={`Último fechamento em ${formatIsoDay(result.stats.lastDate)} · gerado em ${formatDateTime(result.generatedAt)}`}
                    actions={
                      trend && (
                        <span className={cx(styles.trendBadge, trend.className)}>
                          <trend.icon size={14} aria-hidden="true" /> {trend.label}
                        </span>
                      )
                    }
                  />

                  <dl className={styles.stats}>
                    <div>
                      <dt>Último fechamento</dt>
                      <dd>{formatCurrency(result.stats.lastClose)}</dd>
                    </div>
                    <div>
                      <dt>Projeção ao fim do período</dt>
                      <dd>{formatCurrency(result.stats.finalPredicted)}</dd>
                    </div>
                    <div>
                      <dt>Variação projetada</dt>
                      <dd className={result.stats.changePercent >= 0 ? "positive" : "negative"}>{formatPercent(result.stats.changePercent)}</dd>
                    </div>
                    <div>
                      <dt title="Quanto a reta explica a variação recente (0 a 1)">Aderência (R²)</dt>
                      <dd>{result.stats.rSquared.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}</dd>
                    </div>
                  </dl>

                  <ForecastChart forecast={result} />

                  <p className={cx(pageStyles.note, styles.note)}>
                    <Info size={14} aria-hidden="true" />
                    <span>
                      {result.method}. Fonte dos preços: Yahoo Finance. A faixa dourada mostra onde o preço deve ficar
                      com ~95% de confiança <em>se</em> a tendência recente continuar
                      {result.stats.rSquared < 0.3 ? " — com R² baixo, a reta explica pouco do movimento e a projeção é pouco confiável" : ""}.
                      Projeção estatística ilustrativa, não é recomendação de investimento.
                    </span>
                  </p>
                </div>
              )}
            </Card>
          </Reveal>
        </>
      )}
    </div>
  );
}
