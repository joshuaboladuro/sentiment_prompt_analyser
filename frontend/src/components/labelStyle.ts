import type { Label } from "@/analysis/types";

export const LABEL_STYLE: Record<Label, { name: string; color: string }> = {
  positive: { name: "Positive", color: "#10b981" },
  neutral: { name: "Neutral", color: "#6b7280" },
  negative: { name: "Negative", color: "#ef4444" },
};

/** Turns a #rrggbb colour into an rgba() value with the given opacity. */
export function withAlpha(hex: string, alpha: number): string {
  const [red, green, blue] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
  return `rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(2)})`;
}
