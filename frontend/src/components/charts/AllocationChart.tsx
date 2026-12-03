// frontend/src/components/charts/AllocationChart.tsx
// Distribuição do patrimônio por ativo (rosca + legenda com valores).

import { useMemo, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { TooltipProps } from "recharts";
import { PieChart as PieIcon } from "lucide-react";
import { Card, CardHeader, EmptyState } from "../ui";
import { ChartTooltipBox } from "./ChartTooltip";
import { CHART_COLORS } from "./chartTheme";
import { useInView } from "../../hooks/useInView";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { buildAllocation } from "../../lib/portfolio";
import type { AllocationSlice, Position } from "../../lib/portfolio";
import { formatCompactCurrency, formatCurrency, formatPercent } from "../../lib/format";
import styles from "./charts.module.css";

function AllocationTooltip({ active, payload }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;
  const slice = payload[0].payload as AllocationSlice;
  return (
    <ChartTooltipBox
      title={slice.label}
      rows={[
        { label: "Valor atual", value: formatCurrency(slice.value) },
        { label: "Participação", value: formatPercent(slice.percent, { signed: false }) },
      ]}
    />
  );
}

export function AllocationChart({ positions }: { positions: Position[] }) {
  const slices = useMemo(() => buildAllocation(positions), [positions]);
  const total = slices.reduce((sum, slice) => sum + slice.value, 0);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const { ref, inView } = useInView<HTMLDivElement>();
  const reducedMotion = useReducedMotion();

  return (
    <Card>
      <CardHeader icon={<PieIcon size={18} />} title="Alocação" subtitle="Participação de cada ativo no patrimônio atual" />

      {slices.length === 0 ? (
        <EmptyState compact title="Sem alocação para mostrar" description="O gráfico aparece assim que houver ações na carteira." />
      ) : (
        <div className={styles.allocation}>
          <div ref={ref} className={styles.donut} role="img" aria-label="Gráfico de rosca com a alocação por ativo">
            {inView && (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="value"
                    nameKey="label"
                    innerRadius="64%"
                    outerRadius="92%"
                    paddingAngle={slices.length > 1 ? 2 : 0}
                    stroke="none"
                    isAnimationActive={!reducedMotion}
                    animationDuration={800}
                    onMouseEnter={(_: unknown, index: number) => setActiveKey(slices[index]?.key ?? null)}
                    onMouseLeave={() => setActiveKey(null)}
                  >
                    {slices.map((slice, index) => (
                      <Cell
                        key={slice.key}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                        opacity={activeKey && activeKey !== slice.key ? 0.35 : 1}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<AllocationTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            )}
            <div className={styles.donutCenter} aria-hidden="true">
              <span className={styles.donutLabel}>Total</span>
              <span className={styles.donutValue}>{formatCompactCurrency(total)}</span>
            </div>
          </div>

          <ul className={styles.legend}>
            {slices.map((slice, index) => (
              <li
                key={slice.key}
                className={`${styles.legendItem} ${activeKey === slice.key ? styles.legendActive : ""}`}
                onMouseEnter={() => setActiveKey(slice.key)}
                onMouseLeave={() => setActiveKey(null)}
              >
                <span className={styles.swatch} style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} aria-hidden="true" />
                <span className={styles.legendLabel}>{slice.label}</span>
                <span className={styles.legendPercent}>{formatPercent(slice.percent, { signed: false })}</span>
                <span className={styles.legendValue}>{formatCurrency(slice.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
