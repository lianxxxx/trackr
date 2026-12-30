// Recharts styles its tooltip inline, so theme it with CSS variables.
export const tooltipStyle = {
  contentStyle: {
    borderRadius: 12,
    border: "1px solid var(--chart-line)",
    background: "var(--chart-surface)",
    fontSize: 12,
  },
  labelStyle: { color: "var(--chart-ink)", fontWeight: 600 },
  itemStyle: { color: "var(--chart-ink)" },
};
