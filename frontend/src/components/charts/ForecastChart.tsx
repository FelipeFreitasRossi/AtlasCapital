// frontend/src/components/charts/ForecastChart.tsx
// Fechamentos reais + projeção linear com intervalo de predição.

import { useMemo } from "react";
import { Area, CartesianGrid, ComposedChart, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { TooltipProps } from "recharts";
import { ChartTooltipBox } from "./ChartTooltip";
import type { TooltipRow } from "./ChartTooltip";
import { AXIS_TICK, CHART } from "./chartTheme";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { formatCompactCurrency, formatCurrency, formatIsoDay, formatShortDay } from "../../lib/format";
import type { ForecastResponse } from "../../types/aiFeatures";
import styles from "./charts.module.css";

interface Row {
  date: string;
  price?: number;
  predicted?: number;
  band?: [number, number];
}

export function buildForecastRows(forecast: ForecastResponse): Row[] {
  const history: Row[] = forecast.historical.map((p) => ({ date: p.date, price: p.price }));
  const future: Row[] = forecast.forecast.map((p) => ({
    date: p.date,
    predicted: p.predictedPrice,
    band: [p.lowerBound, p.upperBound],
  }));
  // Liga a linha prevista ao último fechamento real (sem "buraco" no gráfico)
  const last = history[history.length - 1];
  if (last?.price !== undefined) {
    last.predicted = last.price;
    last.band = [last.price, last.price];
  }
  return [...history, ...future];
}

function ForecastTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload as Row;
  const rows: TooltipRow[] = [];
  if (row.price !== undefined) rows.push({ label: "Fechamento", value: formatCurrency(row.price), color: CHART.cyan });
  if (row.predicted !== undefined && row.price === undefined) {
    rows.push({ label: "Projeção", value: formatCurrency(row.predicted), color: CHART.gold });
    if (row.band) rows.push({ label: "Faixa (~95%)", value: `${formatCurrency(row.band[0])} – ${formatCurrency(row.band[1])}` });
  }
  return <ChartTooltipBox title={formatIsoDay(String(label))} rows={rows} />;
}

export function ForecastChart({ forecast }: { forecast: ForecastResponse }) {
  const rows = useMemo(() => buildForecastRows(forecast), [forecast]);
  const reducedMotion = useReducedMotion();
  const lastHistoryDate = forecast.historical[forecast.historical.length - 1]?.date;

  return (
    <>
      <div className={styles.chartArea} style={{ height: 340 }} role="img" aria-label={`Fechamentos de ${forecast.ticker} e projeção para ${forecast.horizonDays} dias`}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={rows} margin={{ top: 8, right: 8, left: 4, bottom: 4 }}>
            <defs>
              <linearGradient id="historyFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={CHART.cyan} stopOpacity={0.18} />
                <stop offset="100%" stopColor={CHART.cyan} stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke={CHART.grid} vertical={false} />
            <XAxis dataKey="date" tickFormatter={formatShortDay} tick={AXIS_TICK} axisLine={{ stroke: CHART.axisLine }} tickLine={false} minTickGap={28} />
            <YAxis
              tick={AXIS_TICK}
              tickFormatter={(v: number) => formatCompactCurrency(v)}
              axisLine={false}
              tickLine={false}
              width={72}
              domain={[(min: number) => Math.max(0, min * 0.97), (max: number) => max * 1.03]}
              allowDataOverflow={false}
            />
            <Tooltip content={<ForecastTooltip />} cursor={{ stroke: CHART.axisLine }} />
            {lastHistoryDate && <ReferenceLine x={lastHistoryDate} stroke="rgba(232, 200, 116, 0.35)" strokeDasharray="3 4" />}
            <Area dataKey="band" stroke="none" fill={CHART.band} isAnimationActive={!reducedMotion} connectNulls={false} />
            <Area dataKey="price" stroke="none" fill="url(#historyFill)" isAnimationActive={!reducedMotion} />
            <Line dataKey="price" stroke={CHART.cyan} strokeWidth={2} dot={false} isAnimationActive={!reducedMotion} animationDuration={900} />
            <Line
              dataKey="predicted"
              stroke={CHART.gold}
              strokeWidth={2}
              strokeDasharray="6 4"
              dot={false}
              isAnimationActive={!reducedMotion}
              animationDuration={900}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div className={styles.legendInline} aria-hidden="true">
        <span><i className={styles.lineSwatch} style={{ borderColor: CHART.cyan }} /> Fechamentos reais</span>
        <span><i className={`${styles.lineSwatch} ${styles.dashedSwatch}`} style={{ borderColor: CHART.gold }} /> Projeção linear</span>
        <span><i className={styles.bandSwatch} /> Intervalo de predição (~95%)</span>
      </div>
    </>
  );
}
