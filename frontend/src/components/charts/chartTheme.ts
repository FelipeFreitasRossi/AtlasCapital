// frontend/src/components/charts/chartTheme.ts
// Cores dos gráficos (espelham os tokens --chart-* de index.css; o SVG do
// Recharts precisa de valores literais).

export const CHART_COLORS = ["#d4af37", "#5fd4e0", "#8b7cf6", "#3ddc84", "#f08a5d", "#e86fa5", "#7f8ba0"];

export const CHART = {
  positive: "#3ddc84",
  negative: "#ff6b6b",
  gold: "#d4af37",
  cyan: "#5fd4e0",
  grid: "rgba(148, 163, 184, 0.12)",
  axis: "#8a96aa",
  axisLine: "rgba(148, 163, 184, 0.2)",
  cursor: "rgba(148, 163, 184, 0.07)",
  band: "rgba(212, 175, 55, 0.16)",
};

export const AXIS_TICK = { fontSize: 11, fill: CHART.axis };
