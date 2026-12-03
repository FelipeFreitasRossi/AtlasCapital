// frontend/src/components/charts/ChartTooltip.tsx
// Caixa padrão dos tooltips de todos os gráficos.

import type { ReactNode } from "react";
import styles from "./charts.module.css";

export interface TooltipRow {
  label: string;
  value: ReactNode;
  color?: string;
  tone?: "positive" | "negative";
}

export function ChartTooltipBox({ title, rows }: { title: ReactNode; rows: TooltipRow[] }) {
  return (
    <div className={styles.tooltip}>
      <div className={styles.tooltipTitle}>{title}</div>
      {rows.map((row) => (
        <div key={row.label} className={styles.tooltipRow}>
          <span className={styles.tooltipLabel}>
            {row.color && <span className={styles.swatch} style={{ background: row.color }} aria-hidden="true" />}
            {row.label}
          </span>
          <span className={`${styles.tooltipValue} ${row.tone ? styles[row.tone] : ""}`}>{row.value}</span>
        </div>
      ))}
    </div>
  );
}
