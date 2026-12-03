// frontend/src/components/Diversification/DiversificationCard.tsx
// Concentração por setor (backend Python). Não refaz a chamada a cada
// atualização silenciosa da carteira: só quando a composição muda.

import { useEffect, useMemo, useState } from "react";
import { Lightbulb, Layers } from "lucide-react";
import { getDiversification } from "../../services/aiService";
import { getErrorMessage } from "../../lib/http";
import { formatCurrency, formatPercent } from "../../lib/format";
import type { DiversificationResponse } from "../../types/aiFeatures";
import type { StockWithMetrics } from "../../types/stock";
import { Card, CardHeader, EmptyState, ErrorState, LoadingBlock, cx } from "../ui";
import { useInView } from "../../hooks/useInView";
import styles from "./DiversificationCard.module.css";

const RISK_LABEL = { baixo: "Risco baixo", médio: "Risco médio", alto: "Risco alto" } as const;

export function DiversificationCard({ stocks }: { stocks: StockWithMetrics[] }) {
  const [data, setData] = useState<DiversificationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { ref, inView } = useInView<HTMLDivElement>();

  // Assinatura da composição: evita requisições quando nada relevante mudou.
  const signature = useMemo(
    () => stocks.map((s) => `${s.ticker}:${s.quantity}:${s.currentPrice}`).sort().join("|"),
    [stocks],
  );

  useEffect(() => {
    if (stocks.length === 0) {
      setData(null);
      setError(null);
      return;
    }
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    getDiversification(stocks, controller.signal)
      .then(setData)
      .catch((err) => {
        if (!controller.signal.aborted) setError(getErrorMessage(err, "Não foi possível analisar a diversificação."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature, attempt]);

  return (
    <Card>
      <CardHeader
        icon={<Layers size={18} />}
        title="Diversificação por setor"
        subtitle="Quanto do patrimônio está em cada setor da economia"
        actions={
          data && stocks.length > 0 && (
            <span className={cx(styles.riskBadge, styles[`risk_${data.concentrationRisk === "médio" ? "medio" : data.concentrationRisk}`])}>
              {RISK_LABEL[data.concentrationRisk]}
            </span>
          )
        }
      />

      {stocks.length === 0 ? (
        <EmptyState compact title="Nada para analisar ainda" description="Cadastre ações para receber a análise de diversificação." />
      ) : error ? (
        <ErrorState compact message={error} onRetry={() => setAttempt((n) => n + 1)} isRetrying={isLoading} />
      ) : !data ? (
        <LoadingBlock label="Analisando sua carteira..." lines={4} />
      ) : (
        <div ref={ref} className={cx(styles.content, isLoading && styles.refreshing)}>
          <ul className={styles.bars}>
            {data.sectorBreakdown.map((item, index) => (
              <li className={styles.barRow} key={item.sector}>
                <div className={styles.barHeader}>
                  <span className={cx(styles.barLabel, item.sector === "Não classificado" && styles.muted)}>{item.sector}</span>
                  <span className={styles.barValue}>
                    {formatPercent(item.percent, { signed: false })}
                    <span className={styles.barMoney}>{formatCurrency(item.value)}</span>
                  </span>
                </div>
                <div className={styles.barTrack} role="presentation">
                  <div
                    className={cx(styles.barFill, item.sector === "Não classificado" && styles.barFillMuted)}
                    style={{ transform: `scaleX(${inView ? item.percent / 100 : 0})`, transitionDelay: `${index * 60}ms` }}
                  />
                </div>
              </li>
            ))}
          </ul>

          <ul className={styles.suggestions}>
            {data.suggestions.map((suggestion) => (
              <li className={styles.suggestion} key={suggestion}>
                <Lightbulb size={15} className={styles.suggestionIcon} aria-hidden="true" />
                <span>{suggestion}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
