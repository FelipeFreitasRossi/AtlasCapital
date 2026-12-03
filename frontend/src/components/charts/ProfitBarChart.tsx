// frontend/src/components/charts/ProfitBarChart.tsx
// Resultado por ativo (posições consolidadas por ticker), em R$ ou %.

import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipProps } from "recharts";
import { BarChart as BarChartIcon } from "lucide-react";
import { Card, CardHeader, EmptyState, SegmentedControl } from "../ui";
import { ChartTooltipBox } from "./ChartTooltip";
import { AXIS_TICK, CHART } from "./chartTheme";
import { useInView } from "../../hooks/useInView";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { formatCompactCurrency, formatCurrency, formatNumber, formatPercent } from "../../lib/format";
import type { Position } from "../../lib/portfolio";
import styles from "./charts.module.css";

type Metric = "value" | "percent";

interface Row extends Position {
  metric: number;
}

function ProfitTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload as Row;
  const tone = row.profitLoss >= 0 ? "positive" : "negative";
  return (
    <ChartTooltipBox
      title={`${row.ticker} · ${row.name}`}
      rows={[
        { label: "Quantidade", value: formatNumber(row.quantity) },
        { label: "Preço médio", value: formatCurrency(row.averagePrice) },
        { label: "Preço atual", value: formatCurrency(row.currentPrice) },
        { label: "Investido", value: formatCurrency(row.investedValue) },
        { label: "Valor atual", value: formatCurrency(row.currentValue) },
        { label: "Resultado", value: `${formatCurrency(row.profitLoss)} (${formatPercent(row.profitLossPercent)})`, tone },
      ]}
    />
  );
}

export function ProfitBarChart({ positions }: { positions: Position[] }) {
  const [metric, setMetric] = useState<Metric>("value");
  const { ref, inView } = useInView<HTMLDivElement>();
  const isCompact = useMediaQuery("(max-width: 640px)");
  const reducedMotion = useReducedMotion();

  const data = useMemo<Row[]>(
    () =>
      positions
        .map((p) => ({ ...p, metric: metric === "value" ? p.profitLoss : p.profitLossPercent }))
        .sort((a, b) => b.metric - a.metric),
    [positions, metric],
  );

  const formatTick = (value: number) => (metric === "value" ? formatCompactCurrency(value) : formatPercent(value));
  // No celular as barras ficam horizontais (rótulos legíveis); altura acompanha a quantidade.
  const horizontal = isCompact || data.length > 10;
  const height = horizontal ? Math.max(220, data.length * 34 + 40) : 320;

  return (
    <Card>
      <CardHeader
        icon={<BarChartIcon size={18} />}
        title="Resultado por ativo"
        subtitle="Lucro ou prejuízo de cada posição (lançamentos do mesmo ticker somados)"
        actions={
          positions.length > 0 && (
            <SegmentedControl
              label="Unidade do gráfico"
              size="sm"
              value={metric}
              onChange={setMetric}
              options={[
                { value: "value", label: "R$" },
                { value: "percent", label: "%" },
              ]}
            />
          )
        }
      />

      {positions.length === 0 ? (
        <EmptyState compact title="Sem dados para o gráfico" description="Cadastre sua primeira ação para acompanhar o resultado de cada ativo." />
      ) : (
        <div ref={ref} className={styles.chartArea} style={{ height }} role="img" aria-label={`Gráfico de barras com o resultado de ${data.length} ativos`}>
          {inView && (
            <ResponsiveContainer width="100%" height="100%">
              {horizontal ? (
                <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, left: 4, bottom: 4 }}>
                  <CartesianGrid stroke={CHART.grid} horizontal={false} />
                  <XAxis type="number" tick={AXIS_TICK} tickFormatter={formatTick} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="ticker" width={64} tick={{ ...AXIS_TICK, fill: "#c9d2df" }} axisLine={false} tickLine={false} />
                  <ReferenceLine x={0} stroke={CHART.axisLine} />
                  <Tooltip content={<ProfitTooltip />} cursor={{ fill: CHART.cursor }} />
                  <Bar dataKey="metric" radius={[0, 6, 6, 0]} maxBarSize={22} isAnimationActive={!reducedMotion} animationDuration={800}>
                    {data.map((row) => (
                      <Cell key={row.ticker} fill={row.metric >= 0 ? CHART.positive : CHART.negative} />
                    ))}
                  </Bar>
                </BarChart>
              ) : (
                <BarChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
                  <CartesianGrid stroke={CHART.grid} vertical={false} />
                  <XAxis dataKey="ticker" tick={{ ...AXIS_TICK, fill: "#c9d2df" }} axisLine={{ stroke: CHART.axisLine }} tickLine={false} interval={0} />
                  <YAxis tick={AXIS_TICK} tickFormatter={formatTick} axisLine={false} tickLine={false} width={76} />
                  <ReferenceLine y={0} stroke={CHART.axisLine} />
                  <Tooltip content={<ProfitTooltip />} cursor={{ fill: CHART.cursor }} />
                  <Bar dataKey="metric" radius={[6, 6, 0, 0]} maxBarSize={56} isAnimationActive={!reducedMotion} animationDuration={800}>
                    {data.map((row) => (
                      <Cell key={row.ticker} fill={row.metric >= 0 ? CHART.positive : CHART.negative} />
                    ))}
                  </Bar>
                </BarChart>
              )}
            </ResponsiveContainer>
          )}
        </div>
      )}
    </Card>
  );
}
