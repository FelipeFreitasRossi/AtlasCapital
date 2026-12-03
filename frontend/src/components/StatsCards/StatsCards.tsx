// frontend/src/components/StatsCards/StatsCards.tsx
// Indicadores principais. Os números animam do valor anterior ao novo
// quando a carteira é atualizada.

import type { ReactNode } from "react";
import { Activity, PiggyBank, TrendingDown, TrendingUp, Wallet } from "lucide-react";
import { useCountUp } from "../../hooks/useCountUp";
import { formatCurrency, formatPercent, formatSignedCurrency } from "../../lib/format";
import type { PortfolioTotals } from "../../lib/portfolio";
import { Skeleton, cx } from "../ui";
import styles from "./StatsCards.module.css";

interface StatsCardsProps {
  totals: PortfolioTotals;
  positionsCount: number;
  isLoading?: boolean;
}

interface StatProps {
  icon: ReactNode;
  label: string;
  value: number;
  format: (value: number) => string;
  hint: ReactNode;
  tone?: "positive" | "negative" | "neutral";
  index: number;
  isLoading?: boolean;
}

function Stat({ icon, label, value, format, hint, tone = "neutral", index, isLoading }: StatProps) {
  const animated = useCountUp(value);
  return (
    <article className={styles.card} style={{ animationDelay: `${index * 70}ms` }}>
      <div className={styles.top}>
        <span className={styles.label}>{label}</span>
        <span className={cx(styles.iconBadge, tone !== "neutral" && styles[tone])} aria-hidden="true">
          {icon}
        </span>
      </div>
      {isLoading ? (
        <>
          <Skeleton height={28} width="70%" className={styles.skeletonValue} />
          <Skeleton height={12} width="45%" />
        </>
      ) : (
        <>
          <p className={cx(styles.value, tone !== "neutral" && styles[tone])} aria-label={`${label}: ${format(value)}`}>
            {format(animated)}
          </p>
          <p className={cx(styles.hint, tone !== "neutral" && styles[tone])}>{hint}</p>
        </>
      )}
    </article>
  );
}

export function StatsCards({ totals, positionsCount, isLoading = false }: StatsCardsProps) {
  const resultTone = totals.profitLoss > 0 ? "positive" : totals.profitLoss < 0 ? "negative" : "neutral";
  const dayTone = totals.dayChange === null || totals.dayChange === 0 ? "neutral" : totals.dayChange > 0 ? "positive" : "negative";
  const dayPercent =
    totals.dayChange !== null && totals.currentValue - totals.dayChange > 0
      ? (totals.dayChange / (totals.currentValue - totals.dayChange)) * 100
      : 0;

  return (
    <div className={styles.grid}>
      <Stat
        index={0}
        isLoading={isLoading}
        icon={<Wallet size={18} />}
        label="Patrimônio atual"
        value={totals.currentValue}
        format={formatCurrency}
        hint={`${positionsCount} ${positionsCount === 1 ? "ativo" : "ativos"} na carteira`}
      />
      <Stat
        index={1}
        isLoading={isLoading}
        icon={<PiggyBank size={18} />}
        label="Valor investido"
        value={totals.investedValue}
        format={formatCurrency}
        hint="Soma dos preços de compra"
      />
      <Stat
        index={2}
        isLoading={isLoading}
        icon={resultTone === "negative" ? <TrendingDown size={18} /> : <TrendingUp size={18} />}
        label="Resultado"
        value={totals.profitLoss}
        format={formatSignedCurrency}
        hint={`${formatPercent(totals.profitLossPercent)} sobre o investido`}
        tone={resultTone}
      />
      <Stat
        index={3}
        isLoading={isLoading}
        icon={<Activity size={18} />}
        label="Variação do dia"
        value={totals.dayChange ?? 0}
        format={totals.dayChange === null ? () => "—" : formatSignedCurrency}
        hint={totals.dayChange === null ? "Disponível após atualizar as cotações" : `${formatPercent(dayPercent)} desde o último fechamento`}
        tone={dayTone}
      />
    </div>
  );
}
